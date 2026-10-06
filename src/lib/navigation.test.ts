import { describe, expect, it } from 'vitest'
import { centeredScrollTop, proportionalScrollTop } from './navigation'

describe('proportionalScrollTop', () => {
  it('mantém a posição relativa entre documentos de alturas diferentes', () => {
    const result = proportionalScrollTop(
      400,
      1200,
      400,
      2200,
      400,
    )
    expect(result).toBe(900)
  })

  it('retorna zero quando o documento de origem não possui rolagem', () => {
    expect(proportionalScrollTop(0, 400, 400, 1600, 400)).toBe(0)
  })

  it('limita o resultado ao máximo rolável do destino', () => {
    const result = proportionalScrollTop(2000, 1200, 400, 1000, 400)
    expect(result).toBe(600)
  })
})

describe('centeredScrollTop', () => {
  it('calcula a posição necessária para centralizar uma alteração', () => {
    const result = centeredScrollTop(
      200,
      100,
      600,
      650,
      40,
    )
    expect(result).toBe(470)
  })

  it('não produz posição negativa', () => {
    expect(centeredScrollTop(0, 100, 600, 110, 20)).toBe(0)
  })
})
