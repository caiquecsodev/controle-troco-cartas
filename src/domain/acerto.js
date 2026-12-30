// Acerto final (issue #5): quem pega cada nota e quem paga quanto a quem.
//
// Cada nota vai para uma das pessoas com crédito nela. Quem fica com saldo a
// receber (crédito maior que as notas que pegou) é pago por quem pegou a mais.
import { ErroAposta } from './mesa.js'

// Máximo de combinações de "quem pega cada nota" mantidas na busca. Abaixo
// disso a busca é completa; acima, ficam as mais equilibradas.
const LIMITE = 2000

export function calcularAcerto(mesa) {
  if (mesa.apostas.length > 0) {
    throw new ErroAposta('RODADA_EM_ANDAMENTO', 'Feche ou anule a rodada antes do acerto.')
  }

  const ids = mesa.jogadores
  const inicial = ids.map((id) => mesa.notas.reduce((s, n) => s + (n.creditos[id] ?? 0), 0))

  let estados = [{ saldo: inicial, escolha: null }]
  for (const nota of mesa.notas) {
    const donos = ids.flatMap((id, i) => (nota.creditos[id] > 0 ? [i] : []))
    const proximos = new Map()
    for (const estado of estados) {
      for (const i of donos) {
        const saldo = [...estado.saldo]
        saldo[i] -= nota.valor
        const chave = saldo.join()
        if (!proximos.has(chave)) {
          proximos.set(chave, { saldo, escolha: { nota, i, anterior: estado.escolha } })
        }
      }
    }
    estados = [...proximos.values()]
    if (estados.length > LIMITE) {
      estados.sort((a, b) => movimentado(a.saldo) - movimentado(b.saldo))
      estados.length = LIMITE
    }
  }

  // Menos transferências e, no empate, menos dinheiro trocando de mão.
  let melhor
  for (const estado of estados) {
    const grupos = gruposZerados(estado.saldo)
    const quantidade = grupos.reduce((s, g) => s + g.length - 1, 0)
    const total = movimentado(estado.saldo)
    if (!melhor || quantidade < melhor.quantidade || (quantidade === melhor.quantidade && total < melhor.total)) {
      melhor = { estado, grupos, quantidade, total }
    }
  }

  const notas = []
  for (let e = melhor.estado.escolha; e; e = e.anterior) {
    notas.unshift({ notaId: e.nota.id, valor: e.nota.valor, jogadorId: ids[e.i] })
  }

  const transferencias = melhor.grupos.flatMap((grupo) => pagar(grupo, melhor.estado.saldo, ids))
  return { notas, transferencias }
}

const movimentado = (saldo) => saldo.reduce((s, v) => s + Math.abs(v), 0)

// Divide quem tem saldo no maior número de grupos que somam zero: cada grupo de
// k pessoas se acerta com k-1 transferências.
function gruposZerados(saldo) {
  const pessoas = saldo.flatMap((v, i) => (v !== 0 ? [i] : []))
  const total = 1 << pessoas.length
  const soma = new Array(total).fill(0)
  const maximo = new Array(total).fill(0)
  const retirado = new Array(total).fill(0)

  for (let m = 1; m < total; m++) {
    const primeiro = 31 - Math.clz32(m & -m)
    soma[m] = soma[m & (m - 1)] + saldo[pessoas[primeiro]]
    let melhor = -1
    for (let k = 0; k < pessoas.length; k++) {
      const semK = m ^ (1 << k)
      if (m & (1 << k) && maximo[semK] > melhor) {
        melhor = maximo[semK]
        retirado[m] = k
      }
    }
    maximo[m] = melhor + (soma[m] === 0 ? 1 : 0)
  }

  const grupos = []
  let grupo = []
  for (let m = total - 1; m; ) {
    const k = retirado[m]
    grupo.push(pessoas[k])
    m ^= 1 << k
    if (soma[m] === 0) {
      grupos.push(grupo)
      grupo = []
    }
  }
  return grupos
}

function pagar(grupo, saldo, ids) {
  const resta = grupo.map((i) => ({ id: ids[i], valor: saldo[i] }))
  const devedores = resta.filter((p) => p.valor < 0)
  const credores = resta.filter((p) => p.valor > 0)
  const transferencias = []
  let d = 0
  let c = 0
  while (d < devedores.length && c < credores.length) {
    const valor = Math.min(-devedores[d].valor, credores[c].valor)
    transferencias.push({ de: devedores[d].id, para: credores[c].id, valor })
    devedores[d].valor += valor
    credores[c].valor -= valor
    if (devedores[d].valor === 0) d++
    if (credores[c].valor === 0) c++
  }
  return transferencias
}
