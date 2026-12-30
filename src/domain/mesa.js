// Modelo de notas e créditos. Funções puras e dados simples (serializáveis em
// JSON); valores sempre em reais inteiros.
//
// mesa = {
//   jogadores: [jogadorId],
//   notas:   [{ id, valor, donoId, creditos: { [jogadorId]: valor } }],
//   apostas: [{ jogadorId, notaId, valor, nova? }], // rodada em andamento (o pote)
//   proximaNotaId: number,
//   saldos:  { [jogadorId]: valor },           // só rodadas fechadas; inclui quem saiu
//   saidas?: [{ jogadorId, depoisDaRodada, leva, transferencias, pegam, antes }],
//   rodadas: [{ numero, vencedorId, participantes, pote, levadas, antes }],
// }
//
// Invariante: créditos da nota + apostas em andamento dela = valor da nota.
import { VALOR_APOSTA, VALORES_NOTA } from './constantes.js'

export class ErroAposta extends Error {
  constructor(codigo, mensagem) {
    super(mensagem)
    this.name = 'ErroAposta'
    this.codigo = codigo
  }
}

export function criarMesa(jogadores) {
  return {
    jogadores: [...jogadores],
    notas: [],
    apostas: [],
    proximaNotaId: 1,
    saldos: Object.fromEntries(jogadores.map((id) => [id, 0])),
    rodadas: [],
  }
}

// A nota só entra na mesa no momento em que é apostada.
export function apostarComNota(mesa, jogadorId, valor) {
  validarJogador(mesa, jogadorId)
  if (!VALORES_NOTA.includes(valor)) {
    throw new ErroAposta('NOTA_INVALIDA', `Não existe nota de R$ ${valor}.`)
  }

  const sobra = valor - VALOR_APOSTA
  const nota = {
    id: mesa.proximaNotaId,
    valor,
    donoId: jogadorId,
    creditos: sobra > 0 ? { [jogadorId]: sobra } : {},
  }

  return {
    ...mesa,
    notas: [...mesa.notas, nota],
    apostas: [...mesa.apostas, { jogadorId, notaId: nota.id, valor: VALOR_APOSTA, nova: true }],
    proximaNotaId: nota.id + 1,
  }
}

export function apostarComCredito(mesa, jogadorId, notaId) {
  validarJogador(mesa, jogadorId)
  const nota = buscarNota(mesa, notaId)
  const credito = creditoDe(nota, jogadorId)
  if (!creditoCobreAposta(credito)) {
    throw new ErroAposta(
      'CREDITO_INSUFICIENTE',
      `Crédito de R$ ${credito} nesta nota não cobre a aposta de R$ ${VALOR_APOSTA}.`,
    )
  }

  const creditos = { ...nota.creditos, [jogadorId]: credito - VALOR_APOSTA }
  if (creditos[jogadorId] === 0) delete creditos[jogadorId]

  return {
    ...mesa,
    notas: mesa.notas.map((n) => (n.id === notaId ? { ...n, creditos } : n)),
    apostas: [...mesa.apostas, { jogadorId, notaId, valor: VALOR_APOSTA }],
  }
}

// A aposta sai de uma única nota: sobra menor que R$ 2 não se junta à de outra.
// Ela continua como crédito e a pessoa aposta com outro dinheiro.
function creditoCobreAposta(credito) {
  return credito >= VALOR_APOSTA
}

export function creditoDe(nota, jogadorId) {
  return Object.hasOwn(nota.creditos, jogadorId) ? nota.creditos[jogadorId] : 0
}

export function valorDoPote(mesa) {
  return somar(mesa.apostas.map((a) => a.valor))
}

// Notas em que o jogador tem crédito suficiente para apostar.
export function notasParaApostar(mesa, jogadorId) {
  return mesa.notas.filter((n) => creditoCobreAposta(creditoDe(n, jogadorId)))
}

export function buscarNota(mesa, notaId) {
  const nota = mesa.notas.find((n) => n.id === notaId)
  if (!nota) throw new ErroAposta('NOTA_NAO_ENCONTRADA', `Nota ${notaId} não está na mesa.`)
  return nota
}

function validarJogador(mesa, jogadorId) {
  if (!mesa.jogadores.includes(jogadorId)) {
    throw new ErroAposta('JOGADOR_DESCONHECIDO', `Jogador ${jogadorId} não está na mesa.`)
  }
  if (mesa.apostas.some((a) => a.jogadorId === jogadorId)) {
    throw new ErroAposta('JA_APOSTOU', `Jogador ${jogadorId} já apostou nesta rodada.`)
  }
}

function somar(valores) {
  return valores.reduce((total, v) => total + v, 0)
}
