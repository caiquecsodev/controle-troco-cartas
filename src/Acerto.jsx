import { calcularAcerto } from './domain/acerto.js';
import { rotuloDaNota } from './rotulos.js';

export default function Acerto({ mesa, nomeDe, onVoltar }) {
  const { notas, transferencias } = calcularAcerto(mesa);

  return (
    <main>
      <h1>Acerto final</h1>
      <h2>Notas</h2>
      {notas.length === 0 && <p>Não sobrou nota na mesa.</p>}
      <ul>
        {notas.map((n) => (
          <li key={n.notaId} className="cedula" data-valor={mesa.notas.find((m) => m.id === n.notaId).valor}>
            <span>
              {nomeDe(n.jogadorId)} pega a{' '}
              {rotuloDaNota(mesa.notas.find((m) => m.id === n.notaId), mesa.notas, nomeDe)}
            </span>
          </li>
        ))}
      </ul>
      <h2>Pagamentos</h2>
      {transferencias.length === 0 && <p>Ninguém precisa pagar ninguém.</p>}
      <ul>
        {transferencias.map((t) => (
          <li key={`${t.de}-${t.para}`}>
            <span>
              {nomeDe(t.de)} paga R$ {t.valor} a {nomeDe(t.para)}
            </span>
          </li>
        ))}
      </ul>
      <button type="button" className="principal" onClick={onVoltar}>
        Voltar ao jogo
      </button>
    </main>
  );
}
