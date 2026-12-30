-- Read-only views for the usage dashboard, over the TricoSense database.
-- Run in the Supabase SQL Editor, first on TEST. Safe to re-run. It only creates
-- objects in its own schema `dashboard` plus the role `dashboard_lectura`: no
-- TricoSense table is changed.
--
-- Deliberately NOT exposed: salon clients, amounts, phones, notes.
--
-- The app still writes only the `data` jsonb, so typed columns can be stale. These
-- views read ids, user_id, salon_id and created_at (always fresh) and one jsonb
-- field, salon.data->>'nombre'. The pending CONTRACT migration drops that table:
-- update the view `salones` before running it (Postgres will refuse the drop).
--
-- The role is created without a password, so it cannot log in yet. Set one
-- privately, never in a file:   alter role dashboard_lectura password '...';

begin;

create schema if not exists dashboard;
revoke all on schema dashboard from public;

-- Test accounts to leave out: an exact email, or a whole domain starting with @.
--   insert into dashboard.cuentas_excluidas values ('someone@example.com');
create table if not exists dashboard.cuentas_excluidas (patron text primary key);
alter table dashboard.cuentas_excluidas enable row level security;
insert into dashboard.cuentas_excluidas values ('@tricoqa-test.com') on conflict do nothing;

drop view if exists dashboard.salones, dashboard.actividad, dashboard.cuentas;

create view dashboard.cuentas as
select u.id,
       (u.created_at at time zone 'America/Argentina/Buenos_Aires')::date as alta,
       u.email_confirmed_at is not null as email_confirmado
from auth.users u
where not exists (
  select 1 from dashboard.cuentas_excluidas x
  where lower(u.email) = lower(x.patron)
     or (x.patron like '@%' and right(lower(u.email), length(x.patron)) = lower(x.patron))
);

-- Records created per person, day and function. Edits and deletions leave no trace.
create view dashboard.actividad as
select r.user_id as usuario_id, r.salon_id,
       (r.created_at at time zone 'America/Argentina/Buenos_Aires')::date as dia,
       r.funcion, count(*)::int as cantidad
from (
            select user_id, salon_id, created_at, 'turnos' as funcion from public.turnos
  union all select user_id, salon_id, created_at, 'tickets'       from public.tickets
  union all select user_id, salon_id, created_at, 'clientes'      from public.clientes
  union all select user_id, salon_id, created_at, 'productos'     from public.productos
  union all select user_id, salon_id, created_at, 'servicios'     from public.servicios
  union all select user_id, salon_id, created_at, 'servicios'     from public.secciones
  union all select user_id, salon_id, created_at, 'empleados'     from public.empleados
  union all select user_id, salon_id, created_at, 'empleados'     from public.categorias
  union all select user_id, salon_id, created_at, 'gastos'        from public.gastos
  union all select user_id, salon_id, created_at, 'vales'         from public.vales
  union all select user_id, salon_id, created_at, 'liquidaciones' from public.liquidaciones
  union all select user_id, salon_id, created_at, 'configuracion' from public.salon
  union all select user_id, salon_id, created_at, 'configuracion' from public.comisiones
) r
join dashboard.cuentas autor on autor.id = r.user_id
join public.salones s on s.id = r.salon_id
join dashboard.cuentas dueno on dueno.id = s.owner_id   -- not a test salon
group by 1, 2, 3, 4;

create view dashboard.salones as
select s.id,
       coalesce((select nullif(trim(c.data->>'nombre'), '') from public.salon c
                 where c.salon_id = s.id order by c.created_at limit 1), s.name) as nombre,
       coalesce(nullif(trim(p.full_name), ''), u.email, '') as dueno,
       coalesce(u.email, '') as email,
       t.nombre as tier,
       cu.alta,                       -- of the account: old salones rows were created by a migration
       login.ultimo as ultimo_login,
       uso.ultima as ultima_creacion,
       uso.primer_turno,
       coalesce(uso.agenda_o_caja, false) as uso_agenda_o_caja
from public.salones s
join dashboard.cuentas cu on cu.id = s.owner_id
join auth.users u on u.id = s.owner_id
join public.tiers t on t.id = s.tier_id
-- Accepting an invite leaves the automatic salon behind, and the profile points elsewhere.
join public.profiles p on p.id = s.owner_id and p.active_salon_id = s.id
left join lateral (
  select (max(mu.last_sign_in_at) at time zone 'America/Argentina/Buenos_Aires')::date as ultimo
  from public.profiles m
  join dashboard.cuentas mc on mc.id = m.id
  join auth.users mu on mu.id = m.id
  where m.active_salon_id = s.id
) login on true
left join (
  select salon_id, max(dia) as ultima,
         min(dia) filter (where funcion = 'turnos') as primer_turno,
         bool_or(funcion in ('turnos', 'tickets')) as agenda_o_caja
  from dashboard.actividad group by salon_id
) uso on uso.salon_id = s.id;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'dashboard_lectura') then
    create role dashboard_lectura login;
  end if;
end $$;
alter role dashboard_lectura set default_transaction_read_only = on;
alter role dashboard_lectura set statement_timeout = '15s';

grant usage on schema dashboard to dashboard_lectura;
grant select on dashboard.cuentas, dashboard.salones, dashboard.actividad to dashboard_lectura;

commit;
