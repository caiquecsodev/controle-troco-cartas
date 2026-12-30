import { useEffect, useState } from 'react';
import { carregar, salvar } from './armazenamento.js';
import { criarMesa } from './domain/mesa.js';
import { MAX_JOGADORES, MIN_JOGADORES, podeIniciar, validarNovoJogador } from './jogadores.js';
import Mesa from './Mesa.jsx';

export default function App() {
  const [inicial] = useState(carregar);
  const [jogadores, setJogadores] = useState(inicial.jogadores);
  const [mesa, setMesa] = useState(inicial.mesa);
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState(null);
  const cheia = jogadores.length >= MAX_JOGADORES;

  useEffect(() => salvar({ jogadores, mesa }), [jogadores, mesa]);

  function voltarAoCadastro() {
    const emUso = mesa.notas.length > 0 || mesa.rodadas.length > 0;
    if (emUso && !window.confirm('Apagar a mesa? Saldos, notas e rodadas serão perdidos.')) return;
    setMesa(null);
  }

  function adicionar(evento) {
    evento.preventDefault();
    const mensagem = validarNovoJogador(jogadores, nome);
    setErro(mensagem);
    if (mensagem) return;
    setJogadores([...jogadores, { id: Math.max(0, ...jogadores.map((j) => j.id)) + 1, nome: nome.trim() }]);
    setNome('');
  }

  function remover(id) {
    setJogadores(jogadores.filter((j) => j.id !== id));
    setErro(null);
  }

  if (mesa) {
    return (
      <Mesa jogadores={jogadores} mesaInicial={mesa} onMudar={setMesa} onVoltar={voltarAoCadastro} />
    );
  }

  return (
    <main>
      <h1>Controle de Troco</h1>
      <form onSubmit={adicionar}>
        <label htmlFor="nome">Nome do jogador</label>
        <div className="linha">
          <input
            id="nome"
            value={nome}
            maxLength={20}
            autoComplete="off"
            disabled={cheia}
            onChange={(e) => setNome(e.target.value)}
          />
          <button type="submit" disabled={cheia}>
            Adicionar
          </button>
        </div>
      </form>
      {erro && <p role="alert">{erro}</p>}
      <p>
        {jogadores.length} de {MAX_JOGADORES} jogadores
        {cheia && ' (mesa cheia)'}
      </p>
      <ul>
        {jogadores.map((j) => (
          <li key={j.id}>
            <span>{j.nome}</span>
            <button type="button" aria-label={`Remover ${j.nome}`} onClick={() => remover(j.id)}>
              Remover
            </button>
          </li>
        ))}
      </ul>
      {!podeIniciar(jogadores) && <p>Adicione pelo menos {MIN_JOGADORES} jogadores para iniciar.</p>}
      <button
        type="button"
        className="principal"
        disabled={!podeIniciar(jogadores)}
        onClick={() => setMesa(criarMesa(jogadores.map((j) => j.id)))}
      >
        Iniciar mesa
      </button>
    </main>
  );
}
