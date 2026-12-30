import type { Puertos } from '@/domain/puertos'
import { estadoDelSalon, porSemana, SEMANAS_PROMEDIO, sumarDias, ultimaSenal } from '@/domain/reglas'
import type { Dia } from '@/domain/tipos'

/** Every salon with its state and weekly averages. filtrarSalones sorts them. */
export async function obtenerSalones({ salones, actividad }: Pick<Puertos, 'salones' | 'actividad'>, hoy: Dia) {
  const [lista, registros] = await Promise.all([
    salones.listar(),
    actividad.listarDesde(sumarDias(hoy, 1 - 7 * SEMANAS_PROMEDIO)),
  ])

  const uso = new Map<string, { dias: Set<Dia>; turnos: number }>()
  for (const a of registros) {
    const u = uso.get(a.salonId) ?? { dias: new Set(), turnos: 0 }
    u.dias.add(a.dia)
    if (a.funcion === 'turnos') u.turnos += a.cantidad
    uso.set(a.salonId, u)
  }

  return lista.map((s) => {
    const u = uso.get(s.id)
    // Imported or seeded records can be older than the account.
    const inicio = [s.alta, ...(u?.dias ?? [])].sort()[0]
    return {
      ...s,
      estado: estadoDelSalon(s, hoy),
      ultimaSenal: ultimaSenal(s),
      diasActivosPorSemana: porSemana(u?.dias.size ?? 0, inicio, hoy),
      turnosPorSemana: porSemana(u?.turnos ?? 0, inicio, hoy),
    }
  })
}
