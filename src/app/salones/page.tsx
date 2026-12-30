import type { Metadata } from 'next'
import Link from 'next/link'
import { enlaceSalones, filtrarSalones, leerFiltros } from '@/application/filtrarSalones'
import { obtenerSalones } from '@/application/obtenerSalones'
import { EstadoSalon } from '@/components/EstadoSalon'
import { Explicacion } from '@/components/Explicacion'
import { FiltrosSalones } from '@/components/FiltrosSalones'
import { diaLargo, hace, numero, plural, promedio } from '@/components/formato'
import { crearPuertos } from '@/container'
import { metrica } from '@/domain/metricas'
import { DETALLE_ESTADO, hoyEnArgentina, type Estado } from '@/domain/reglas'
import { exigirAcceso } from '../acceso'

export const metadata: Metadata = { title: 'Salones' }

/** New salons first: they are the ones the team looks at most. */
const ATAJOS: Estado[] = ['nuevo', 'en-riesgo', 'trabado', 'activo']
const EN_TABLA = ['ultimaSenal', 'diasActivos', 'turnos'] as const

export default async function Salones({ searchParams }: PageProps<'/salones'>) {
  await exigirAcceso()
  const filtros = leerFiltros(await searchParams)
  const filtro = filtros.estado
  const hoy = hoyEnArgentina()
  const todos = await obtenerSalones(crearPuertos(), hoy)
  // Counts next to each state respect the other filters.
  const sinEstado = filtrarSalones(todos, { ...filtros, estado: undefined }, hoy)
  const visibles = filtro ? sinEstado.filter((s) => s.estado === filtro) : sinEstado
  const tiers = [...new Set([...todos.map((s) => s.tier), ...(filtros.tier ? [filtros.tier] : [])])].sort()

  return (
    <>
      <h1>Salones</h1>
      <FiltrosSalones filtros={filtros} tiers={tiers} />

      <nav className="filtros" aria-label="Filtrar por estado">
        <Link href={enlaceSalones({ ...filtros, estado: undefined })} prefetch={false} aria-current={filtro ? undefined : 'true'}>Todos ({numero(sinEstado.length)})</Link>
        {ATAJOS.map((e) => (
          <Link key={e} href={enlaceSalones({ ...filtros, estado: e })} prefetch={false} aria-current={filtro === e ? 'true' : undefined}>
            {DETALLE_ESTADO[e].nombre} ({numero(sinEstado.filter((s) => s.estado === e).length)})
          </Link>
        ))}
      </nav>
      {filtro && <p className="significado">{DETALLE_ESTADO[filtro].significa} <strong>{DETALLE_ESTADO[filtro].accion}</strong></p>}

      <div className="contenedor-tabla">
        <table className="adaptable">
          <caption>{numero(visibles.length)} de {plural(todos.length, 'salón', 'salones')}</caption>
          <thead>
            <tr>
              <th scope="col">Salón</th><th scope="col">Dueño</th><th scope="col">Estado</th><th scope="col">{metrica('tier').nombre}</th><th scope="col">Alta</th>
              {EN_TABLA.map((id) => <th key={id} scope="col">{metrica(id).nombre}</th>)}
            </tr>
          </thead>
          <tbody>
            {visibles.map((s) => (
              <tr key={s.id}>
                <th scope="row">{s.nombre}</th>
                <td data-titulo="Dueño"><span>{s.dueno}<br /><a href={`mailto:${s.email}`}>{s.email}</a></span></td>
                <td data-titulo="Estado"><EstadoSalon estado={s.estado} /></td>
                <td data-titulo={metrica('tier').nombre}>{s.tier}</td>
                <td data-titulo="Alta">{diaLargo(s.alta)}</td>
                <td data-titulo={metrica('ultimaSenal').nombre}>{s.ultimaSenal ? hace(s.ultimaSenal, hoy) : 'Sin registro'}</td>
                <td data-titulo={metrica('diasActivos').nombre} className="num">{promedio(s.diasActivosPorSemana)}</td>
                <td data-titulo={metrica('turnos').nombre} className="num">{promedio(s.turnosPorSemana)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {visibles.length === 0 && <p className="vacio">Ningún salón coincide con estos filtros.</p>}
      </div>

      <h2>Qué significa cada columna</h2>
      <div className="grilla">
        {(['estado', 'tier', ...EN_TABLA] as const).map((id) => (
          <section key={id} className="tarjeta"><h3>{metrica(id).nombre}</h3><Explicacion id={id} /></section>
        ))}
      </div>
    </>
  )
}
