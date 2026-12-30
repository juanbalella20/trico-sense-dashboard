import type { Puertos } from '@/domain/puertos'
import { hoyEnArgentina, sumarDias } from '@/domain/reglas'
import type { Actividad, Funcion, Salon } from '@/domain/tipos'

// Made-up data, relative to today so every state always shows up. Used only when
// DATA_SOURCE=ejemplo; the screens then carry a permanent notice.

interface Caso {
  nombre: string
  /** Days ago. */
  alta: number
  tier?: string
  login: number
  primerTurno?: number
  /** Loads something every `cada` days, from `desde` to `hasta` days ago. */
  uso?: { desde: number; hasta: number; cada: number; turnos: number; funciones: Funcion[]; personas?: number }
}

const CASOS: Caso[] = [
  { nombre: 'Uno', alta: 120, tier: 'Tier 1', login: 20, primerTurno: 119, uso: { desde: 119, hasta: 0, cada: 1, turnos: 9, funciones: ['tickets', 'clientes', 'gastos', 'liquidaciones'], personas: 3 } },
  { nombre: 'Dos', alta: 64, login: 3, primerTurno: 61, uso: { desde: 61, hasta: 1, cada: 2, turnos: 6, funciones: ['tickets', 'clientes'], personas: 2 } },
  { nombre: 'Tres', alta: 35, login: 5, primerTurno: 35, uso: { desde: 35, hasta: 2, cada: 3, turnos: 4, funciones: ['tickets', 'productos'] } },
  { nombre: 'Cuatro', alta: 90, tier: 'Tier 1', login: 40, primerTurno: 82, uso: { desde: 82, hasta: 16, cada: 2, turnos: 5, funciones: ['tickets', 'clientes'] } },
  { nombre: 'Cinco', alta: 50, login: 11, primerTurno: 38, uso: { desde: 38, hasta: 11, cada: 4, turnos: 2, funciones: ['vales'] } },
  { nombre: 'Seis', alta: 28, login: 28 },
  { nombre: 'Siete', alta: 15, login: 9, uso: { desde: 15, hasta: 12, cada: 1, turnos: 0, funciones: ['servicios', 'empleados'] } },
  { nombre: 'Ocho', alta: 5, login: 4, uso: { desde: 5, hasta: 4, cada: 1, turnos: 0, funciones: ['servicios', 'configuracion'] } },
  { nombre: 'Nueve', alta: 1, login: 1 },
]

export function puertosDeEjemplo(hoy = hoyEnArgentina()): Puertos {
  const hace = (n: number) => sumarDias(hoy, -n)
  const personas = (c: Caso) => Array.from({ length: c.uso?.personas ?? 1 }, (_, p) => `${c.nombre}-${p}`)

  const actividad = CASOS.flatMap((c) => {
    const filas: Actividad[] = []
    const { uso } = c
    if (!uso) return filas
    for (let n = uso.desde; n >= uso.hasta; n -= uso.cada) {
      const base = { salonId: c.nombre, dia: hace(n) }
      if (uso.turnos) filas.push({ ...base, usuarioId: `${c.nombre}-0`, funcion: 'turnos', cantidad: uso.turnos + (n % 3) })
      personas(c).forEach((usuarioId, p) => {
        filas.push({ ...base, usuarioId, funcion: uso.funciones[(n + p) % uso.funciones.length], cantidad: 1 + (n % 4) })
      })
    }
    return filas
  })

  return {
    cuentas: {
      listar: async () => CASOS.flatMap((c) => personas(c).map((id) => ({ id, alta: hace(c.alta), emailConfirmado: c.nombre !== 'Nueve' }))),
    },
    salones: {
      listar: async () => CASOS.map((c): Salon => ({
        id: c.nombre,
        nombre: `Salón Ejemplo ${c.nombre}`,
        dueno: `Persona Ficticia ${c.nombre}`,
        email: `${c.nombre.toLowerCase()}@ejemplo.test`,
        tier: c.tier ?? 'Free',
        alta: hace(c.alta),
        ultimoLogin: hace(c.login),
        ultimaCreacion: actividad.filter((a) => a.salonId === c.nombre).map((a) => a.dia).sort().at(-1) ?? null,
        primerTurno: c.primerTurno === undefined ? null : hace(c.primerTurno),
        usoAgendaOCaja: c.primerTurno !== undefined,
      })),
    },
    actividad: { listarDesde: async (desde) => actividad.filter((a) => a.dia >= desde) },
  }
}
