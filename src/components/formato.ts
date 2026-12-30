import type { Dia } from '@/domain/tipos'
import { diasEntre } from '@/domain/reglas'

const entero = new Intl.NumberFormat('es-AR')
const unDecimal = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 })
const corto = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'numeric', timeZone: 'UTC' })
const largo = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export const numero = (n: number) => entero.format(n)
export const promedio = (n: number) => unDecimal.format(n)
export const diaCorto = (d: Dia) => corto.format(new Date(d))
export const diaLargo = (d: Dia) => largo.format(new Date(d))
export const plural = (n: number, uno: string, varios: string) => `${numero(n)} ${n === 1 ? uno : varios}`

export function hace(dia: Dia, hoy: Dia): string {
  const n = diasEntre(dia, hoy)
  return n <= 0 ? 'Hoy' : n === 1 ? 'Ayer' : `Hace ${numero(n)} días`
}
