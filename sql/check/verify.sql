-- Assertions for sql/dashboard.sql. Run by sql/check/run.sh on a throwaway cluster.
\set ON_ERROR_STOP 1
set client_min_messages = notice;

create schema t;
grant usage on schema t to dashboard_lectura;
create function t.eq(got anycompatible, want anycompatible, label text) returns void language plpgsql as $$
begin
  if got is distinct from want then raise exception 'FAIL %: got %, want %', label, got, want; end if;
  raise notice 'ok  %', label;
end $$;

-- a: owner that uses the product. b: collaborator of a (its own salon is an orphan).
-- c: owner that never started. q: QA account by domain. x: test account by exact email.
-- r: collaborator that was removed.
insert into auth.users (id, email, created_at, last_sign_in_at, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test', '2026-10-01 15:00+00', '2026-10-02 15:00+00', now()),
  ('00000000-0000-0000-0000-00000000000b', 'b@test', '2026-10-03 15:00+00', '2026-11-20 15:00+00', now()),
  ('00000000-0000-0000-0000-00000000000c', 'c@test', '2026-12-01 01:30+00', null, null),
  ('00000000-0000-0000-0000-0000000000f1', 'qa.duena@TricoQA-test.com', now(), now(), now()),
  ('00000000-0000-0000-0000-0000000000f2', 'x@test', now(), now(), now()),
  ('00000000-0000-0000-0000-0000000000f3', 'r@test', now(), now(), now());
insert into dashboard.cuentas_excluidas values ('X@test');

update public.profiles set full_name = 'Ana' where id = '00000000-0000-0000-0000-00000000000a';
update public.profiles set active_salon_id = (select id from public.salones where owner_id = '00000000-0000-0000-0000-00000000000a')
  where id in ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000f2');
update public.profiles set active_salon_id = null where id = '00000000-0000-0000-0000-0000000000f3';
-- Legacy owners got their salon in a later migration: signup must come from the account.
update public.salones set created_at = '2026-12-15' where owner_id = '00000000-0000-0000-0000-00000000000a';

update public.salones set tier_id = 1 where owner_id = '00000000-0000-0000-0000-00000000000a';

create temp table sa as select id from public.salones where owner_id = '00000000-0000-0000-0000-00000000000a';
insert into public.salon (user_id, salon_id, data, created_at)
  select '00000000-0000-0000-0000-00000000000a', id, '{"nombre":"Peluquería A"}', '2026-10-02 15:00+00' from sa;
insert into public.turnos (user_id, salon_id, data, created_at)
  select u::uuid, sa.id, '{"dia":"2026-10-05"}', c::timestamptz from sa, (values
    ('00000000-0000-0000-0000-00000000000a', '2026-10-05 15:00+00'),
    ('00000000-0000-0000-0000-00000000000a', '2026-10-06 02:30+00'),  -- still the 5th in Argentina
    ('00000000-0000-0000-0000-00000000000b', '2026-10-06 03:30+00'),  -- already the 6th
    ('00000000-0000-0000-0000-0000000000f2', '2026-10-07 15:00+00')   -- test account inside a real salon
  ) v(u, c);
insert into public.secciones (user_id, salon_id, created_at) select '00000000-0000-0000-0000-00000000000a', id, '2026-10-02 15:00+00' from sa;
insert into public.servicios (user_id, salon_id, created_at) select '00000000-0000-0000-0000-00000000000a', id, '2026-10-02 15:00+00' from sa;

set role dashboard_lectura;
select t.eq((select string_agg(right(id::text, 2), ',' order by id) from dashboard.cuentas), '0a,0b,0c,f3', 'accounts: no test accounts, by domain or email');
select t.eq((select alta from dashboard.cuentas where id::text like '%0c'), '2026-11-30'::date, 'signup day in Argentina');
select t.eq((select email_confirmado from dashboard.cuentas where id::text like '%0c'), false, 'unconfirmed email');
select t.eq((select string_agg(email, ',' order by email) from dashboard.salones), 'a@test,c@test', 'salons: no orphans, no test owners');
select t.eq((select (nombre, dueno, tier, alta, ultimo_login, ultima_creacion, primer_turno, uso_agenda_o_caja)::text from dashboard.salones where email = 'a@test'),
  '("Peluquería A",Ana,"Tier 1",2026-10-01,2026-11-20,2026-10-06,2026-10-05,t)', 'salon in use, login of any member');
select t.eq((select (nombre, tier, ultimo_login, ultima_creacion, primer_turno, uso_agenda_o_caja)::text from dashboard.salones where email = 'c@test'),
  '("Mi salon",Free,,,,f)', 'salon never used');
select t.eq((select string_agg(format('%s %s %s %s', right(usuario_id::text, 2), dia, funcion, cantidad), '; ' order by dia, funcion) from dashboard.actividad),
  '0a 2026-10-02 configuracion 1; 0a 2026-10-02 servicios 2; 0a 2026-10-05 turnos 2; 0b 2026-10-06 turnos 1', 'activity per person, Argentine day and function');

-- The role reads the views and nothing else.
do $$
declare q text;
begin
  foreach q in array array[
    'select 1 from public.clientes', 'select 1 from public.tickets', 'select 1 from public.profiles',
    'select 1 from auth.users', 'select 1 from dashboard.cuentas_excluidas',
    'delete from dashboard.cuentas', 'insert into dashboard.cuentas_excluidas values (''z'')',
    'create table dashboard.z ()', 'create table public.z ()'
  ] loop
    begin
      execute q;
      raise exception 'FAIL allowed: %', q;
    exception when insufficient_privilege or read_only_sql_transaction then raise notice 'ok  denied: %', q;
    end;
  end loop;
end $$;
reset role;

select t.eq((select bool_or(has_schema_privilege(r, 'dashboard', 'usage')) from unnest(array['anon', 'authenticated']) r), false, 'app roles cannot reach the schema');
select t.eq((select string_agg(table_name || '.' || column_name, ',' order by table_name, ordinal_position) from information_schema.columns where table_schema = 'dashboard' and table_name <> 'cuentas_excluidas'),
  'actividad.usuario_id,actividad.salon_id,actividad.dia,actividad.funcion,actividad.cantidad,'
  'cuentas.id,cuentas.alta,cuentas.email_confirmado,'
  'salones.id,salones.nombre,salones.dueno,salones.email,salones.tier,salones.alta,salones.ultimo_login,salones.ultima_creacion,salones.primer_turno,salones.uso_agenda_o_caja',
  'exposed columns are exactly these');
