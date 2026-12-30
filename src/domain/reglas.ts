import type { Dia, Salon } from './tipos'

/** Days a new salon has to load its first turno or ticket before it counts as stuck. */
export const DIAS_NUEVO = 7
/** Days without any signal after which a salon that was in use is at risk. */
export const DIAS_SIN_SENAL = 7
/** Weeks averaged in the per-salon figures. */
export const SEMANAS_PROMEDIO = 4
/** Weeks drawn in the turnos chart, the current one included. */
export const SEMANAS_GRAFICO = 8
export const DIAS_POR_DEFECTO = 7
export const DIAS_MAXIMO = 365

const MS_DIA = 86_400_000
const FORMATO_AR = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' })

export const hoyEnArgentina = (ahora = new Date()): Dia => FORMATO_AR.format(ahora)

export const sumarDias = (dia: Dia, n: number): Dia =>
  new Date(Date.parse(dia) + n * MS_DIA).toISOString().slice(0, 10)

export const diasEntre = (desde: Dia, hasta: Dia): number => (Date.parse(hasta) - Date.parse(desde)) / MS_DIA

export const lunesDe = (dia: Dia): Dia => sumarDias(dia, -((new Date(dia).getUTCDay() + 6) % 7))

/** Reads the N typed by the user. Null when it is not a whole number from 1 to 365. */
export function parsearDias(valor: string): number | null {
  const n = /^\d{1,3}$/.test(valor.trim()) ? Number(valor) : 0
  return n >= 1 && n <= DIAS_MAXIMO ? n : null
}

export function mediana(valores: number[]): number | null {
  if (!valores.length) return null
  const v = [...valores].sort((a, b) => a - b)
  const m = Math.floor(v.length / 2)
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
}

/** Weekly average over the last SEMANAS_PROMEDIO weeks, or since signup if that is more recent. */
export function porSemana(total: number, alta: Dia, hoy: Dia): number {
  const semanas = Math.min(SEMANAS_PROMEDIO, (diasEntre(alta, hoy) + 1) / 7)
  return total / Math.max(1, semanas)
}

/** Most recent trace of the salon: a login or something created. */
export function ultimaSenal(s: Salon): Dia | null {
  return [s.ultimoLogin, s.ultimaCreacion].filter((d) => d !== null).sort().at(-1) ?? null
}

/** In the order they should be contacted. */
export const ESTADOS = ['en-riesgo', 'trabado', 'nuevo', 'activo'] as const
export type Estado = (typeof ESTADOS)[number]

export const DETALLE_ESTADO: Record<Estado, { nombre: string; significa: string; accion: string }> = {
  'en-riesgo': {
    nombre: 'En riesgo',
    significa: `Ya cargó turnos o tickets, pero lleva más de ${DIAS_SIN_SENAL} días sin ingresar ni cargar nada.`,
    accion: 'Contactarlo para saber qué pasó.',
  },
  trabado: {
    nombre: 'Trabado',
    significa: `Se registró hace más de ${DIAS_NUEVO} días y nunca cargó un turno ni un ticket.`,
    accion: 'Ofrecerle ayuda para empezar.',
  },
  nuevo: {
    nombre: 'Nuevo',
    significa: `Se registró en los últimos ${DIAS_NUEVO} días y todavía no cargó un turno ni un ticket.`,
    accion: 'Darle la bienvenida.',
  },
  activo: {
    nombre: 'Activo',
    significa: `Ya cargó turnos o tickets e ingresó o cargó algo en los últimos ${DIAS_SIN_SENAL} días.`,
    accion: 'No requiere contacto urgente.',
  },
}

export function estadoDelSalon(s: Salon, hoy: Dia): Estado {
  if (!s.usoAgendaOCaja) return diasEntre(s.alta, hoy) <= DIAS_NUEVO ? 'nuevo' : 'trabado'
  const senal = ultimaSenal(s)
  return senal && diasEntre(senal, hoy) <= DIAS_SIN_SENAL ? 'activo' : 'en-riesgo'
}
