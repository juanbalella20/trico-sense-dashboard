/** Calendar day in Argentina, as YYYY-MM-DD. ISO days sort and compare as strings. */
export type Dia = string

export interface Cuenta {
  id: string
  alta: Dia
  emailConfirmado: boolean
}

export interface Salon {
  id: string
  nombre: string
  dueno: string
  email: string
  /** Plan name, as TricoSense defines it (Free, Tier 1). */
  tier: string
  alta: Dia
  /** Latest login of anyone in the salon. A session can stay open long after it. */
  ultimoLogin: Dia | null
  /** Last day anyone in the salon created something. */
  ultimaCreacion: Dia | null
  primerTurno: Dia | null
  /** At least one turno or ticket was ever loaded. */
  usoAgendaOCaja: boolean
}

export type Funcion =
  | 'turnos' | 'tickets' | 'clientes' | 'productos' | 'servicios'
  | 'empleados' | 'gastos' | 'vales' | 'liquidaciones' | 'configuracion'

export const NOMBRE_FUNCION: Record<Funcion, string> = {
  turnos: 'Agenda (turnos)',
  tickets: 'Caja (tickets)',
  clientes: 'Clientes',
  productos: 'Productos',
  servicios: 'Servicios',
  empleados: 'Equipo',
  gastos: 'Gastos',
  vales: 'Vales',
  liquidaciones: 'Liquidaciones',
  configuracion: 'Configuración del salón',
}

/** How many records one user created in one day with one function. */
export interface Actividad {
  usuarioId: string
  salonId: string
  dia: Dia
  funcion: Funcion
  cantidad: number
}
