// Saída de um jogador no meio do jogo (issue #11).
//
// Quem sai recebe exatamente o seu crédito (C): leva notas em que tem crédito
// (somando T) e a diferença C − T é paga em dinheiro. Para quem fica, o saldo
// não muda: quem perde crédito numa nota levada é realocado no espaço que a
// pessoa liberou nas outras notas (ou recebe em dinheiro dela), e quem paga a
// ela ganha crédito no mesmo valor.
import { creditoDe, ErroAposta } from './mesa.js'

export function planejarSaida(mesa, jogadorId) {
  if (mesa.apostas.length > 0) {
    throw new ErroAposta('RODADA_EM_ANDAMENTO', 'Feche ou anule a rodada antes da saída.')
  }
  if (!mesa.jogadores.includes(jogadorId)) {
    throw new ErroAposta('JOGADOR_DESCONHECIDO', `Jogador ${jogadorId} não está na mesa.`)
  }
  if (mesa.jogadores.length <= 2) {
    throw new ErroAposta('ULTIMOS_JOGADORES', 'Com 2 jogadores, a saída é o acerto final.')
  }

  const ficam = mesa.jogadores.filter((id) => id !== jogadorId)
  const credito = mesa.notas.reduce((s, n) => s + creditoDe(n, jogadorId), 0)
  const leva = escolherNotas(mesa.notas, jogadorId, credito)
  const levadas = new Set(leva.map((n) => n.id))
  // Positiva: falta receber em dinheiro. Negativa: levou a mais e devolve.
  const diferenca = credito - leva.reduce((s, n) => s + n.valor, 0)

  // Quanto de crédito cada um perde nas notas que vão embora.
  const aRealocar = new Map()
  for (const id of ficam) {
    const perdido = leva.reduce((s, n) => s + creditoDe(n, id), 0)
    if (perdido > 0) aRealocar.set(id, perdido)
  }

  const transferencias = []
  if (diferenca > 0) {
    // Um pagamento só, de quem tem o menor saldo; vira crédito dessa pessoa.
    const pagador = ficam.reduce((a, b) => (mesa.saldos[b] < mesa.saldos[a] ? b : a))
    transferencias.push({ de: pagador, para: jogadorId, valor: diferenca })
    aRealocar.set(pagador, (aRealocar.get(pagador) ?? 0) + diferenca)
  } else {
    // Menos pagamentos: o dinheiro vai primeiro para quem perdeu mais crédito.
    let devolver = -diferenca
    for (const [id, perdido] of [...aRealocar].sort((a, b) => b[1] - a[1])) {
      if (devolver === 0) break
      const valor = Math.min(devolver, perdido)
      transferencias.push({ de: jogadorId, para: id, valor })
      aRealocar.set(id, perdido - valor)
      devolver -= valor
    }
  }

  const ficaram = mesa.notas.filter((n) => !levadas.has(n.id))
  const notas = realocar(ficaram, jogadorId, aRealocar)

  // Como no fechamento da rodada: nota que ficou toda de uma pessoa é dela.
  const pegam = []
  const naMesa = notas.filter((nota) => {
    const dono = ficam.find((id) => creditoDe(nota, id) === nota.valor)
    if (dono !== undefined) pegam.push({ notaId: nota.id, valor: nota.valor, jogadorId: dono })
    return dono === undefined
  })

  const mudancas = naMesa.flatMap((nota) => {
    const antes = mesa.notas.find((n) => n.id === nota.id)
    return ficam
      .filter((id) => creditoDe(nota, id) !== creditoDe(antes, id))
      .map((id) => ({ jogadorId: id, notaId: nota.id, valor: creditoDe(nota, id) }))
  })

  return {
    leva: leva.map((n) => ({ notaId: n.id, valor: n.valor })),
    transferencias,
    pegam,
    mudancas,
    notas: naMesa,
  }
}

export function sairDaMesa(mesa, jogadorId) {
  const { leva, transferencias, pegam, notas } = planejarSaida(mesa, jogadorId)
  const saida = {
    jogadorId,
    // Posição na linha do tempo, para desfazer na ordem certa.
    depoisDaRodada: mesa.rodadas.length,
    leva,
    transferencias,
    pegam,
    antes: { jogadores: mesa.jogadores, notas: mesa.notas, fora: mesa.fora ?? [] },
  }

  return {
    ...mesa,
    jogadores: mesa.jogadores.filter((id) => id !== jogadorId),
    notas,
    fora: (mesa.fora ?? []).filter((id) => id !== jogadorId),
    saidas: [...(mesa.saidas ?? []), saida],
  }
}

// Entre as notas com crédito de quem sai, o conjunto cuja soma chega mais perto
// do crédito (menos dinheiro trocando de mão). No empate, não passa do crédito.
// As notas da própria pessoa têm preferência.
function escolherNotas(notas, jogadorId, credito) {
  const candidatas = notas
    .filter((n) => creditoDe(n, jogadorId) > 0)
    .sort(
      (a, b) =>
        (b.donoId === jogadorId) - (a.donoId === jogadorId) ||
        creditoDe(b, jogadorId) - creditoDe(a, jogadorId),
    )

  const somas = new Map([[0, []]])
  for (const nota of candidatas) {
    for (const [soma, escolhidas] of [...somas]) {
      // Passar de 2 × crédito nunca é melhor que não levar nada.
      const nova = soma + nota.valor
      if (nova <= 2 * credito && !somas.has(nova)) somas.set(nova, [...escolhidas, nota])
    }
  }

  const [melhor] = [...somas.keys()].sort(
    (a, b) => Math.abs(credito - a) - Math.abs(credito - b) || a - b,
  )
  const ids = new Set(somas.get(melhor).map((n) => n.id))
  return notas.filter((n) => ids.has(n.id))
}

// Distribui o crédito a realocar no espaço que quem saiu deixou nas notas.
// Evita picar o valor: primeiro um espaço do tamanho exato, depois uma nota em
// que a pessoa já está, depois o maior espaço.
function realocar(notas, saiu, aRealocar) {
  const copia = notas.map((n) => ({ ...n, creditos: { ...n.creditos } }))
  const espacos = copia
    .filter((n) => creditoDe(n, saiu) > 0)
    .map((nota) => {
      const livre = nota.creditos[saiu]
      delete nota.creditos[saiu]
      return { nota, livre }
    })

  for (const [id, total] of [...aRealocar].sort((a, b) => b[1] - a[1])) {
    let falta = total
    while (falta > 0) {
      const abertos = espacos.filter((e) => e.livre > 0).sort((a, b) => b.livre - a.livre)
      const espaco =
        abertos.find((e) => e.livre === falta) ??
        abertos.find((e) => creditoDe(e.nota, id) > 0) ??
        abertos[0]
      const valor = Math.min(falta, espaco.livre)
      espaco.nota.creditos[id] = creditoDe(espaco.nota, id) + valor
      espaco.livre -= valor
      falta -= valor
    }
  }
  return copia
}
