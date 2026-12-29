import { useRef, useState } from 'react';
import { MAX_JOGADORES, MIN_JOGADORES, podeIniciar, validarNovoJogador } from './jogadores.js';

export default function App() {
  const [jogadores, setJogadores] = useState([]);
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState(null);
  const [iniciada, setIniciada] = useState(false);
  const proximoId = useRef(1);
  const cheia = jogadores.length >= MAX_JOGADORES;

  function adicionar(evento) {
    evento.preventDefault();
    const mensagem = validarNovoJogador(jogadores, nome);
    setErro(mensagem);
    if (mensagem) return;
    setJogadores([...jogadores, { id: proximoId.current++, nome: nome.trim() }]);
    setNome('');
  }

  function remover(id) {
    setJogadores(jogadores.filter((j) => j.id !== id));
    setErro(null);
  }

  if (iniciada) {
    return (
      <main>
        <h1>Mesa iniciada</h1>
        <ul>
          {jogadores.map((j) => (
            <li key={j.id}>
              <span>{j.nome}</span>
            </li>
          ))}
        </ul>
        <button type="button" className="principal" onClick={() => setIniciada(false)}>
          Voltar ao cadastro
        </button>
      </main>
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
        onClick={() => setIniciada(true)}
      >
        Iniciar mesa
      </button>
    </main>
  );
}
