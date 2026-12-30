import Link from 'next/link'
import { obtenerResumen } from '@/application/obtenerResumen'
import { diaLargo, numero, plural, promedio } from '@/components/formato'
import { GraficoSemanas } from '@/components/GraficoSemanas'
import { Tarjeta } from '@/components/Tarjeta'
import { crearPuertos } from '@/container'
import { DIAS_MAXIMO, DIAS_POR_DEFECTO, hoyEnArgentina, parsearDias, sumarDias } from '@/domain/reglas'
import { NOMBRE_FUNCION } from '@/domain/tipos'
import { exigirAcceso } from './acceso'

export default async function Resumen({ searchParams }: PageProps<'/'>) {
  await exigirAcceso()
  const pedido = (await searchParams).dias
  const leido = typeof pedido === 'string' ? parsearDias(pedido) : null
  const invalido = pedido !== undefined && leido === null
  const dias = leido ?? DIAS_POR_DEFECTO
  const hoy = hoyEnArgentina()
  const r = await obtenerResumen(crearPuertos(), hoy, dias)

  const periodo = dias === 1 ? 'hoy' : `en los últimos ${dias} días`
  const maximo = Math.max(1, ...r.funciones.map((f) => f.salones))
  const { medianaDias, conTurno, total } = r.primerTurno

  return (
    <>
      <h1>Resumen</h1>

      <form className="periodo" action="/">
        <label htmlFor="dias">Mostrar los últimos</label>
        <input key={dias} id="dias" name="dias" type="number" inputMode="numeric" min={1} max={DIAS_MAXIMO} step={1} required
          defaultValue={dias} aria-describedby="periodo-ayuda" />
        <span>días</span>
        <button type="submit">Aplicar</button>
        <span className="atajos">
          {[7, 15, 30, 90].map((n) => (
            <Link key={n} href={`/?dias=${n}`} prefetch={false} aria-current={n === dias ? 'true' : undefined}>{n} días</Link>
          ))}
        </span>
        <p id="periodo-ayuda">
          {invalido && <strong role="alert">Escriba un número entero de 1 a {DIAS_MAXIMO}. Se muestran {DIAS_POR_DEFECTO} días. </strong>}
          Del {diaLargo(sumarDias(hoy, 1 - dias))} al {diaLargo(hoy)}. Se aplica a usuarios activos, cuentas nuevas y funciones.
        </p>
      </form>

      <div className="grilla">
        <Tarjeta id="activos">
          <p className="cifra">{numero(r.activos)}</p>
          <p className="detalle">de {plural(r.registrados, 'registrado', 'registrados')}, {periodo}</p>
        </Tarjeta>
        <Tarjeta id="registrados">
          <p className="cifra">{numero(r.registrados)}</p>
          <p className="detalle">{plural(r.nuevos, 'cuenta nueva', 'cuentas nuevas')} {periodo} · {numero(r.sinConfirmar)} sin confirmar el correo</p>
        </Tarjeta>
        <Tarjeta id="primerTurno">
          <p className="cifra">
            {medianaDias === null ? 'Sin datos' : medianaDias === 0 ? 'El mismo día' : `${promedio(medianaDias)} ${medianaDias === 1 ? 'día' : 'días'}`}
          </p>
          <p className="detalle">Salones que cargaron al menos un turno: {numero(conTurno)} de {numero(total)}</p>
        </Tarjeta>
      </div>

      <div className="grilla ancha">
        <Tarjeta id="turnos"><GraficoSemanas semanas={r.semanas} /></Tarjeta>
        <Tarjeta id="funciones">
          {r.funciones.length === 0 ? <p className="vacio">Nadie cargó datos {periodo}.</p> : (
            <table className="barras">
              <thead><tr><th scope="col">Función</th><th scope="col">Salones</th><th scope="col">Registros</th></tr></thead>
              <tbody>
                {r.funciones.map((f) => (
                  <tr key={f.funcion}>
                    <th scope="row">{NOMBRE_FUNCION[f.funcion]}</th>
                    <td>
                      <span className="fila-barra">
                        <span className="pista"><span className="barra" style={{ inlineSize: `${(f.salones / maximo) * 100}%` }} /></span>
                        {numero(f.salones)}
                      </span>
                    </td>
                    <td>{numero(f.registros)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Tarjeta>
      </div>
    </>
  )
}
