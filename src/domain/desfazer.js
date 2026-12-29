// Correção de lançamentos (issue #4).
import { ErroAposta } from './mesa.js'

// Retira as apostas da rodada em andamento: o crédito volta para a nota e a
// nota que entrou nesta rodada sai da mesa.
export function anularApostas(mesa) {
  const novas = new Set(mesa.apostas.filter((a) => a.nova).map((a) => a.notaId))
  const notas = mesa.notas
    .filter((n) => !novas.has(n.id))
    .map((n) => {
      const creditos = { ...n.creditos }
      for (const a of mesa.apostas.filter((a) => a.notaId === n.id)) {
        creditos[a.jogadorId] = (creditos[a.jogadorId] ?? 0) + a.valor
      }
      return { ...n, creditos }
    })

  return { ...mesa, notas, apostas: [], proximaNotaId: mesa.proximaNotaId - novas.size }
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
