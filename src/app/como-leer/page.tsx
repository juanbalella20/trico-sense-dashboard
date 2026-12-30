import type { Metadata } from 'next'
import { EstadoSalon } from '@/components/EstadoSalon'
import { NivelConfianza } from '@/components/Explicacion'
import { METRICAS } from '@/domain/metricas'
import { DETALLE_ESTADO, ESTADOS } from '@/domain/reglas'
import { exigirAcceso } from '../acceso'

export const metadata: Metadata = { title: 'Cómo leer estos datos' }

export default async function ComoLeer() {
  await exigirAcceso()
  return (
    <>
      <h1>Cómo leer estos datos</h1>
      <div className="prosa">
        <p>
          Trico Sense guarda quién <strong>crea</strong> algo y cuándo: un turno, un ticket, un producto. Todavía no guarda
          quién entra solo a mirar, ni quién modifica o borra. Por eso algunos números muestran menos uso que el real.
        </p>
        <ul>
          <li><NivelConfianza nivel="si" />: el número responde bien la pregunta.</li>
          <li><NivelConfianza nivel="con-cuidado" />: el número orienta, pero le falta información. Conviene leer qué no incluye antes de sacar conclusiones.</li>
        </ul>
      </div>

      <h2 id="metricas">Qué muestra cada número</h2>
      <div className="contenedor-tabla">
        <table className="adaptable textos" aria-labelledby="metricas">
          <thead>
            <tr>
              <th scope="col">Dato</th><th scope="col">Qué pregunta responde</th><th scope="col">Cómo se calcula</th>
              <th scope="col">Qué no incluye</th><th scope="col">¿Es confiable?</th>
            </tr>
          </thead>
          <tbody>
            {METRICAS.map((m) => (
              <tr key={m.id}>
                <th scope="row">{m.nombre}</th>
                <td data-titulo="Qué pregunta responde">{m.pregunta}</td>
                <td data-titulo="Cómo se calcula">
                  {m.id !== 'estado' ? m.calculo : (
                    <ul className="estados">
                      {ESTADOS.map((e) => <li key={e}><EstadoSalon estado={e} />: {DETALLE_ESTADO[e].significa}</li>)}
                    </ul>
                  )}
                </td>
                <td data-titulo="Qué no incluye">{m.noIncluye}</td>
                <td data-titulo="¿Es confiable?"><NivelConfianza nivel={m.confianza} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Qué cuentas se dejan afuera</h2>
      <div className="prosa">
        <p>
          No se cuentan las cuentas de prueba del equipo. Tampoco los salones vacíos que el sistema crea automáticamente
          cuando un colaborador se suma por invitación: la persona se cuenta como usuaria, pero dentro del salón que la invitó.
        </p>
        <p>Los días se calculan con la hora de Argentina.</p>
      </div>
    </>
  )
}
