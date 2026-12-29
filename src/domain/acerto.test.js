import { describe, expect, it } from 'vitest'
import { calcularAcerto } from './acerto.js'
import { VALORES_NOTA } from './constantes.js'
import { apostarComCredito, apostarComNota, criarMesa, notasParaApostar } from './mesa.js'
import { fecharRodada } from './rodada.js'

// Joga partidas pseudoaleatórias e acompanha o dinheiro que sai e entra do bolso.
function jogar(semente, quantos, rodadas) {
  let x = semente
  const sorteio = (n) => (x = (x * 48271) % 2147483647) % n
  const ids = Array.from({ length: quantos }, (_, i) => i + 1)
  const bolso = Object.fromEntries(ids.map((id) => [id, 0]))
  let mesa = criarMesa(ids)

  for (let r = 0; r < rodadas; r++) {
    for (const id of ids) {
      const comCredito = notasParaApostar(mesa, id)
      if (comCredito.length && sorteio(3)) {
        mesa = apostarComCredito(mesa, id, comCredito[sorteio(comCredito.length)].id)
      } else {
        const valor = VALORES_NOTA[sorteio(VALORES_NOTA.length)]
        bolso[id] -= valor
        mesa = apostarComNota(mesa, id, valor)
      }
    }
    const vencedor = ids[sorteio(quantos)]
    mesa = fecharRodada(mesa, vencedor)
    for (const { valor } of mesa.rodadas.at(-1).levadas) bolso[vencedor] += valor
  }
  return { mesa, bolso }
}

describe('calcularAcerto', () => {
  it('seguindo as instruções, cada um termina com o saldo mostrado', () => {
    for (let semente = 1; semente <= 60; semente++) {
      const { mesa, bolso } = jogar(semente, 2 + (semente % 7), 1 + (semente % 9))
      const { notas, transferencias } = calcularAcerto(mesa)

      expect(notas.map((n) => n.notaId)).toEqual(mesa.notas.map((n) => n.id))
      for (const n of notas) bolso[n.jogadorId] += n.valor
      for (const t of transferencias) {
        expect(t.valor).toBeGreaterThan(0)
        bolso[t.de] -= t.valor
        bolso[t.para] += t.valor
      }
      expect(bolso).toEqual(mesa.saldos)
      expect(transferencias.length).toBeLessThan(mesa.jogadores.length)
    }
  })

  it('não pede transferência quando as notas já resolvem', () => {
    const mesa = {
      ...criarMesa(['ana', 'bia']),
      notas: [
        { id: 1, valor: 10, creditos: { ana: 8, bia: 2 } },
        { id: 2, valor: 10, creditos: { ana: 2, bia: 8 } },
      ],
    }
    expect(calcularAcerto(mesa).transferencias).toEqual([])
  })

  it('separa em grupos para usar o menor número de transferências', () => {
    const mesa = {
      ...criarMesa([1, 2, 3, 4]),
      notas: [
        { id: 1, valor: 10, creditos: { 1: 5, 2: 5 } },
        { id: 2, valor: 20, creditos: { 3: 13, 4: 7 } },
      ],
    }
    expect(calcularAcerto(mesa).transferencias).toHaveLength(2)
  })

  it('recusa com rodada em andamento', () => {
    const mesa = apostarComNota(criarMesa(['ana', 'bia']), 'ana', 10)
    expect(() => calcularAcerto(mesa)).toThrow(expect.objectContaining({ codigo: 'RODADA_EM_ANDAMENTO' }))
  })
})
