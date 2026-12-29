import { describe, expect, it } from 'vitest'
import { apostarComCredito, apostarComNota, criarMesa } from './mesa.js'
import { fecharRodada } from './rodada.js'

const somar = (objeto) => Object.values(objeto).reduce((s, v) => s + v, 0)

function exemplo() {
  let mesa = criarMesa(['ana', 'bia', 'caio', 'duda', 'edu'])
  for (const [jogador, nota] of [['ana', 20], ['bia', 10], ['caio', 2], ['duda', 2], ['edu', 2]]) {
    mesa = apostarComNota(mesa, jogador, nota)
  }
  return mesa
}

describe('fecharRodada', () => {
  it('gera os valores do exemplo de referência', () => {
    const mesa = fecharRodada(exemplo(), 'caio')
    expect(mesa.saldos).toEqual({ ana: -2, bia: -2, caio: 8, duda: -2, edu: -2 })
    expect(mesa.notas.map((n) => [n.valor, n.creditos])).toEqual([
      [20, { ana: 18, caio: 2 }],
      [10, { bia: 8, caio: 2 }],
    ])
    expect(mesa.rodadas[0]).toMatchObject({ numero: 1, pote: 10, vencedorId: 'caio' })
    expect(mesa.rodadas[0].levadas.map((n) => n.valor)).toEqual([2, 2, 2])
    expect(mesa.apostas).toEqual([])
  })

  it('devolve ao vencedor a própria nota inteira', () => {
    const mesa = fecharRodada(exemplo(), 'ana')
    expect(mesa.rodadas[0].levadas.map((n) => n.valor)).toEqual([20, 2, 2, 2])
    expect(mesa.notas.map((n) => n.creditos)).toEqual([{ bia: 8, ana: 2 }])
  })

  it('mantém saldos zerados e créditos iguais ao valor das notas em várias rodadas', () => {
    let mesa = exemplo()
    mesa = fecharRodada(mesa, 'caio')
    for (const vencedor of ['bia', 'ana', 'caio']) {
      mesa = apostarComCredito(mesa, 'ana', 1)
      mesa = apostarComCredito(mesa, 'bia', 2)
      mesa = apostarComNota(mesa, 'caio', 5)
      mesa = fecharRodada(mesa, vencedor)
      expect(somar(mesa.saldos)).toBe(0)
      for (const nota of mesa.notas) expect(somar(nota.creditos)).toBe(nota.valor)
    }
  })

  it('recusa rodada com menos de 2 apostas ou vencedor que não apostou', () => {
    const uma = apostarComNota(criarMesa(['ana', 'bia']), 'ana', 2)
    expect(() => fecharRodada(uma, 'ana')).toThrow(expect.objectContaining({ codigo: 'POUCAS_APOSTAS' }))
    expect(() => fecharRodada(exemplo(), 'zeca')).toThrow(
      expect.objectContaining({ codigo: 'VENCEDOR_INVALIDO' }),
    )
  })
})
