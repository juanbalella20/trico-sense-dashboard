import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { verificarAcceso } from './acceso'

const sha = (s: string) => createHash('sha256').update(s).digest('hex')
const basic = (s: string) => 'Basic ' + Buffer.from(s).toString('base64')
const ACCESOS = `ana:${sha('clave-a')}, beto:${sha('con:dos:puntos')}`

describe('verificarAcceso', () => {
  it('fails closed when nothing valid is configured', () => {
    for (const v of [undefined, '', ' ', 'ana', 'ana:plaintext', `:${sha('x')}`])
      expect(verificarAcceso(basic('ana:plaintext'), v)).toBe('sin-configurar')
  })
  it('rejects the whole setting if one entry is malformed', () => {
    expect(verificarAcceso(basic('ana:clave-a'), `${ACCESOS},carla:oops`)).toBe('sin-configurar')
  })
  it('accepts each person only with their own password', () => {
    expect(verificarAcceso(basic('ana:clave-a'), ACCESOS)).toBe('ok')
    expect(verificarAcceso(basic('beto:con:dos:puntos'), ACCESOS)).toBe('ok')
    expect(verificarAcceso(basic('ana:con:dos:puntos'), ACCESOS)).toBe('denegado')
  })
  it('rejects missing, malformed and unknown credentials', () => {
    for (const h of [null, '', 'Bearer x', 'Basic', 'Basic !!!', basic('ana'), basic('ana:'), basic('otro:clave-a')])
      expect(verificarAcceso(h, ACCESOS)).toBe('denegado')
  })
})
