import { planejarSaida } from './domain/saida.js';
import { rotuloDaNota, situacao } from './rotulos.js';

export default function Saida({ mesa, jogadorId, nomeDe, onConfirmar, onVoltar }) {
  const { leva, transferencias, pegam, mudancas } = planejarSaida(mesa, jogadorId);
  const nome = nomeDe(jogadorId);
  const rotulo = (notaId) => rotuloDaNota(mesa.notas.find((n) => n.id === notaId), mesa.notas, nomeDe);
  const cedula = ({ notaId, valor }, quem) => (
    <li key={notaId} className="cedula" data-valor={valor}>
      <span>
        {quem} pega a {rotulo(notaId)}
      </span>
    </li>
  );

  return (
    <main>
      <h1>{nome} vai embora</h1>
      <p>Saldo: {situacao(mesa.saldos[jogadorId]).texto}</p>

      <h2>Notas</h2>
      {leva.length === 0 && <p>{nome} não leva nenhuma nota.</p>}
      <ul>
        {leva.map((n) => cedula(n, nome))}
        {pegam.map((n) => cedula(n, nomeDe(n.jogadorId)))}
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

      {mudancas.length > 0 && (
        <>
          <h2>Como fica na mesa</h2>
          <ul>
            {mudancas.map((m) => (
              <li key={`${m.jogadorId}-${m.notaId}`}>
                <span>
                  {nomeDe(m.jogadorId)} passa a ter R$ {m.valor} na {rotulo(m.notaId)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <button type="button" className="principal" onClick={onConfirmar}>
        Pago, {nome} saiu
      </button>
      <button type="button" onClick={onVoltar}>
        Cancelar
      </button>
    </main>
  );
}
