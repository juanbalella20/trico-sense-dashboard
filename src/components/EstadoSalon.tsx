import { DETALLE_ESTADO, type Estado } from '@/domain/reglas'

const ASPECTO: Record<Estado, [icono: string, tono: string]> = {
  'en-riesgo': ['▲', 'critico'],
  trabado: ['■', 'cuidado'],
  nuevo: ['★', 'neutro'],
  activo: ['✔', 'bien'],
}

export function EstadoSalon({ estado }: { estado: Estado }) {
  const [icono, tono] = ASPECTO[estado]
  return <span className="etiqueta" data-tono={tono}><span aria-hidden="true">{icono}</span> {DETALLE_ESTADO[estado].nombre}</span>
}
