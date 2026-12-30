import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { Navegacion } from '@/components/Navegacion'
import { usaDatosDeEjemplo } from '@/container'
import { exigirAcceso } from './acceso'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'Panel Trico Sense', template: '%s · Panel Trico Sense' },
  robots: { index: false, follow: false },
}
export const viewport: Viewport = { colorScheme: 'light dark' }

export default async function Layout({ children }: { children: ReactNode }) {
  await exigirAcceso()
  return (
    <html lang="es-AR">
      <body>
        <a className="saltar" href="#contenido">Ir al contenido</a>
        {usaDatosDeEjemplo() && (
          <p className="aviso-ejemplo" role="note">
            <strong>Datos de ejemplo.</strong> Los salones, las personas y los números de este panel son inventados.
          </p>
        )}
        <header className="cabecera">
          <span className="marca">Panel Trico Sense</span>
          <Navegacion />
        </header>
        <main id="contenido" tabIndex={-1}>{children}</main>
      </body>
    </html>
  )
}
