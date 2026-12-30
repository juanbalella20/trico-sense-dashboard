import type { Dia } from '@/domain/tipos'
import { diaCorto, numero } from './formato'

/**
 * One column per week, every value labelled, so it reads the same without hover.
 * The 1.5rem is the room of the value above the bar; without it the tallest bars shrink.
 */
export function GraficoSemanas({ semanas }: { semanas: { lunes: Dia; turnos: number }[] }) {
  const maximo = Math.max(1, ...semanas.map((s) => s.turnos))
  return (
    <ol className="semanas">
      {semanas.map((s, i) => {
        const enCurso = i === semanas.length - 1
        return (
          <li key={s.lunes} data-en-curso={enCurso || undefined}>
            <span className="solo-lector">Semana del {diaCorto(s.lunes)}{enCurso && ', en curso'}: {numero(s.turnos)} turnos</span>
            <span className="columna" aria-hidden="true">
              <span className="valor">{numero(s.turnos)}</span>
              <span className="barra" style={{ blockSize: `calc((100% - 1.5rem) * ${s.turnos / maximo})` }} />
            </span>
            <span className="semana" aria-hidden="true">{enCurso ? 'En curso' : diaCorto(s.lunes)}</span>
          </li>
        )
      })}
    </ol>
  )
}
