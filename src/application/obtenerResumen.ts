import type { Puertos } from '@/domain/puertos'
import { diasEntre, lunesDe, mediana, SEMANAS_GRAFICO, sumarDias } from '@/domain/reglas'
import type { Dia, Funcion } from '@/domain/tipos'

/** `dias` is the window typed by the user: today plus the previous dias - 1 days. */
export async function obtenerResumen(puertos: Puertos, hoy: Dia, dias: number) {
  const desdeVentana = sumarDias(hoy, 1 - dias)
  const desdeGrafico = sumarDias(lunesDe(hoy), -7 * (SEMANAS_GRAFICO - 1))
  const [cuentas, salones, actividad] = await Promise.all([
    puertos.cuentas.listar(),
    puertos.salones.listar(),
    puertos.actividad.listarDesde(desdeVentana < desdeGrafico ? desdeVentana : desdeGrafico),
  ])
  const enVentana = actividad.filter((a) => a.dia >= desdeVentana)

  const semanas = Array.from({ length: SEMANAS_GRAFICO }, (_, i) => ({ lunes: sumarDias(desdeGrafico, 7 * i), turnos: 0 }))
  for (const a of actividad) {
    const semana = a.funcion === 'turnos' && semanas.find((s) => s.lunes === lunesDe(a.dia))
    if (semana) semana.turnos += a.cantidad
  }

  const porFuncion = new Map<Funcion, { salones: Set<string>; registros: number }>()
  for (const a of enVentana) {
    const f = porFuncion.get(a.funcion) ?? { salones: new Set(), registros: 0 }
    f.salones.add(a.salonId)
    f.registros += a.cantidad
    porFuncion.set(a.funcion, f)
  }

  const esperas = salones.flatMap((s) => (s.primerTurno ? [diasEntre(s.alta, s.primerTurno)] : []))

  return {
    registrados: cuentas.length,
    nuevos: cuentas.filter((c) => c.alta >= desdeVentana).length,
    sinConfirmar: cuentas.filter((c) => !c.emailConfirmado).length,
    activos: new Set(enVentana.map((a) => a.usuarioId)).size,
    semanas,
    funciones: [...porFuncion]
      .map(([funcion, f]) => ({ funcion, salones: f.salones.size, registros: f.registros }))
      .sort((a, b) => b.salones - a.salones || b.registros - a.registros),
    primerTurno: { medianaDias: mediana(esperas), conTurno: esperas.length, total: salones.length },
  }
}
