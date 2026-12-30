import type { Actividad, Cuenta, Dia, Salon } from './tipos'

// What the dashboard needs, without saying where it comes from. Each port can
// move from SQL to the TricoSense API on its own (see container.ts).

export interface CuentasPort {
  listar(): Promise<Cuenta[]>
}

export interface SalonesPort {
  listar(): Promise<Salon[]>
}

export interface ActividadPort {
  /** Activity from `desde` (inclusive) until today. */
  listarDesde(desde: Dia): Promise<Actividad[]>
}

export interface Puertos {
  cuentas: CuentasPort
  salones: SalonesPort
  actividad: ActividadPort
}
