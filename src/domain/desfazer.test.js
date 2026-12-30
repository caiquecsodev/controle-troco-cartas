import { describe, expect, it } from 'vitest'
import { anularApostas, desfazerRodada } from './desfazer.js'
import { apostarComCredito, apostarComNota, criarMesa } from './mesa.js'
import { fecharRodada } from './rodada.js'

const primeira = () => {
  let mesa = criarMesa(['ana', 'bia', 'caio'])
  mesa = apostarComNota(mesa, 'ana', 20)
  mesa = apostarComNota(mesa, 'bia', 10)
  return apostarComNota(mesa, 'caio', 2)
}

describe('desfazerRodada', () => {
  it('restaura saldos e créditos exatamente como antes de fechar', () => {
    let segunda = fecharRodada(primeira(), 'caio')
    segunda = apostarComCredito(segunda, 'ana', 1)
    segunda = apostarComNota(segunda, 'bia', 5)
    expect(desfazerRodada(fecharRodada(segunda, 'bia'))).toEqual(segunda)
  })

  it('desfaz várias rodadas até a mesa vazia', () => {
    const mesa = desfazerRodada(fecharRodada(primeira(), 'ana'))
    expect(anularApostas(mesa)).toEqual(criarMesa(['ana', 'bia', 'caio']))
  })

  it('recusa sem rodadas ou com apostas em andamento', () => {
    const erro = (codigo) => expect.objectContaining({ codigo })
    expect(() => desfazerRodada(criarMesa(['ana', 'bia']))).toThrow(erro('SEM_RODADAS'))
    expect(() => desfazerRodada(primeira())).toThrow(erro('RODADA_EM_ANDAMENTO'))
  })
})

describe('anularApostas', () => {
  it('devolve o crédito apostado e mantém as notas antigas', () => {
    const fechada = fecharRodada(primeira(), 'caio')
    const mesa = apostarComNota(apostarComCredito(fechada, 'ana', 1), 'caio', 50)
    expect(anularApostas(mesa)).toEqual(fechada)
  })
})
