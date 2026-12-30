import { metrica, NOMBRE_CONFIANZA, type Confianza, type IdMetrica } from '@/domain/metricas'

export function NivelConfianza({ nivel }: { nivel: Confianza }) {
  return (
    <span className="etiqueta" data-tono={nivel === 'si' ? 'bien' : 'cuidado'}>
      <span aria-hidden="true">{nivel === 'si' ? '✔' : '!'}</span> {NOMBRE_CONFIANZA[nivel]}
    </span>
  )
}

/** The explanation that goes next to a number. The text lives in domain/metricas.ts. */
export function Explicacion({ id }: { id: IdMetrica }) {
  const m = metrica(id)
  return (
    <div className="explicacion">
      <p>{m.breve}</p>
      <details>
        <summary>Cómo se calcula<span className="solo-lector">: {m.nombre}</span></summary>
        <p>{m.calculo}</p>
        <p><strong>No incluye:</strong> {m.noIncluye}</p>
        <p><strong>¿Es confiable?</strong> <NivelConfianza nivel={m.confianza} /></p>
      </details>
    </div>
  )
}
