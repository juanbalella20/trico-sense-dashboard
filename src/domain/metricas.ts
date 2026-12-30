import { DETALLE_ESTADO, DIAS_NUEVO, DIAS_SIN_SENAL, ESTADOS, SEMANAS_GRAFICO, SEMANAS_PROMEDIO } from './reglas'

export type Confianza = 'si' | 'con-cuidado'

export const NOMBRE_CONFIANZA: Record<Confianza, string> = { si: 'Sí', 'con-cuidado': 'Con cuidado' }

export interface Metrica {
  id: string
  nombre: string
  /** One line shown next to the number. */
  breve: string
  pregunta: string
  calculo: string
  noIncluye: string
  confianza: Confianza
}

// Single source for every explanation: the screens and the "Cómo leer estos
// datos" page both read from here.
const definiciones = {
  registrados: {
    nombre: 'Usuarios registrados',
    breve: 'Todas las cuentas creadas, incluidas las de colaboradores invitados.',
    pregunta: '¿Cuántas personas crearon una cuenta?',
    calculo: 'Se cuentan todas las cuentas de Trico Sense, hayan usado o no el sistema. Se indica aparte cuántas no confirmaron su correo.',
    noIncluye: 'Las cuentas de prueba del equipo y las cuentas eliminadas.',
    confianza: 'si',
  },
  activos: {
    nombre: 'Usuarios activos',
    breve: 'Hoy, “activo” significa que creó algo. Quien solo entró a mirar no aparece.',
    pregunta: '¿Cuántas personas están usando el sistema?',
    calculo: 'Se cuentan las personas que crearon al menos un registro (un turno, un ticket, un producto, etc.) en los días elegidos, incluido el día de hoy. Cada persona cuenta una sola vez.',
    noIncluye: 'A quien solo consultó información, ni a quien solo modificó o borró algo: Trico Sense todavía no guarda esos datos. El número real de personas activas puede ser mayor.',
    confianza: 'con-cuidado',
  },
  turnos: {
    nombre: 'Turnos por semana',
    breve: 'Turnos cargados en la agenda, según el día en que se cargaron.',
    pregunta: '¿Usan Trico Sense en el día a día o siguen con el cuaderno?',
    calculo: `En el resumen se muestran las últimas ${SEMANAS_GRAFICO} semanas, de lunes a domingo; la última está en curso. Por salón se muestra el promedio de las últimas ${SEMANAS_PROMEDIO} semanas, o desde su alta si es más reciente.`,
    noIncluye: 'Los turnos borrados. Los cancelados sí se cuentan, porque alguien los cargó. No indica para qué día era el turno.',
    confianza: 'si',
  },
  funciones: {
    nombre: 'Funciones más usadas',
    breve: 'Ordenadas por cantidad de salones que cargaron algo en cada una.',
    pregunta: '¿Qué partes del sistema valoran y cuáles casi no usan?',
    calculo: 'Para cada función se cuentan los salones que crearon al menos un registro en los días elegidos. Se ordena por salones, y no por registros, para que un salón que carga cien productos de una vez no altere el resultado.',
    noIncluye: 'Las funciones que solo se consultan, como Finanzas, ni los mensajes de WhatsApp: hoy no dejan registro. Que una función no aparezca no prueba que nadie la use.',
    confianza: 'con-cuidado',
  },
  primerTurno: {
    nombre: 'Tiempo hasta el primer turno',
    breve: 'Días entre la creación de la cuenta y el primer turno cargado.',
    pregunta: '¿Arrancan solos o se frenan apenas entran?',
    calculo: 'Se toma la mediana: la mitad de los salones tardó ese tiempo o menos. Se muestra junto a cuántos salones llegaron a cargar un turno.',
    noIncluye: 'A los salones que nunca cargaron un turno, por eso conviene leer los dos números juntos. Si un salón borró su primer turno, se toma el siguiente.',
    confianza: 'si',
  },
  tier: {
    nombre: 'Tier',
    breve: 'El plan que tiene hoy el salón: Free o Tier 1.',
    pregunta: '¿Qué salones ya tienen un plan pago y a cuáles se les puede ofrecer?',
    calculo: 'Se muestra el plan que el salón tiene asignado en Trico Sense en este momento.',
    noIncluye: 'Desde cuándo tiene ese plan, si cambió antes, ni si está al día con el pago.',
    confianza: 'si',
  },
  ultimaSenal: {
    nombre: 'Última señal',
    breve: 'Último día en que alguien del salón inició sesión o cargó algo.',
    pregunta: '¿A qué salón hay que escribirle hoy?',
    calculo: 'Se toma la fecha más reciente entre el último inicio de sesión y el último registro creado por cualquier persona del salón.',
    noIncluye: 'Las visitas con la sesión ya abierta. Una persona puede entrar todos los días sin volver a iniciar sesión, y si no carga nada no se ve.',
    confianza: 'con-cuidado',
  },
  diasActivos: {
    nombre: 'Días activos por semana',
    breve: 'En cuántos días de la semana, en promedio, alguien del salón cargó algo.',
    pregunta: '¿Tienen el hábito de usarlo al menos 3 días por semana?',
    calculo: `Se cuentan los días con al menos un registro creado y se promedian las últimas ${SEMANAS_PROMEDIO} semanas, o desde el alta si es más reciente.`,
    noIncluye: 'Los días en que el salón solo consultó información.',
    confianza: 'con-cuidado',
  },
  estado: {
    nombre: 'Estado del salón',
    breve: 'Una guía para decidir a quién contactar primero.',
    pregunta: '¿Quién necesita ayuda y quién está dejando de usarlo?',
    calculo: ESTADOS.map((e) => `${DETALLE_ESTADO[e].nombre}: ${DETALLE_ESTADO[e].significa}`).join(' '),
    noIncluye: `El motivo. Un salón cerrado por vacaciones más de ${DIAS_SIN_SENAL} días también figura en riesgo, igual que uno que solo consulta con la sesión abierta. El límite de ${DIAS_NUEVO} días es un criterio inicial que se puede ajustar.`,
    confianza: 'con-cuidado',
  },
} satisfies Record<string, Omit<Metrica, 'id'>>

export type IdMetrica = keyof typeof definiciones

export const METRICAS = Object.entries(definiciones).map(([id, m]) => ({ id, ...m }) as Metrica & { id: IdMetrica })
export const metrica = (id: IdMetrica): Metrica => ({ id, ...definiciones[id] })
