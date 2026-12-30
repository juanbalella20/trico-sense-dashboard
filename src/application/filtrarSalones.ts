import { DIAS_SIN_SENAL, diasEntre, ESTADOS, parsearDias, type Estado } from '@/domain/reglas'
import type { Dia } from '@/domain/tipos'
import type { obtenerSalones } from './obtenerSalones'

export type SalonConUso = Awaited<ReturnType<typeof obtenerSalones>>[number]

export const ORDENES = {
  nuevos: 'Más nuevos primero',
  contactar: 'A contactar primero',
  senal: 'Última señal más reciente',
  dias: 'Más días activos',
  turnos: 'Más turnos',
  nombre: 'Nombre (A a Z)',
} as const
export type Orden = keyof typeof ORDENES

export const SENALES = {
  reciente: `En los últimos ${DIAS_SIN_SENAL} días`,
  'mas-7': `Hace más de ${DIAS_SIN_SENAL} días`,
  'mas-30': 'Hace más de 30 días',
  nunca: 'Sin registro',
} as const
export type Senal = keyof typeof SENALES

export interface Filtros {
  q?: string
  estado?: Estado
  tier?: string
  /** Signed up in the last N days. */
  alta?: number
  senal?: Senal
  diasMin?: number
  diasMax?: number
  turnosMin?: number
  turnosMax?: number
  orden: Orden
}

/** Reads the filters from the URL. Anything invalid counts as not set. */
export function leerFiltros(params: Record<string, string | string[] | undefined>): Filtros {
  const texto = (k: string) => {
    const v = params[k]
    return (typeof v === 'string' && v.trim()) || undefined
  }
  const cifra = (k: string) => {
    const v = texto(k)
    return v && /^\d{1,5}(\.\d+)?$/.test(v) ? Number(v) : undefined
  }
  const opcion = <T extends string>(k: string, validas: readonly T[]) => validas.find((o) => o === texto(k))

  const leidos: Filtros = {
    q: texto('q'),
    estado: opcion('estado', ESTADOS),
    tier: texto('tier'),
    alta: parsearDias(texto('alta') ?? '') ?? undefined,
    senal: opcion('senal', Object.keys(SENALES) as Senal[]),
    diasMin: cifra('diasMin'),
    diasMax: cifra('diasMax'),
    turnosMin: cifra('turnosMin'),
    turnosMax: cifra('turnosMax'),
    orden: opcion('orden', Object.keys(ORDENES) as Orden[]) ?? 'nuevos',
  }
  return Object.fromEntries(Object.entries(leidos).filter(([, v]) => v !== undefined)) as unknown as Filtros
}

export function enlaceSalones(f: Filtros): string {
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(f)) {
    if (v !== undefined && !(k === 'orden' && v === 'nuevos')) params.set(k, String(v))
  }
  return params.size ? `/salones?${params}` : '/salones'
}

const simple = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Compares the figure as the table shows it, with one decimal. */
const enRango = (n: number, min = 0, max = Infinity) => {
  const visible = Math.round(n * 10) / 10
  return visible >= min && visible <= max
}

function cumpleSenal(ultima: Dia | null, senal: Senal | undefined, hoy: Dia): boolean {
  if (!senal) return true
  if (ultima === null) return senal === 'nunca'
  const dias = diasEntre(ultima, hoy)
  switch (senal) {
    case 'reciente': return dias <= DIAS_SIN_SENAL
    case 'mas-7': return dias > DIAS_SIN_SENAL
    case 'mas-30': return dias > 30
    case 'nunca': return false
  }
}

const recientes = (a: Dia | null, b: Dia | null) => (b ?? '').localeCompare(a ?? '')

const COMPARAR: Record<Orden, (a: SalonConUso, b: SalonConUso) => number> = {
  nuevos: (a, b) => recientes(a.alta, b.alta),
  contactar: (a, b) => ESTADOS.indexOf(a.estado) - ESTADOS.indexOf(b.estado) || recientes(a.ultimaSenal, b.ultimaSenal),
  senal: (a, b) => recientes(a.ultimaSenal, b.ultimaSenal),
  dias: (a, b) => b.diasActivosPorSemana - a.diasActivosPorSemana,
  turnos: (a, b) => b.turnosPorSemana - a.turnosPorSemana,
  nombre: () => 0,
}

export function filtrarSalones(lista: SalonConUso[], f: Filtros, hoy: Dia): SalonConUso[] {
  const palabras = simple(f.q ?? '').split(/\s+/).filter(Boolean)
  return lista
    .filter((s) => {
      const texto = simple(`${s.nombre} ${s.dueno} ${s.email}`)
      return palabras.every((p) => texto.includes(p))
        && (!f.estado || s.estado === f.estado)
        && (!f.tier || s.tier === f.tier)
        && (!f.alta || diasEntre(s.alta, hoy) < f.alta)
        && cumpleSenal(s.ultimaSenal, f.senal, hoy)
        && enRango(s.diasActivosPorSemana, f.diasMin, f.diasMax)
        && enRango(s.turnosPorSemana, f.turnosMin, f.turnosMax)
    })
    .sort((a, b) => COMPARAR[f.orden](a, b) || a.nombre.localeCompare(b.nombre, 'es'))
}
