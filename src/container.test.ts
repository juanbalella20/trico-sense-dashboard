import { afterEach, describe, expect, it, vi } from 'vitest'
import { crearPuertos } from './container'

afterEach(() => vi.unstubAllEnvs())

describe('crearPuertos', () => {
  it('never falls back to sample data', () => {
    for (const fuente of ['', 'otra']) {
      vi.stubEnv('DATA_SOURCE', fuente)
      expect(() => crearPuertos()).toThrow(/DATA_SOURCE/)
    }
    vi.stubEnv('DATA_SOURCE', 'postgres')
    vi.stubEnv('DATABASE_URL', '')
    expect(() => crearPuertos()).toThrow(/DATABASE_URL/)
  })
  it('serves sample data only when asked to', async () => {
    vi.stubEnv('DATA_SOURCE', 'ejemplo')
    const salones = await crearPuertos().salones.listar()
    expect(salones.length).toBeGreaterThan(0)
    expect(salones.every((s) => s.email.endsWith('@ejemplo.test'))).toBe(true)
  })
})
