import { describe, expect, it } from 'vitest'
import type { Puertos } from '@/domain/puertos'
import type { Actividad, Cuenta, Salon } from '@/domain/tipos'
import { obtenerResumen } from './obtenerResumen'
import { obtenerSalones } from './obtenerSalones'

const HOY = '2026-12-30'
const salon = (id: string, s: Partial<Salon> = {}): Salon => ({
  id, nombre: id, dueno: id, email: `${id}@ejemplo.test`, tier: 'Free', alta: '2026-10-01',
  ultimoLogin: null, ultimaCreacion: null, primerTurno: null, usoAgendaOCaja: false, ...s,
})
const act = (usuarioId: string, dia: string, funcion: Actividad['funcion'], cantidad = 1, salonId = 's1'): Actividad =>
  ({ usuarioId, salonId, dia, funcion, cantidad })

function puertos(d: { cuentas?: Cuenta[]; salones?: Salon[]; actividad?: Actividad[] }): Puertos {
  return {
    cuentas: { listar: async () => d.cuentas ?? [] },
    salones: { listar: async () => d.salones ?? [] },
    actividad: { listarDesde: async (desde) => (d.actividad ?? []).filter((a) => a.dia >= desde) },
  }
}

describe('obtenerResumen', () => {
  const datos = {
    cuentas: [
      { id: 'u1', alta: '2026-10-01', emailConfirmado: true },
      { id: 'u2', alta: '2026-12-24', emailConfirmado: false },
      { id: 'u3', alta: '2026-12-23', emailConfirmado: true },
    ],
    salones: [
      salon('s1', { alta: '2026-10-01', primerTurno: '2026-10-05' }),
      salon('s2', { alta: '2026-10-01', primerTurno: '2026-10-01' }),
      salon('s3'),
    ],
    actividad: [
      act('u1', HOY, 'turnos', 3), act('u1', HOY, 'tickets', 2),
      act('u1', '2026-12-24', 'turnos', 1),            // first day inside a 7-day window
      act('u3', '2026-12-23', 'productos', 50, 's2'),  // first day outside it
      act('u3', '2026-12-23', 'turnos', 4, 's2'),
    ],
  }

  it('counts distinct users in a window of N days that includes today', async () => {
    expect((await obtenerResumen(puertos(datos), HOY, 7)).activos).toBe(1)
    expect((await obtenerResumen(puertos(datos), HOY, 8)).activos).toBe(2)
  })
  it('counts registered, new and unconfirmed accounts', async () => {
    const r = await obtenerResumen(puertos(datos), HOY, 7)
    expect([r.registrados, r.nuevos, r.sinConfirmar]).toEqual([3, 1, 1])
  })
  it('returns 8 calendar weeks, empty ones included, whatever N is', async () => {
    const { semanas } = await obtenerResumen(puertos(datos), HOY, 1)
    expect(semanas).toHaveLength(8)
    expect(semanas[0]).toEqual({ lunes: '2026-11-09', turnos: 0 })
    expect(semanas.slice(-2)).toEqual([{ lunes: '2026-12-21', turnos: 5 }, { lunes: '2026-12-28', turnos: 3 }])
  })
  it('ranks functions by salons, so one bulk load does not win', async () => {
    const { funciones } = await obtenerResumen(puertos(datos), HOY, 8)
    expect(funciones[0]).toEqual({ funcion: 'turnos', salones: 2, registros: 8 })
    expect(funciones.find((f) => f.funcion === 'productos')).toEqual({ funcion: 'productos', salones: 1, registros: 50 })
  })
  it('takes the median only over salons that reached a first turno', async () => {
    const { primerTurno } = await obtenerResumen(puertos(datos), HOY, 7)
    expect(primerTurno).toEqual({ medianaDias: 2, conTurno: 2, total: 3 })
  })
  it('handles an empty platform', async () => {
    const r = await obtenerResumen(puertos({}), HOY, 7)
    expect(r).toMatchObject({ registrados: 0, activos: 0, funciones: [], primerTurno: { medianaDias: null } })
  })
})

describe('obtenerSalones', () => {
  it('averages 4 weeks per salon, counting a day once however many people used it', async () => {
    const [s] = await obtenerSalones(puertos({
      salones: [salon('s1', { usoAgendaOCaja: true, ultimaCreacion: HOY })],
      actividad: [
        act('u1', HOY, 'turnos', 6), act('u2', HOY, 'tickets'), act('u1', '2026-12-29', 'turnos', 2),
        act('u1', '2026-12-02', 'turnos', 99), // 29th day back: outside
      ],
    }), HOY)
    expect(s).toMatchObject({ estado: 'activo', diasActivosPorSemana: 0.5, turnosPorSemana: 2 })
  })
  it('never exceeds 7 days a week when records predate the account', async () => {
    const dias = Array.from({ length: 28 }, (_, n) => new Date(Date.parse(HOY) - n * 86_400_000).toISOString().slice(0, 10))
    const [s] = await obtenerSalones(puertos({
      salones: [salon('s1', { alta: HOY })], actividad: dias.map((d) => act('u1', d, 'tickets')),
    }), HOY)
    expect(s.diasActivosPorSemana).toBe(7)
  })
})
