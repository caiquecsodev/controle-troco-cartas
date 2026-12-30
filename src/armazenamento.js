// Guarda a mesa no próprio aparelho (issue #6).
export const CHAVE = 'controle-troco:v1';

const vazio = () => ({ jogadores: [], mesa: null });

export function carregar() {
  try {
    const dados = JSON.parse(localStorage.getItem(CHAVE));
    const { jogadores, mesa } = dados;
    const mesaValida =
      mesa === null || (mesa.saldos && [mesa.notas, mesa.apostas, mesa.rodadas].every(Array.isArray));
    return Array.isArray(jogadores) && mesaValida ? { jogadores, mesa } : vazio();
  } catch {
    return vazio();
  }
}

export function salvar(dados) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(dados));
  } catch {
    // Sem espaço ou armazenamento bloqueado: a mesa segue só na memória.
  }
}
