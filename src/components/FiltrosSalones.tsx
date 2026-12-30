import Link from 'next/link'
import { enlaceSalones, ORDENES, SENALES, type Filtros } from '@/application/filtrarSalones'
import { DIAS_MAXIMO } from '@/domain/reglas'

function Rango({ titulo, id, min, max, tope }: { titulo: string; id: string; min?: number; max?: number; tope?: number }) {
  const comun = { type: 'number', inputMode: 'decimal', min: 0, max: tope, step: 0.1 } as const
  return (
    <fieldset>
      <legend>{titulo}</legend>
      <label>Desde <input {...comun} name={`${id}Min`} defaultValue={min} /></label>
      <label>Hasta <input {...comun} name={`${id}Max`} defaultValue={max} /></label>
    </fieldset>
  )
}

/** Plain GET form: the filters live in the URL, so a filtered view can be shared. */
export function FiltrosSalones({ filtros: f, tiers }: { filtros: Filtros; tiers: string[] }) {
  const url = enlaceSalones(f)
  const masAbierto = [f.senal, f.diasMin, f.diasMax, f.turnosMin, f.turnosMax].some((v) => v !== undefined)
  return (
    <form key={url} action="/salones" role="search" aria-label="Buscar y filtrar salones" className="buscador">
      {f.estado && <input type="hidden" name="estado" value={f.estado} />}
      <div className="campos">
        <label className="campo-ancho">Buscar
          <input type="search" name="q" defaultValue={f.q} placeholder="Salón, dueño o correo" autoComplete="off" />
        </label>
        <label>Tier
          <select name="tier" defaultValue={f.tier ?? ''}>
            <option value="">Todos</option>
            {tiers.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label>Alta en los últimos (días)
          <input type="number" name="alta" inputMode="numeric" min={1} max={DIAS_MAXIMO} step={1} defaultValue={f.alta} />
        </label>
        <label>Ordenar por
          <select name="orden" defaultValue={f.orden}>
            {Object.entries(ORDENES).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
          </select>
        </label>
      </div>
      <details open={masAbierto}>
        <summary>Más filtros</summary>
        <div className="campos">
          <label>Última señal
            <select name="senal" defaultValue={f.senal ?? ''}>
              <option value="">Cualquiera</option>
              {Object.entries(SENALES).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
            </select>
          </label>
          <Rango titulo="Días activos por semana" id="dias" min={f.diasMin} max={f.diasMax} tope={7} />
          <Rango titulo="Turnos por semana" id="turnos" min={f.turnosMin} max={f.turnosMax} />
        </div>
      </details>
      <div className="acciones">
        <button type="submit">Aplicar</button>
        {url !== '/salones' && <Link href="/salones" prefetch={false}>Quitar filtros</Link>}
      </div>
    </form>
  )
}
