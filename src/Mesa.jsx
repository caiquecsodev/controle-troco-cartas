import { useEffect, useState } from 'react';
import Acerto from './Acerto.jsx';
import { desfazerUltima, dividas, montarRodada, semNota } from './domain/automatico.js';
import { VALORES_NOTA } from './domain/constantes.js';
import { anularApostas } from './domain/desfazer.js';
import {
  apostarComCredito,
  apostarComNota,
  creditoDe,
  criarMesa,
  notasParaApostar,
  valorDoPote,
} from './domain/mesa.js';
import { fecharRodada } from './domain/rodada.js';
import { rotuloDaNota } from './rotulos.js';

const situacao = (v) =>
  v > 0
    ? { classe: 'ganha', texto: `▲ +R$ ${v}`, legenda: 'ganhando' }
    : v < 0
      ? { classe: 'perde', texto: `▼ −R$ ${-v}`, legenda: 'perdendo' }
      : { classe: '', texto: 'R$ 0', legenda: 'empatado' };

export default function Mesa({ jogadores, mesaInicial, onMudar, onVoltar }) {
  const [mesa, setMesa] = useState(() => mesaInicial ?? criarMesa(jogadores.map((j) => j.id)));
  useEffect(() => onMudar?.(mesa), [mesa, onMudar]);
  const [encerrando, setEncerrando] = useState(false);
  const nomeDe = (id) => jogadores.find((j) => j.id === id).nome;

  if (encerrando) {
    return <Acerto mesa={mesa} nomeDe={nomeDe} onVoltar={() => setEncerrando(false)} />;
  }

  const rodada = montarRodada(mesa);
  const faltam = semNota(mesa);
  const fora = mesa.fora ?? [];
  const lista = dividas(mesa);
  const escolhidos = mesa.apostas.length > 0;
  const rotulo = (nota, notas = rodada.notas) => rotuloDaNota(nota, notas, nomeDe);

  // Tira a escolha atual do jogador e o devolve à rodada.
  function semEscolha(id) {
    const base = mesa.apostas.some((a) => a.jogadorId === id) ? anularApostas(mesa, id) : mesa;
    return { ...base, fora: fora.filter((f) => f !== id) };
  }
  const tirar = (id) => setMesa({ ...semEscolha(id), fora: [...semEscolha(id).fora, id] });

  const botoesDeNota = (id) => (
    <div className="notas">
      {VALORES_NOTA.map((valor) => (
        <button
          key={valor}
          type="button"
          aria-label={`Nota de ${valor}`}
          onClick={() => setMesa(apostarComNota(semEscolha(id), id, valor))}
        >
          {valor}
        </button>
      ))}
    </div>
  );

  function descricao(id) {
    if (fora.includes(id)) return 'fora desta rodada';
    const aposta = rodada.apostas.find((a) => a.jogadorId === id);
    if (!aposta) return 'sem nota';
    const nota = rodada.notas.find((n) => n.id === aposta.notaId);
    return `${aposta.nova ? 'põe' : 'usa'} a ${rotulo(nota)}`;
  }

  return (
    <main>
      <ul className="saldos" aria-label="Saldos">
        {jogadores.map(({ id, nome }) => {
          const { classe, texto, legenda } = situacao(mesa.saldos[id]);
          return (
            <li key={id} className={classe} aria-label={`Saldo de ${nome}`}>
              <span>{nome}</span>
              <strong>{texto}</strong>
              <small>{legenda}</small>
            </li>
          );
        })}
      </ul>

      <section aria-label="Rodada">
        <h2>
          Rodada {mesa.rodadas.length + 1} · pote R$ {valorDoPote(rodada)}
        </h2>

        {faltam.length > 0 && (
          <ul>
            {faltam.map((id) => (
              <li key={id} className="aposta" aria-label={`Nota para ${nomeDe(id)}`}>
                <div className="linha-jogador">
                  <span>
                    <strong>{nomeDe(id)}</strong>: qual nota?
                  </span>
                  <button type="button" onClick={() => tirar(id)}>
                    Fora
                  </button>
                </div>
                {botoesDeNota(id)}
              </li>
            ))}
          </ul>
        )}

        {faltam.length === 0 && rodada.apostas.length >= 2 && (
          <>
            <p>Quem venceu?</p>
            <div className="vencedores">
              {jogadores
                .filter((j) => rodada.apostas.some((a) => a.jogadorId === j.id))
                .map((j) => (
                  <button
                    key={j.id}
                    type="button"
                    className="principal"
                    aria-label={`${j.nome} venceu`}
                    onClick={() => setMesa({ ...fecharRodada(rodada, j.id), fora: [] })}
                  >
                    {j.nome}
                  </button>
                ))}
            </div>
          </>
        )}
        {faltam.length === 0 && rodada.apostas.length < 2 && (
          <p>A rodada precisa de pelo menos 2 jogadores.</p>
        )}

        <details>
          <summary>Trocar nota ou tirar alguém</summary>
          <ul>
            {jogadores.map(({ id, nome }) => (
              <li key={id} className="aposta" aria-label={`Aposta de ${nome}`}>
                <span>
                  <strong>{nome}</strong>: {descricao(id)}
                </span>
                {!faltam.includes(id) && (
                  <details>
                    <summary>Trocar {nome}</summary>
                    {botoesDeNota(id)}
                    <div className="opcoes">
                      {notasParaApostar(semEscolha(id), id).map((nota) => (
                        <button
                          key={nota.id}
                          type="button"
                          onClick={() => setMesa(apostarComCredito(semEscolha(id), id, nota.id))}
                        >
                          Usar {rotulo(nota, mesa.notas)} (R$ {creditoDe(nota, id)})
                        </button>
                      ))}
                      {!fora.includes(id) && (
                        <button type="button" onClick={() => tirar(id)}>
                          Tirar da rodada
                        </button>
                      )}
                    </div>
                  </details>
                )}
              </li>
            ))}
          </ul>
        </details>
        {(escolhidos || fora.length > 0) && (
          <button type="button" onClick={() => setMesa({ ...anularApostas(mesa), fora: [] })}>
            Limpar rodada
          </button>
        )}
      </section>

      <section aria-label="Dívidas">
        <h2>Quem deve a quem</h2>
        {lista.length === 0 && <p>Ninguém deve nada.</p>}
        <ul>
          {lista.map((d) => (
            <li key={`${d.de}-${d.para}-${d.nota}`}>
              <span>
                {nomeDe(d.de)} deve R$ {d.valor} a {nomeDe(d.para)} (
                {d.quantidade > 1 ? 'notas' : 'nota'} de {d.nota})
              </span>
            </li>
          ))}
        </ul>
      </section>

      <details>
        <summary>Notas na mesa</summary>
        {mesa.notas.length === 0 && <p>Nenhuma nota ainda.</p>}
        <ul>
          {mesa.notas.map((nota) => (
            <li key={nota.id} className="aposta" aria-label={rotulo(nota, mesa.notas)}>
              <strong>{rotulo(nota, mesa.notas)}</strong>
              {jogadores
                .filter((j) => creditoDe(nota, j.id) > 0)
                .map((j) => (
                  <span key={j.id}>
                    {j.nome}: R$ {creditoDe(nota, j.id)}
                  </span>
                ))}
              {mesa.apostas
                .filter((a) => a.notaId === nota.id)
                .map((a) => (
                  <span key={a.jogadorId}>
                    No pote: R$ {a.valor} ({nomeDe(a.jogadorId)})
                  </span>
                ))}
            </li>
          ))}
        </ul>
      </details>

      <details>
        <summary>Histórico</summary>
        {mesa.rodadas.length === 0 && <p>Nenhuma rodada fechada.</p>}
        <ul>
          {[...mesa.rodadas].reverse().map((r) => (
            <li key={r.numero} className="aposta" aria-label={`Rodada ${r.numero}`}>
              <strong>
                Rodada {r.numero}: {nomeDe(r.vencedorId)} venceu R$ {r.pote}
              </strong>
              <span>Apostaram: {r.participantes.map(nomeDe).join(', ')}</span>
              {r.levadas.length > 0 && (
                <span>
                  Pegou:{' '}
                  {r.levadas
                    .map((l) => rotulo(r.antes.notas.find((n) => n.id === l.notaId), r.antes.notas))
                    .join(', ')}
                </span>
              )}
            </li>
          ))}
        </ul>
      </details>

      {mesa.rodadas.length > 0 && (
        <>
          <button type="button" disabled={escolhidos} onClick={() => setMesa(desfazerUltima(mesa))}>
            Desfazer última rodada
          </button>
          <button type="button" disabled={escolhidos} onClick={() => setEncerrando(true)}>
            Encerrar mesa
          </button>
          {escolhidos && <p>Para desfazer ou encerrar, toque em “Limpar rodada”.</p>}
        </>
      )}

      <button type="button" className="perigo" onClick={onVoltar}>
        {mesa.notas.length || mesa.rodadas.length ? 'Voltar ao cadastro (apaga a mesa)' : 'Voltar ao cadastro'}
      </button>
    </main>
  );
}
