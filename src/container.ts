import type { Puertos } from './domain/puertos'
import { puertosDeEjemplo } from './infrastructure/ejemplo'
import { actividadPostgres, crearPool, cuentasPostgres, salonesPostgres } from './infrastructure/postgres'

// The only file that knows which adapter serves each port.

let puertosReales: Puertos | undefined

function crearPuertosReales(): Puertos {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('Falta DATABASE_URL')
  const pool = crearPool(url)
  pool.on('error', (e) => console.error('[db] idle connection failed', e.message)) // unhandled, it would kill the process
  // To move a port to the TricoSense API, replace its line here. The others stay.
  return {
    cuentas: cuentasPostgres(pool),
    salones: salonesPostgres(pool),
    actividad: actividadPostgres(pool),
  }
}

export const usaDatosDeEjemplo = () => process.env.DATA_SOURCE === 'ejemplo'

/** Never falls back to sample data: a missing or wrong setting is an error. */
export function crearPuertos(): Puertos {
  if (usaDatosDeEjemplo()) return puertosDeEjemplo()
  if (process.env.DATA_SOURCE !== 'postgres') throw new Error('DATA_SOURCE debe ser "postgres" o "ejemplo"')
  return (puertosReales ??= crearPuertosReales())
}
