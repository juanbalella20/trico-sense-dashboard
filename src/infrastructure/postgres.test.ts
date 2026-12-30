import { afterAll, describe, expect, it } from 'vitest'
import { actividadPostgres, crearPool, cuentasPostgres, salonesPostgres } from './postgres'

// Needs the throwaway database that `npm run test:sql` creates and seeds.
const url = process.env.TEST_DATABASE_URL

describe.skipIf(!url)('Postgres adapters', () => {
  const pool = crearPool(url ?? 'postgresql://localhost')
  afterAll(() => pool.end())

  it('maps accounts', async () => {
    const cuentas = await cuentasPostgres(pool).listar()
    expect(cuentas).toHaveLength(4)
    expect(cuentas).toContainEqual({ id: '00000000-0000-0000-0000-00000000000c', alta: '2026-11-30', emailConfirmado: false })
  })
  it('maps salons, with days as text', async () => {
    const salon = (await salonesPostgres(pool).listar()).find((s) => s.email === 'a@test')
    expect(salon).toEqual({
      id: expect.any(String), nombre: 'Peluquería A', dueno: 'Ana', email: 'a@test', tier: 'Tier 1', alta: '2026-10-01',
      ultimoLogin: '2026-11-20', ultimaCreacion: '2026-10-06', primerTurno: '2026-10-05', usoAgendaOCaja: true,
    })
  })
  it('maps activity from a day on, with numeric amounts', async () => {
    const actividad = await actividadPostgres(pool).listarDesde('2026-10-05')
    expect(actividad.map((a) => [a.dia, a.funcion, a.cantidad]).sort()).toEqual([['2026-10-05', 'turnos', 2], ['2026-10-06', 'turnos', 1]])
  })
})
