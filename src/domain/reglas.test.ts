import { describe, expect, it } from 'vitest'
import {
  diasEntre, estadoDelSalon, hoyEnArgentina, lunesDe, mediana, parsearDias, porSemana, sumarDias, ultimaSenal,
} from './reglas'
import type { Salon } from './tipos'

const HOY = '2026-12-30' // Wednesday
const salon = (s: Partial<Salon>): Salon => ({
  id: 's', nombre: 'S', dueno: 'D', email: 'd@ejemplo.test', tier: 'Free', alta: '2026-10-01',
  ultimoLogin: null, ultimaCreacion: null, primerTurno: null, usoAgendaOCaja: false, ...s,
})

describe('days', () => {
  it('adds and subtracts across months and years', () => {
    expect(sumarDias('2026-12-30', 3)).toBe('2027-01-02')
    expect(diasEntre('2026-12-30', '2027-01-02')).toBe(3)
  })
  it('starts weeks on Monday, Sunday included', () => {
    expect(lunesDe(HOY)).toBe('2026-12-28')
    expect(lunesDe('2026-12-28')).toBe('2026-12-28')
    expect(lunesDe('2027-01-03')).toBe('2026-12-28')
  })
  it('uses the Argentine day, not the UTC one', () => {
    expect(hoyEnArgentina(new Date('2026-12-31T01:00:00Z'))).toBe('2026-12-30')
  })
})

describe('parsearDias', () => {
  it.each([['1', 1], ['8', 8], [' 30 ', 30], ['365', 365]])('accepts %j', (v, n) => expect(parsearDias(v)).toBe(n))
  it.each(['0', '-7', '366', '7.5', '1e2', 'abc', ''])('rejects %j', (v) => expect(parsearDias(v)).toBeNull())
})

describe('estadoDelSalon', () => {
  it('is nuevo through day 7 without turnos or tickets, then trabado', () => {
    expect(estadoDelSalon(salon({ alta: sumarDias(HOY, -7) }), HOY)).toBe('nuevo')
    expect(estadoDelSalon(salon({ alta: sumarDias(HOY, -8) }), HOY)).toBe('trabado')
  })
  it('stays trabado if it only logs in or loads the catalogue', () => {
    expect(estadoDelSalon(salon({ ultimoLogin: HOY, ultimaCreacion: HOY }), HOY)).toBe('trabado')
  })
  it('is activo through 7 days since the last signal, then en-riesgo', () => {
    expect(estadoDelSalon(salon({ usoAgendaOCaja: true, ultimaCreacion: sumarDias(HOY, -7) }), HOY)).toBe('activo')
    expect(estadoDelSalon(salon({ usoAgendaOCaja: true, ultimaCreacion: sumarDias(HOY, -8) }), HOY)).toBe('en-riesgo')
  })
  it('counts a recent login as a signal', () => {
    const s = salon({ usoAgendaOCaja: true, ultimaCreacion: '2026-11-01', ultimoLogin: HOY })
    expect(ultimaSenal(s)).toBe(HOY)
    expect(estadoDelSalon(s, HOY)).toBe('activo')
  })
})

describe('averages', () => {
  it('divides by 4 weeks, or by the weeks since signup for newer salons', () => {
    expect(porSemana(8, '2026-01-01', HOY)).toBe(2)
    expect(porSemana(6, sumarDias(HOY, -13), HOY)).toBe(3) // 14 days = 2 weeks
    expect(porSemana(2, HOY, HOY)).toBe(2) // never extrapolates a partial first week
  })
  it('computes the median', () => {
    expect(mediana([])).toBeNull()
    expect(mediana([9, 1, 2])).toBe(2)
    expect(mediana([1, 2, 3, 10])).toBe(2.5)
  })
})
