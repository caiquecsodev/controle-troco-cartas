import { useEffect, useState } from 'react';
import Acerto from './Acerto.jsx';
import Saida from './Saida.jsx';
import { desfazerUltima, montarRodada, semNota } from './domain/automatico.js';
import { VALORES_NOTA } from './domain/constantes.js';
import { anularApostas, desfazerSaida, saidaPorDesfazer } from './domain/desfazer.js';
import {
  apostarComCredito,
  apostarComNota,
  creditoDe,
  criarMesa,
  notasParaApostar,
  valorDoPote,
} from './domain/mesa.js';
import { fecharRodada } from './domain/rodada.js';
import { sairDaMesa } from './domain/saida.js';
import { rotuloDaNota, situacao } from './rotulos.js';

// Rodadas e saídas na ordem em que aconteceram.
function linhaDoTempo(rodadas, saidas) {
  const saidasApos = (n) => saidas.filter((s) => s.depoisDaRodada === n).map((saida) => ({ saida }));
  return [...saidasApos(0), ...rodadas.flatMap((rodada) => [{ rodada }, ...saidasApos(rodada.numero)])];
}

export default function Mesa({ jogadores, mesaInicial, onMudar, onVoltar }) {
  const [mesa, setMesa] = useState(() => mesaInicial ?? criarMesa(jogadores.map((j) => j.id)));
  useEffect(() => onMudar?.(mesa), [mesa, onMudar]);
  const [encerrando, setEncerrando] = useState(false);
  const [saindo, setSaindo] = useState(null);
  const nomeDe = (id) => jogadores.find((j) => j.id === id).nome;
  // Quem saiu continua em `jogadores` só para o nome no histórico.
  const presentes = jogadores.filter((j) => mesa.jogadores.includes(j.id));
  const saidas = mesa.saidas ?? [];
  const saidaNoTopo = saidaPorDesfazer(mesa);

  if (encerrando) {
    return <Acerto mesa={mesa} nomeDe={nomeDe} onVoltar={() => setEncerrando(false)} />;
  }

  if (saindo !== null) {
    return (
      <Saida
        mesa={mesa}
        jogadorId={saindo}
        nomeDe={nomeDe}
        onConfirmar={() => {
          setMesa(sairDaMesa(mesa, saindo));
          setSaindo(null);
        }}
        onVoltar={() => setSaindo(null)}
      />
    );
  }

  const rodada = montarRodada(mesa);
  const faltam = semNota(mesa);
  const fora = mesa.fora ?? [];
  // Os blocos mostram a última rodada fechada: o que já foi escolhido para a
  // rodada em andamento só conta depois que houver vencedor.
  const fechadas = anularApostas(mesa).notas;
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
          className="cedula"
          data-valor={valor}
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
              {presentes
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
          <summary>Trocar nota ou tirar alguém da rodada</summary>
          <ul>
            {presentes.map(({ id, nome }) => (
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
                          className="cedula"
                          data-valor={nota.valor}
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

      <ul className="jogadores" aria-label="Jogadores">
        {presentes.map(({ id, nome }) => {
          const { classe, texto } = situacao(mesa.saldos[id]);
          const dele = fechadas.filter((n) => creditoDe(n, id) > 0);
          return (
            <li key={id} className={classe} aria-label={nome}>
              <div className="linha-jogador">
                <strong>{nome}</strong>
                <strong className="saldo">{texto}</strong>
              </div>
              {dele.map((nota) => (
                <span key={nota.id} className="cedula" data-valor={nota.valor}>
                  R$ {creditoDe(nota, id)} na{' '}
                  {nota.donoId === id
                    ? rotulo(nota, fechadas).replace(`nota de ${nota.valor} de ${nome}`, `própria nota de ${nota.valor}`)
                    : rotulo(nota, fechadas)}
                </span>
              ))}
              {dele.length === 0 && <small>sem dinheiro em notas</small>}
            </li>
          );
        })}
      </ul>

      {(mesa.rodadas.length > 0 || saidas.length > 0) && (
        <section aria-label="Histórico">
          <h2>Histórico</h2>
          <ol className="historico">
            {linhaDoTempo(mesa.rodadas, saidas).map(({ rodada: r, saida }) =>
              r ? (
                <li key={`rodada-${r.numero}`}>
                  Rodada {r.numero} — {nomeDe(r.vencedorId)}
                </li>
              ) : (
                <li key={`saida-${saida.jogadorId}`}>
                  {nomeDe(saida.jogadorId)} saiu — {situacao(mesa.saldos[saida.jogadorId]).texto}
                </li>
              ),
            )}
          </ol>
        </section>
      )}

      <details>
        <summary>Alguém vai embora</summary>
        <div className="opcoes">
          {presentes.map(({ id, nome }) => (
            <button
              key={id}
              type="button"
              disabled={escolhidos}
              onClick={() => (presentes.length > 2 ? setSaindo(id) : setEncerrando(true))}
            >
              {nome} vai embora
            </button>
          ))}
        </div>
        {presentes.length === 2 && <p>Com 2 jogadores, a saída encerra a mesa.</p>}
        {escolhidos && <p>Para alguém sair, toque em “Limpar rodada”.</p>}
      </details>

      {(mesa.rodadas.length > 0 || saidaNoTopo) && (
        <>
          <button
            type="button"
            disabled={escolhidos}
            onClick={() => setMesa(saidaNoTopo ? desfazerSaida(mesa) : desfazerUltima(mesa))}
          >
            {saidaNoTopo ? `Desfazer saída de ${nomeDe(saidaNoTopo.jogadorId)}` : 'Desfazer última rodada'}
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
