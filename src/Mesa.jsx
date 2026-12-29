import { useEffect, useState } from 'react';
import Acerto from './Acerto.jsx';
import { VALOR_APOSTA, VALORES_NOTA } from './domain/constantes.js';
import { anularApostas, desfazerRodada } from './domain/desfazer.js';
import {
  apostarComCredito,
  apostarComNota,
  creditoDe,
  criarMesa,
  notasParaApostar,
  valorDoPote,
} from './domain/mesa.js';
import { fecharRodada } from './domain/rodada.js';

const formatarSaldo = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}R$ ${Math.abs(v)}`;

export default function Mesa({ jogadores, mesaInicial, onMudar, onVoltar }) {
  const [mesa, setMesa] = useState(() => mesaInicial ?? criarMesa(jogadores.map((j) => j.id)));
  useEffect(() => onMudar?.(mesa), [mesa, onMudar]);
  const [encerrando, setEncerrando] = useState(false);
  const nomeDe = (id) => jogadores.find((j) => j.id === id).nome;

  if (encerrando) {
    return <Acerto mesa={mesa} nomeDe={nomeDe} onVoltar={() => setEncerrando(false)} />;
  }

  return (
    <main>
      <h1>Mesa</h1>
      <p>Pote: R$ {valorDoPote(mesa)}</p>

      <h2>Apostas de R$ {VALOR_APOSTA}</h2>
      <p>Toque na nota que cada um usou.</p>
      <ul>
        {jogadores.map(({ id, nome }) => {
          const aposta = mesa.apostas.find((a) => a.jogadorId === id);
          return (
            <li key={id} className="aposta" aria-label={`Aposta de ${nome}`}>
              <strong>{nome}</strong>
              {aposta ? (
                <span>
                  {aposta.nova ? 'apostou com nota' : 'apostou com crédito'} #{aposta.notaId}
                </span>
              ) : (
                <div className="opcoes">
                  <div className="notas">
                    {VALORES_NOTA.map((valor) => (
                      <button
                        key={valor}
                        type="button"
                        aria-label={`Nota de ${valor}`}
                        onClick={() => setMesa(apostarComNota(mesa, id, valor))}
                      >
                        {valor}
                      </button>
                    ))}
                  </div>
                  {notasParaApostar(mesa, id).map((nota) => (
                    <button
                      key={`credito-${nota.id}`}
                      type="button"
                      onClick={() => setMesa(apostarComCredito(mesa, id, nota.id))}
                    >
                      Crédito na nota #{nota.id} (R$ {creditoDe(nota, id)})
                    </button>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {mesa.apostas.length > 0 && (
        <button type="button" onClick={() => setMesa(anularApostas(mesa))}>
          Anular apostas da rodada
        </button>
      )}

      {mesa.apostas.length >= 2 && (
        <section aria-label="Vencedor">
          <h2>Quem venceu?</h2>
          <div className="opcoes">
            {mesa.apostas.map(({ jogadorId }) => (
              <button
                key={jogadorId}
                type="button"
                onClick={() => setMesa(fecharRodada(mesa, jogadorId))}
              >
                {nomeDe(jogadorId)} venceu
              </button>
            ))}
          </div>
        </section>
      )}

      <h2>Saldos</h2>
      <ul>
        {jogadores.map(({ id, nome }) => (
          <li key={id} aria-label={`Saldo de ${nome}`}>
            <span>{nome}</span>
            <strong>{formatarSaldo(mesa.saldos[id])}</strong>
          </li>
        ))}
      </ul>

      <h2>Notas na mesa</h2>
      {mesa.notas.length === 0 && <p>Nenhuma nota ainda.</p>}
      <ul>
        {mesa.notas.map((nota) => {
          const noPote = mesa.apostas.filter((a) => a.notaId === nota.id);
          return (
            <li key={nota.id} className="aposta" aria-label={`Nota #${nota.id}`}>
              <strong>
                #{nota.id}: R$ {nota.valor} (de {nomeDe(nota.donoId)})
              </strong>
              {Object.keys(nota.creditos).length === 0 && <span>Sem crédito sobrando</span>}
              {jogadores
                .filter((j) => creditoDe(nota, j.id) > 0)
                .map((j) => (
                  <span key={j.id}>
                    {j.nome}: R$ {creditoDe(nota, j.id)} de crédito
                  </span>
                ))}
              {noPote.map((a) => (
                <span key={a.jogadorId}>
                  No pote: R$ {a.valor} ({nomeDe(a.jogadorId)})
                </span>
              ))}
            </li>
          );
        })}
      </ul>

      <h2>Rodadas</h2>
      {mesa.rodadas.length === 0 && <p>Nenhuma rodada fechada.</p>}
      <ul>
        {[...mesa.rodadas].reverse().map((r) => (
          <li key={r.numero} className="aposta" aria-label={`Rodada ${r.numero}`}>
            <strong>
              Rodada {r.numero}: {nomeDe(r.vencedorId)} venceu R$ {r.pote}
            </strong>
            <span>Apostaram: {r.participantes.map(nomeDe).join(', ')}</span>
            {r.levadas.length > 0 && (
              <span>Pegou: {r.levadas.map((n) => `#${n.notaId} (R$ ${n.valor})`).join(', ')}</span>
            )}
          </li>
        ))}
      </ul>
      {mesa.rodadas.length > 0 && (
        <button
          type="button"
          disabled={mesa.apostas.length > 0}
          onClick={() => setMesa(desfazerRodada(mesa))}
        >
          Desfazer última rodada
        </button>
      )}

      {mesa.rodadas.length > 0 && (
        <button
          type="button"
          className="principal"
          disabled={mesa.apostas.length > 0}
          onClick={() => setEncerrando(true)}
        >
          Encerrar mesa
        </button>
      )}

      <button type="button" className="perigo" onClick={onVoltar}>
        {mesa.notas.length || mesa.rodadas.length ? 'Voltar ao cadastro (apaga a mesa)' : 'Voltar ao cadastro'}
      </button>
    </main>
  );
}
