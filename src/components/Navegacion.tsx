'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const PAGINAS = [
  ['/', 'Resumen'],
  ['/salones', 'Salones'],
  ['/como-leer', 'Cómo leer estos datos'],
] as const

export function Navegacion() {
  const actual = usePathname()
  return (
    <nav aria-label="Principal">
      {PAGINAS.map(([href, nombre]) => (
        <Link key={href} href={href} prefetch={false} aria-current={actual === href ? 'page' : undefined}>{nombre}</Link>
      ))}
    </nav>
  )
}
