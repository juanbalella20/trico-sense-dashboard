import { createHash, timingSafeEqual } from 'node:crypto'

// Per-person access to the dashboard, separate from TricoSense accounts (signing
// up there would create a salon and pollute these very metrics).
// DASHBOARD_ACCESOS holds "name:sha256(password)" entries separated by commas.
// A fast hash is enough because `npm run crear-acceso` generates 128-bit random
// passwords; switch to scrypt before allowing passwords chosen by people.

export type Acceso = 'ok' | 'denegado' | 'sin-configurar'

function leerAccesos(config: string | undefined): Map<string, Buffer> | null {
  const accesos = new Map<string, Buffer>()
  for (const entrada of (config ?? '').split(',')) {
    const m = /^([^:]+):([0-9a-f]{64})$/i.exec(entrada.trim())
    if (!m) return null // one bad entry closes everything instead of being skipped silently
    accesos.set(m[1], Buffer.from(m[2], 'hex'))
  }
  return accesos
}

/** Checks an HTTP Basic `Authorization` header. Closed unless it is well configured. */
export function verificarAcceso(cabecera: string | null, config = process.env.DASHBOARD_ACCESOS): Acceso {
  const accesos = leerAccesos(config)
  if (!accesos) return 'sin-configurar'

  const base64 = /^Basic ([A-Za-z0-9+/=]+)$/i.exec(cabecera ?? '')?.[1]
  const [, usuario, clave] = /^([^:]+):(.+)$/s.exec(Buffer.from(base64 ?? '', 'base64').toString('utf8')) ?? []
  const esperado = usuario && accesos.get(usuario)
  if (!esperado) return 'denegado'
  return timingSafeEqual(createHash('sha256').update(clave).digest(), esperado) ? 'ok' : 'denegado'
}
