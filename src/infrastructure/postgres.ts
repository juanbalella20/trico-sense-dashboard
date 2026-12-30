import pg from 'pg'
import type { ActividadPort, CuentasPort, SalonesPort } from '@/domain/puertos'
import type { Actividad, Cuenta, Salon } from '@/domain/tipos'
import { SUPABASE_CA } from './supabase-ca.ts' // extension needed by scripts/verificar-conexion.ts

// Reads only the views of sql/dashboard.sql. Days are cast to text so the driver
// never turns them into a Date in the server's time zone.

export function crearPool(url: string): pg.Pool {
  const destino = new URL(url)
  const local = ['localhost', '127.0.0.1'].includes(destino.hostname)
  // sslmode in the URL would override `ssl` below and could turn verification off.
  destino.searchParams.delete('sslmode')
  return new pg.Pool({
    connectionString: destino.href,
    ssl: local ? false : { ca: SUPABASE_CA, rejectUnauthorized: true },
    max: 3,
    connectionTimeoutMillis: 10_000,
  })
}

export const cuentasPostgres = (pool: pg.Pool): CuentasPort => ({
  listar: async () => (await pool.query<Cuenta>(`
    select id, alta::text, email_confirmado as "emailConfirmado"
    from dashboard.cuentas`)).rows,
})

export const salonesPostgres = (pool: pg.Pool): SalonesPort => ({
  listar: async () => (await pool.query<Salon>(`
    select id, nombre, dueno, email, tier, alta::text,
           ultimo_login::text    as "ultimoLogin",
           ultima_creacion::text as "ultimaCreacion",
           primer_turno::text    as "primerTurno",
           uso_agenda_o_caja     as "usoAgendaOCaja"
    from dashboard.salones`)).rows,
})

// ponytail: brings daily rows and adds them up in memory. Fine for hundreds of
// salons; move the sums to SQL (or to the API) if this gets slow.
export const actividadPostgres = (pool: pg.Pool): ActividadPort => ({
  listarDesde: async (desde) => (await pool.query<Actividad>(`
    select usuario_id as "usuarioId", salon_id as "salonId", dia::text, funcion, cantidad
    from dashboard.actividad
    where dia >= $1::date`, [desde])).rows,
})
