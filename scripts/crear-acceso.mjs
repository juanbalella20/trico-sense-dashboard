// Usage: npm run crear-acceso -- ana
// Prints a random password for one person and the entry for DASHBOARD_ACCESOS.
import { createHash, randomBytes } from 'node:crypto'

const nombre = process.argv[2]
if (!/^[a-z0-9._-]+$/i.test(nombre ?? '')) {
  console.error('Uso: npm run crear-acceso -- <nombre>   (letras, números, punto, guion)')
  process.exit(1)
}
const clave = randomBytes(16).toString('base64url')
console.log(`Contraseña para ${nombre} (entregar en privado, no se vuelve a mostrar):\n  ${clave}\n`)
console.log(`Entrada para DASHBOARD_ACCESOS (separar varias personas con comas):\n  ${nombre}:${createHash('sha256').update(clave).digest('hex')}`)
