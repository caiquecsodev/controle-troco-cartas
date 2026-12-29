import { describe, expect, it } from 'vitest'
import { desfazerUltima, dividas, montarRodada, notaPadrao, semNota } from './automatico.js'
import { anularApostas } from './desfazer.js'
import { apostarComCredito, apostarComNota, criarMesa } from './mesa.js'
import { fecharRodada } from './rodada.js'

function primeiraFechada(vencedor = 'caio') {
  let mesa = criarMesa(['ana', 'bia', 'caio'])
  mesa = apostarComNota(mesa, 'ana', 20)
  mesa = apostarComNota(mesa, 'bia', 10)
  return fecharRodada(apostarComNota(mesa, 'caio', 2), vencedor)
}
const apostas = (mesa) => mesa.apostas.map((a) => [a.jogadorId, a.notaId]).sort()

describe('aposta automática', () => {
  it('usa o crédito e só pede nota a quem não tem', () => {
    const mesa = primeiraFechada()
    // caio tem R$ 2 na nota da ana e R$ 2 na da bia
    expect(apostas(montarRodada(mesa))).toEqual([['ana', 1], ['bia', 2], ['caio', 1]])
    expect(semNota(mesa)).toEqual([])
    expect(semNota(criarMesa(['ana', 'bia']))).toEqual(['ana', 'bia'])
  })

  it('prefere a própria nota, depois a mais antiga', () => {
    const mesa = {
      ...criarMesa(['ana', 'bia']),
      notas: [
        { id: 1, valor: 10, donoId: 'bia', creditos: { ana: 2, bia: 8 } },
        { id: 2, valor: 10, donoId: 'ana', creditos: { ana: 10 } },
      ],
    }
    expect(notaPadrao(mesa, 'ana').id).toBe(2)
    mesa.notas[1].creditos = {}
    expect(notaPadrao(mesa, 'ana').id).toBe(1)
  })

  it('não aposta por quem está fora', () => {
    const mesa = { ...primeiraFechada(), fora: ['bia'] }
    expect(montarRodada(mesa).apostas.map((a) => a.jogadorId)).toEqual(['ana', 'caio'])
    expect(semNota(mesa)).toEqual([])
  })

  it('quem pôs uma nota de 20 não escolhe nada enquanto tiver R$ 2', () => {
    let mesa = primeiraFechada()
    for (let i = 0; i < 8; i++) {
      expect(semNota(mesa)).not.toContain('ana')
      mesa = fecharRodada(montarRodada(mesa), 'bia')
      mesa = { ...mesa, fora: [] }
      for (const id of semNota(mesa)) mesa = apostarComNota(mesa, id, 2)
    }
  })
})

describe('desfazerUltima', () => {
  it('volta a mesa ao estado anterior quando tudo era automático', () => {
    const antes = primeiraFechada()
    const depois = desfazerUltima(fecharRodada(montarRodada(antes), 'ana'))
    expect(depois).toEqual({ ...antes, fora: [] })
  })

  it('mantém nota nova, troca manual e quem ficou fora', () => {
    let mesa = { ...primeiraFechada(), fora: ['ana'] }
    mesa = apostarComCredito(mesa, 'caio', 2) // troca: o padrão seria a nota 1
    mesa = apostarComNota(mesa, 'bia', 5)
    const volta = desfazerUltima(fecharRodada(mesa, 'bia'))
    // A ordem das apostas não interfere no cálculo.
    expect({ ...volta, apostas: apostas(volta) }).toEqual({ ...mesa, apostas: apostas(mesa) })
  })

  it('limpar a rodada depois de desfazer volta ao começo', () => {
    const volta = desfazerUltima(primeiraFechada())
    expect(anularApostas(volta).notas).toEqual([])
  })
})

describe('dividas', () => {
  it('mostra o crédito em nota de outra pessoa e acompanha o desfazer', () => {
    const mesa = primeiraFechada()
    expect(dividas(mesa)).toEqual([
      { de: 'ana', para: 'caio', valor: 2, nota: 20, quantidade: 1 },
      { de: 'bia', para: 'caio', valor: 2, nota: 10, quantidade: 1 },
    ])
    const outra = fecharRodada(montarRodada(mesa), 'ana')
    expect(dividas(desfazerUltima(outra))).toEqual(dividas(mesa))
  })
})
