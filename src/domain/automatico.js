// Aposta automática e dívidas (issue #8). Não muda as regras de cálculo: só
// escolhe a nota e lê os créditos.
//
// As apostas automáticas não ficam gravadas na mesa: são montadas na hora de
// fechar a rodada. A mesa guarda o que foi escolhido à mão em `apostas` e quem
// foi tirado da rodada em `fora`.
import { anularApostas, desfazerRodada } from './desfazer.js'
import { apostarComCredito, notasParaApostar } from './mesa.js'

// A própria nota primeiro, depois a mais antiga. `null`: precisa de nota nova.
export function notaPadrao(mesa, jogadorId) {
  const notas = notasParaApostar(mesa, jogadorId)
  return notas.find((n) => n.donoId === jogadorId) ?? notas[0] ?? null
}

const apostou = (mesa, jogadorId) => mesa.apostas.some((a) => a.jogadorId === jogadorId)
const estaFora = (mesa, jogadorId) => (mesa.fora ?? []).includes(jogadorId)

// A rodada como vai ser fechada: o escolhido à mão mais as apostas automáticas.
export function montarRodada(mesa) {
  return mesa.jogadores.reduce((atual, id) => {
    if (apostou(atual, id) || estaFora(atual, id)) return atual
    const nota = notaPadrao(atual, id)
    return nota ? apostarComCredito(atual, id, nota.id) : atual
  }, mesa)
}

export function semNota(mesa) {
  const rodada = montarRodada(mesa)
  return mesa.jogadores.filter((id) => !apostou(rodada, id) && !estaFora(mesa, id))
}

// Desfaz a última rodada e volta a deixar automático o que era automático.
export function desfazerUltima(mesa) {
  const volta = desfazerRodada(mesa)
  const creditos = volta.apostas.filter((a) => !a.nova)
  const limpa = creditos.reduce((m, a) => anularApostas(m, a.jogadorId), {
    ...volta,
    fora: volta.jogadores.filter((id) => !apostou(volta, id)),
  })
  const padrao = montarRodada(limpa)

  // Trocas feitas à mão continuam gravadas.
  return creditos
    .filter((a) => padrao.apostas.find((p) => p.jogadorId === a.jogadorId)?.notaId !== a.notaId)
    .reduce((m, a) => apostarComCredito(m, a.jogadorId, a.notaId), limpa)
}

// Crédito que alguém tem em nota de outra pessoa.
export function dividas(mesa) {
  const lista = new Map()
  for (const nota of mesa.notas) {
    for (const credor of mesa.jogadores) {
      const valor = nota.creditos[credor] ?? 0
      if (valor === 0 || credor === nota.donoId) continue
      const chave = [nota.donoId, credor, nota.valor].join()
      const atual = lista.get(chave)
      if (atual) {
        atual.valor += valor
        atual.quantidade += 1
      } else {
        lista.set(chave, { de: nota.donoId, para: credor, valor, nota: nota.valor, quantidade: 1 })
      }
    }
  }
  return [...lista.values()]
}
