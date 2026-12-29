// PONTO EM ABERTO (issue #2): sobra menor que R$ 2.
// Ainda não foi decidido se ela pode ser somada ao crédito de outra nota para
// completar a aposta. Até a decisão, a aposta com crédito sai de uma única nota.
// A regra, quando definida, entra aqui (e em `apostarComCredito`).
import { VALOR_APOSTA } from './constantes.js'

export function creditoCobreAposta(credito) {
  return credito >= VALOR_APOSTA
}
