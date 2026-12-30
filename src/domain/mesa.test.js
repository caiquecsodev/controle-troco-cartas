import { describe, expect, it } from 'vitest'
import { VALORES_NOTA } from './constantes.js'
import {
  apostarComCredito,
  apostarComNota,
  criarMesa,
  notasParaApostar,
  valorDoPote,
} from './mesa.js'

const nova = () => criarMesa(['ana', 'bia', 'caio'])
// Encerra a rodada sem distribuir o pote (isso é da #3), só para apostar de novo.
const proximaRodada = (mesa) => ({ ...mesa, apostas: [] })
const erro = (codigo) => expect.objectContaining({ codigo })
const total = (mesa, nota) =>
  Object.values(nota.creditos).reduce((s, v) => s + v, 0) +
  mesa.apostas.filter((a) => a.notaId === nota.id).reduce((s, a) => s + a.valor, 0)

describe('apostarComNota', () => {
  it.each(VALORES_NOTA)('nota de %i: R$ 2 no pote e o resto como crédito', (valor) => {
    const mesa = apostarComNota(nova(), 'ana', valor)
    const [nota] = mesa.notas
    expect(nota).toMatchObject({ valor, donoId: 'ana' })
    expect(nota.creditos).toEqual(valor > 2 ? { ana: valor - 2 } : {})
    expect(valorDoPote(mesa)).toBe(2)
    expect(total(mesa, nota)).toBe(valor)
  })

  it('não junta créditos de notas diferentes', () => {
    let mesa = apostarComNota(nova(), 'ana', 10)
    mesa = apostarComNota(proximaRodada(mesa), 'ana', 5)
    expect(mesa.notas.map((n) => n.creditos)).toEqual([{ ana: 8 }, { ana: 3 }])
    expect(mesa.notas.map((n) => n.id)).toEqual([1, 2])
  })

  it('não altera a mesa recebida', () => {
    const mesa = nova()
    apostarComNota(mesa, 'ana', 10)
    expect(mesa).toEqual(nova())
  })

  it.each([0, 1, 3, 100, '10'])('recusa nota inexistente: %j', (valor) => {
    expect(() => apostarComNota(nova(), 'ana', valor)).toThrow(erro('NOTA_INVALIDA'))
  })

  it('recusa jogador fora da mesa e aposta repetida na rodada', () => {
    expect(() => apostarComNota(nova(), 'zeca', 2)).toThrow(erro('JOGADOR_DESCONHECIDO'))
    const mesa = apostarComNota(nova(), 'ana', 2)
    expect(() => apostarComNota(mesa, 'ana', 2)).toThrow(erro('JA_APOSTOU'))
  })
})

describe('apostarComCredito', () => {
  const comNota = (valor) => proximaRodada(apostarComNota(nova(), 'ana', valor))

  it('desconta o crédito e coloca R$ 2 no pote', () => {
    const antes = comNota(10)
    const mesa = apostarComCredito(antes, 'ana', 1)
    expect(mesa.notas[0].creditos).toEqual({ ana: 6 })
    expect(mesa.apostas).toEqual([{ jogadorId: 'ana', notaId: 1, valor: 2 }])
    expect(total(mesa, mesa.notas[0])).toBe(total(antes, antes.notas[0]))
    expect(antes.notas[0].creditos).toEqual({ ana: 8 })
  })

  it('usa o crédito em nota de outro dono sem mexer no dos demais', () => {
    const base = comNota(20)
    base.notas[0].creditos = { ana: 16, caio: 4 }
    const mesa = apostarComCredito(base, 'caio', 1)
    expect(mesa.notas[0].creditos).toEqual({ ana: 16, caio: 2 })
  })

  it('remove o crédito zerado e mantém a nota na mesa', () => {
    const base = comNota(10)
    base.notas[0].creditos = { ana: 2 }
    const depois = apostarComCredito(base, 'ana', 1)
    expect(depois.notas).toHaveLength(1)
    expect(depois.notas[0].creditos).toEqual({})
  })

  it('recusa sem crédito, com sobra menor que R$ 2 ou nota inexistente', () => {
    const uma = apostarComCredito(comNota(5), 'ana', 1) // restam R$ 1
    const mesa = proximaRodada(uma)
    expect(() => apostarComCredito(mesa, 'ana', 1)).toThrow(erro('CREDITO_INSUFICIENTE'))
    expect(() => apostarComCredito(mesa, 'bia', 1)).toThrow(erro('CREDITO_INSUFICIENTE'))
    expect(() => apostarComCredito(mesa, 'ana', 99)).toThrow(erro('NOTA_NAO_ENCONTRADA'))
  })

  it('recusa quem já apostou na rodada', () => {
    const mesa = apostarComNota(nova(), 'ana', 10)
    expect(() => apostarComCredito(mesa, 'ana', 1)).toThrow(erro('JA_APOSTOU'))
  })
})

describe('notasParaApostar', () => {
  it('lista só as notas em que o crédito cobre a aposta', () => {
    let mesa = apostarComNota(nova(), 'ana', 2)
    mesa = apostarComNota(proximaRodada(mesa), 'ana', 10)
    expect(notasParaApostar(mesa, 'ana').map((n) => n.id)).toEqual([2])
    expect(notasParaApostar(mesa, 'bia')).toEqual([])
  })
})
