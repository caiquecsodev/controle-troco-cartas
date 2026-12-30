import { describe, expect, it } from 'vitest'
import { calcularAcerto } from './acerto.js'
import { desfazerUltima, montarRodada, semNota } from './automatico.js'
import { VALORES_NOTA } from './constantes.js'
import { desfazerRodada, desfazerSaida, saidaPorDesfazer } from './desfazer.js'
import { apostarComCredito, apostarComNota, criarMesa, notasParaApostar } from './mesa.js'
import { fecharRodada } from './rodada.js'
import { planejarSaida, sairDaMesa } from './saida.js'

const somar = (valores) => valores.reduce((s, v) => s + v, 0)
const creditoTotal = (mesa, id) => somar(mesa.notas.map((n) => n.creditos[id] ?? 0))
const erro = (codigo) => expect.objectContaining({ codigo })

// ana 20, bia 10, caio 2; caio vence: ana tem 18 na própria nota, bia 8 na dela,
// caio 2 em cada uma.
function base() {
  let mesa = criarMesa(['ana', 'bia', 'caio'])
  mesa = apostarComNota(mesa, 'ana', 20)
  mesa = apostarComNota(mesa, 'bia', 10)
  return fecharRodada(apostarComNota(mesa, 'caio', 2), 'caio')
}

// Dinheiro que entra (+) no bolso de cada um com as instruções da saída.
function pagar(bolso, plano, quemSai) {
  for (const n of plano.leva) bolso[quemSai] += n.valor
  for (const n of plano.pegam) bolso[n.jogadorId] += n.valor
  for (const t of plano.transferencias) {
    expect(t.valor).toBeGreaterThan(0)
    bolso[t.de] -= t.valor
    bolso[t.para] += t.valor
  }
}

// bolso + crédito na mesa = saldo, para todos, inclusive quem já saiu.
function conferir(mesa, bolso) {
  for (const nota of mesa.notas) {
    expect(somar(Object.values(nota.creditos))).toBe(nota.valor)
    for (const [id, valor] of Object.entries(nota.creditos)) {
      expect(valor).toBeGreaterThan(0)
      expect(mesa.jogadores.map(String)).toContain(id)
      expect(valor).toBeLessThan(nota.valor)
    }
  }
  for (const id of Object.keys(mesa.saldos)) {
    expect(bolso[id] + creditoTotal(mesa, Number(id) || id)).toBe(mesa.saldos[id])
  }
  expect(somar(Object.values(mesa.saldos))).toBe(0)
}

describe('saída de um jogador', () => {
  it.each([
    ['quem está ganhando', 'caio', { ana: -20, bia: -10, caio: 0 }],
    ['quem está perdendo e é dono de nota compartilhada', 'ana', { ana: -20, bia: -10, caio: 0 }],
    ['dono da outra nota compartilhada', 'bia', { ana: -20, bia: -10, caio: 0 }],
  ])('%s', (_, quemSai, bolso) => {
    const mesa = base()
    const saldo = mesa.saldos[quemSai]
    pagar(bolso, planejarSaida(mesa, quemSai), quemSai)
    const depois = sairDaMesa(mesa, quemSai)

    expect(bolso[quemSai]).toBe(saldo)
    expect(depois.jogadores).not.toContain(quemSai)
    expect(depois.saldos).toEqual(mesa.saldos)
    conferir(depois, bolso)
  })

  it('quem leva nota maior que o crédito devolve o troco a quem tinha parte nela', () => {
    const plano = planejarSaida(base(), 'ana') // 18 de crédito na nota de 20
    expect(plano.leva).toEqual([{ notaId: 1, valor: 20 }])
    expect(plano.transferencias).toEqual([{ de: 'ana', para: 'caio', valor: 2 }])
  })

  it('sem nota que sirva, recebe em um pagamento só', () => {
    const plano = planejarSaida(base(), 'caio') // R$ 2 em cada nota
    expect(plano.leva).toEqual([])
    expect(plano.transferencias).toEqual([{ de: 'ana', para: 'caio', valor: 4 }])
  })

  it('nota que fica toda de uma pessoa sai da mesa com ela', () => {
    const mesa = {
      ...criarMesa([1, 2, 3]),
      notas: [{ id: 1, valor: 10, donoId: 1, creditos: { 1: 6, 2: 4 } }],
      saldos: { 1: -4, 2: 4, 3: 0 },
    }
    const plano = planejarSaida(mesa, 2)
    expect(plano.pegam).toEqual([{ notaId: 1, valor: 10, jogadorId: 1 }])
    expect(plano.transferencias).toEqual([{ de: 1, para: 2, valor: 4 }])
    expect(sairDaMesa(mesa, 2).notas).toEqual([])
  })

  it('recusa com rodada em andamento, jogador de fora ou só 2 na mesa', () => {
    const emAndamento = apostarComNota(base(), 'ana', 5)
    expect(() => sairDaMesa(emAndamento, 'bia')).toThrow(erro('RODADA_EM_ANDAMENTO'))
    expect(() => sairDaMesa(base(), 'zeca')).toThrow(erro('JOGADOR_DESCONHECIDO'))
    expect(() => sairDaMesa(sairDaMesa(base(), 'ana'), 'bia')).toThrow(erro('ULTIMOS_JOGADORES'))
  })

  it('desfazer traz o jogador de volta, na ordem em que as coisas aconteceram', () => {
    const antes = base()
    const saiu = sairDaMesa(antes, 'ana')
    expect(desfazerSaida(saiu)).toEqual({ ...antes, fora: [], saidas: [] })
    expect(() => desfazerRodada(saiu)).toThrow(erro('SAIDA_DEPOIS'))

    const jogou = fecharRodada(montarRodada(saiu), 'bia')
    expect(() => desfazerSaida(jogou)).toThrow(erro('SEM_SAIDA'))
    const voltou = desfazerUltima(jogou)
    expect(voltou.notas).toEqual(saiu.notas)
    expect(voltou.saldos).toEqual(saiu.saldos)
    expect(saidaPorDesfazer(voltou).jogadorId).toBe('ana')
  })

  it('partidas aleatórias com saídas: o dinheiro sempre fecha', () => {
    for (let semente = 1; semente <= 400; semente++) {
      let x = semente
      const sorteio = (n) => (x = (x * 48271) % 2147483647) % n
      const ids = Array.from({ length: 3 + (semente % 6) }, (_, i) => i + 1)
      const bolso = Object.fromEntries(ids.map((id) => [id, 0]))
      let mesa = criarMesa(ids)

      for (let r = 0; r < 14; r++) {
        for (const id of mesa.jogadores) {
          const notas = notasParaApostar(mesa, id)
          if (notas.length && sorteio(3)) {
            mesa = apostarComCredito(mesa, id, notas[sorteio(notas.length)].id)
          } else {
            const valor = VALORES_NOTA[sorteio(VALORES_NOTA.length)]
            bolso[id] -= valor
            mesa = apostarComNota(mesa, id, valor)
          }
        }
        const vencedor = mesa.jogadores[sorteio(mesa.jogadores.length)]
        mesa = fecharRodada(mesa, vencedor)
        for (const { valor } of mesa.rodadas.at(-1).levadas) bolso[vencedor] += valor

        if (mesa.jogadores.length > 2 && sorteio(3) === 0) {
          const quemSai = mesa.jogadores[sorteio(mesa.jogadores.length)]
          pagar(bolso, planejarSaida(mesa, quemSai), quemSai)
          mesa = sairDaMesa(mesa, quemSai)
          expect(bolso[quemSai]).toBe(mesa.saldos[quemSai])
        }
        conferir(mesa, bolso)
        expect(semNota(mesa).every((id) => mesa.jogadores.includes(id))).toBe(true)
      }

      const { notas, transferencias } = calcularAcerto(mesa)
      for (const n of notas) bolso[n.jogadorId] += n.valor
      for (const t of transferencias) {
        bolso[t.de] -= t.valor
        bolso[t.para] += t.valor
      }
      expect(bolso).toEqual(mesa.saldos)
    }
  }, 30_000)
})
