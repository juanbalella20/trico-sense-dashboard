import { headers } from 'next/headers'
import { verificarAcceso } from '@/infrastructure/acceso'

/** Call before reading any data. Also makes the page render on every request. */
export async function exigirAcceso() {
  if (verificarAcceso((await headers()).get('authorization')) !== 'ok') throw new Error('Acceso denegado')
}
