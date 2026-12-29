export const MIN_JOGADORES = 2;
export const MAX_JOGADORES = 8;

/** Retorna a mensagem de erro, ou null se o nome pode ser adicionado. */
export function validarNovoJogador(jogadores, nome) {
  const limpo = nome.trim();
  if (jogadores.length >= MAX_JOGADORES) return `A mesa aceita no máximo ${MAX_JOGADORES} jogadores.`;
  if (!limpo) return 'Digite o nome do jogador.';
  if (jogadores.some((j) => j.nome.toLowerCase() === limpo.toLowerCase())) {
    return 'Já existe um jogador com esse nome.';
  }
  return null;
}

export function podeIniciar(jogadores) {
  return jogadores.length >= MIN_JOGADORES && jogadores.length <= MAX_JOGADORES;
}
