// Aposta automática (issue #8). Não muda as regras de cálculo: só escolhe a nota.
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
