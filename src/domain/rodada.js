// Fechamento da rodada (issue #3).
import { ErroAposta, valorDoPote } from './mesa.js'

// O vencedor leva o pote. A nota que passa a ser toda dele sai da mesa (ele a
// pega); nas demais, a parte dele fica anotada como crédito na própria nota.
export function fecharRodada(mesa, vencedorId) {
  if (mesa.apostas.length < 2) {
    throw new ErroAposta('POUCAS_APOSTAS', 'A rodada precisa de pelo menos 2 apostas.')
  }
  if (!mesa.apostas.some((a) => a.jogadorId === vencedorId)) {
    throw new ErroAposta('VENCEDOR_INVALIDO', 'O vencedor precisa ter apostado na rodada.')
  }

  const pote = valorDoPote(mesa)
  const saldos = { ...mesa.saldos }
  for (const { jogadorId, valor } of mesa.apostas) saldos[jogadorId] -= valor
  saldos[vencedorId] += pote

  const notas = []
  const levadas = []
  for (const nota of mesa.notas) {
    const ganho = valorDoPote({ apostas: mesa.apostas.filter((a) => a.notaId === nota.id) })
    const creditos = { ...nota.creditos }
    if (ganho > 0) creditos[vencedorId] = (creditos[vencedorId] ?? 0) + ganho
    if (creditos[vencedorId] === nota.valor) levadas.push({ notaId: nota.id, valor: nota.valor })
    else notas.push({ ...nota, creditos })
  }

  const rodada = {
    numero: mesa.rodadas.length + 1,
    vencedorId,
    participantes: mesa.apostas.map((a) => a.jogadorId),
    pote,
    levadas,
    // Estado para desfazer a rodada.
    antes: {
      notas: mesa.notas,
      apostas: mesa.apostas,
      saldos: mesa.saldos,
      proximaNotaId: mesa.proximaNotaId,
    },
  }

  return { ...mesa, notas, apostas: [], saldos, rodadas: [...mesa.rodadas, rodada] }
}
