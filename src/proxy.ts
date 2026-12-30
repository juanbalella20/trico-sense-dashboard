import { NextResponse, type NextRequest } from 'next/server'
import { verificarAcceso } from './infrastructure/acceso'

// Asks for name and password on every request. The pages check again before
// reading data (app/acceso.ts), so skipping this file is not enough to get in.
export function proxy(request: NextRequest) {
  const acceso = verificarAcceso(request.headers.get('authorization'))
  if (acceso === 'ok') {
    const res = NextResponse.next()
    res.headers.set('X-Frame-Options', 'DENY')
    res.headers.set('Referrer-Policy', 'no-referrer')
    return res
  }
  const headers = { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
  if (acceso === 'sin-configurar') {
    console.error('[acceso] DASHBOARD_ACCESOS is missing or malformed: every request is refused')
    return new NextResponse('El panel no está disponible: falta configurar el acceso.', { status: 503, headers })
  }
  return new NextResponse('Se necesita usuario y contraseña para ver el panel.', {
    status: 401,
    headers: { ...headers, 'WWW-Authenticate': 'Basic realm="Panel Trico Sense", charset="UTF-8"' },
  })
}
