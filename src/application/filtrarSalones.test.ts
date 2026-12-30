import { describe, expect, it } from 'vitest'
import { enlaceSalones, filtrarSalones, leerFiltros, type SalonConUso } from './filtrarSalones'

const HOY = '2026-12-30'
const salon = (nombre: string, s: Partial<SalonConUso> = {}): SalonConUso => ({
  id: nombre, nombre, dueno: 'Ana', email: 'ana@ejemplo.test', tier: 'Free', alta: '2026-10-01',
  ultimoLogin: null, ultimaCreacion: null, primerTurno: null, usoAgendaOCaja: false,
  estado: 'activo', ultimaSenal: HOY, diasActivosPorSemana: 0, turnosPorSemana: 0, ...s,
})
const buscar = (lista: SalonConUso[], params: Record<string, string>) =>
  filtrarSalones(lista, leerFiltros(params), HOY).map((s) => s.nombre)

describe('filtrarSalones', () => {
  it('shows the newest signups first by default', () => {
    const lista = [salon('viejo'), salon('hoy', { alta: HOY }), salon('ayer', { alta: '2026-12-29' })]
    expect(buscar(lista, {})).toEqual(['hoy', 'ayer', 'viejo'])
  })
  it('can still put the salons to contact first', () => {
    const lista = [salon('a'), salon('n', { estado: 'nuevo' }), salon('t', { estado: 'trabado' }), salon('r', { estado: 'en-riesgo' })]
    expect(buscar(lista, { orden: 'contactar' })).toEqual(['r', 't', 'n', 'a'])
  })
  it('searches salon, owner and email, ignoring case and accents, all words required', () => {
    const lista = [salon('Peluquería Sur', { dueno: 'José Díaz' }), salon('Norte', { email: 'x@sur.test' }), salon('Otro')]
    expect(buscar(lista, { q: ' PELUQUERIA ' })).toEqual(['Peluquería Sur'])
    expect(buscar(lista, { q: 'sur' }).sort()).toEqual(['Norte', 'Peluquería Sur'])
    expect(buscar(lista, { q: 'jose sur' })).toEqual(['Peluquería Sur'])
  })
  it('combines state and tier', () => {
    const lista = [salon('a', { estado: 'nuevo', tier: 'Tier 1' }), salon('b', { estado: 'nuevo' }), salon('c', { tier: 'Tier 1' })]
    expect(buscar(lista, { estado: 'nuevo', tier: 'Tier 1' })).toEqual(['a'])
  })
  it('filters signups in the last N days, today included', () => {
    const lista = [salon('dentro', { alta: '2026-12-24' }), salon('fuera', { alta: '2026-12-23' })]
    expect(buscar(lista, { alta: '7' })).toEqual(['dentro'])
  })
  it('filters by last signal', () => {
    const lista = [salon('limite', { ultimaSenal: '2026-12-23' }), salon('vieja', { ultimaSenal: '2026-12-22' }), salon('nunca', { ultimaSenal: null })]
    expect(buscar(lista, { senal: 'reciente' })).toEqual(['limite'])
    expect(buscar(lista, { senal: 'mas-7' })).toEqual(['vieja'])
    expect(buscar(lista, { senal: 'nunca' })).toEqual(['nunca'])
  })
  it('filters ranges on the figure as displayed, with one decimal', () => {
    const lista = [salon('casi', { turnosPorSemana: 2.96 }), salon('poco', { turnosPorSemana: 1 })]
    expect(buscar(lista, { turnosMin: '3' })).toEqual(['casi'])
    expect(buscar(lista, { turnosMax: '1' })).toEqual(['poco'])
    expect(buscar([salon('cero'), salon('tres', { diasActivosPorSemana: 3 })], { diasMax: '0' })).toEqual(['cero'])
  })
})

describe('leerFiltros', () => {
  it('ignores empty, repeated and invalid values', () => {
    expect(leerFiltros({ q: ' ', estado: 'x', tier: '', alta: '0', senal: 'toString', turnosMin: '-1', diasMin: 'abc', orden: 'x', diasMax: ['1', '2'] })).toEqual({ orden: 'nuevos' })
  })
  it('keeps the other filters in a state link', () => {
    const f = leerFiltros({ q: 'ana', tier: 'Tier 1', estado: 'nuevo' })
    expect(enlaceSalones({ ...f, estado: 'trabado' })).toBe('/salones?q=ana&estado=trabado&tier=Tier+1')
    expect(enlaceSalones(leerFiltros({}))).toBe('/salones')
  })
})
