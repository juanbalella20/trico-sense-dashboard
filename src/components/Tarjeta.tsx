import type { ReactNode } from 'react'
import { metrica, type IdMetrica } from '@/domain/metricas'
import { Explicacion } from './Explicacion'

export function Tarjeta({ id, children }: { id: IdMetrica; children: ReactNode }) {
  return (
    <section className="tarjeta" aria-labelledby={`m-${id}`}>
      <h2 id={`m-${id}`}>{metrica(id).nombre}</h2>
      {children}
      <Explicacion id={id} />
    </section>
  )
}
