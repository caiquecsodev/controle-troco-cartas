// Correção de lançamentos (issue #4).
import { ErroAposta } from './mesa.js'

// Retira as apostas da rodada em andamento (todas, ou só a de um jogador): o
// crédito volta para a nota e a nota que entrou nesta rodada sai da mesa.
export function anularApostas(mesa, jogadorId) {
  const sai = (a) => jogadorId === undefined || a.jogadorId === jogadorId
  const anuladas = mesa.apostas.filter(sai)
  const novas = new Set(anuladas.filter((a) => a.nova).map((a) => a.notaId))
  const notas = mesa.notas
    .filter((n) => !novas.has(n.id))
    .map((n) => {
      const creditos = { ...n.creditos }
      for (const a of anuladas.filter((a) => a.notaId === n.id)) {
        creditos[a.jogadorId] = (creditos[a.jogadorId] ?? 0) + a.valor
      }
      return { ...n, creditos }
    })

  return {
    ...mesa,
    notas,
    apostas: mesa.apostas.filter((a) => !sai(a)),
    // Tirando uma só, o número da nota não é reaproveitado.
    proximaNotaId: mesa.proximaNotaId - (jogadorId === undefined ? novas.size : 0),
  }
}

// Volta ao momento anterior à escolha do vencedor, com as apostas ainda na mesa.
export function desfazerRodada(mesa) {
  if (mesa.apostas.length > 0) {
    throw new ErroAposta('RODADA_EM_ANDAMENTO', 'Anule as apostas em andamento antes de desfazer.')
  }
  if (mesa.rodadas.length === 0) {
    throw new ErroAposta('SEM_RODADAS', 'Não há rodada para desfazer.')
  }
  const { antes } = mesa.rodadas.at(-1)
  return { ...mesa, ...antes, rodadas: mesa.rodadas.slice(0, -1) }
}
