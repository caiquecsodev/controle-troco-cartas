// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import Mesa from './Mesa.jsx';

afterEach(cleanup);

const jogadores = [
  { id: 1, nome: 'Ana' },
  { id: 2, nome: 'Bia' },
];
const linha = (nome) => within(screen.getByRole('listitem', { name: nome }));
const clicar = (quem, botao) =>
  fireEvent.click(linha(`Aposta de ${quem}`).getByRole('button', { name: botao }));

test('registra apostas com nota e mostra valor, crédito e pote', () => {
  render(<Mesa jogadores={jogadores} />);
  clicar('Ana', 'Nota de 20');
  clicar('Bia', 'Nota de 2');

  expect(screen.getByText('Pote: R$ 4')).toBeTruthy();
  expect(linha('Aposta de Ana').queryByRole('button')).toBeNull();
  expect(linha('Nota #1').getByText('#1: R$ 20 (de Ana)')).toBeTruthy();
  expect(linha('Nota #1').getByText('Ana: R$ 18 de crédito')).toBeTruthy();
  expect(linha('Nota #2').getByText('Sem crédito sobrando')).toBeTruthy();
});

test('permite apostar com o crédito de uma nota já na mesa', () => {
  const mesaInicial = {
    jogadores: [1, 2],
    notas: [{ id: 1, valor: 10, donoId: 1, creditos: { 1: 8, 2: 2 } }],
    apostas: [],
    proximaNotaId: 2,
    saldos: { 1: 0, 2: 0 },
    rodadas: [],
  };
  render(<Mesa jogadores={jogadores} mesaInicial={mesaInicial} />);
  clicar('Bia', 'Crédito na nota #1 (R$ 2)');

  expect(linha('Nota #1').getByText('Ana: R$ 8 de crédito')).toBeTruthy();
  expect(linha('Nota #1').queryByText(/Bia: R\$/)).toBeNull();
  expect(linha('Nota #1').getByText('No pote: R$ 2 (Bia)')).toBeTruthy();
});

test('fecha a rodada, atualiza saldos e devolve a nota toda do vencedor', () => {
  render(<Mesa jogadores={jogadores} />);
  clicar('Ana', 'Nota de 20');
  clicar('Bia', 'Nota de 2');
  fireEvent.click(screen.getByRole('button', { name: 'Ana venceu' }));

  expect(linha('Saldo de Ana').getByText('+R$ 2')).toBeTruthy();
  expect(linha('Saldo de Bia').getByText('−R$ 2')).toBeTruthy();
  expect(screen.getByText('Pote: R$ 0')).toBeTruthy();
  expect(screen.getByText('Nenhuma nota ainda.')).toBeTruthy();
});

test('lista a rodada, desfaz e anula as apostas', () => {
  render(<Mesa jogadores={jogadores} />);
  clicar('Ana', 'Nota de 20');
  clicar('Bia', 'Nota de 2');
  fireEvent.click(screen.getByRole('button', { name: 'Ana venceu' }));
  expect(linha('Rodada 1').getByText('Rodada 1: Ana venceu R$ 4')).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: 'Desfazer última rodada' }));
  expect(screen.getByText('Pote: R$ 4')).toBeTruthy();
  expect(linha('Saldo de Ana').getByText('R$ 0')).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: 'Anular apostas da rodada' }));
  expect(screen.getByText('Pote: R$ 0')).toBeTruthy();
  expect(screen.getByText('Nenhuma nota ainda.')).toBeTruthy();
});

test('encerra a mesa mostrando quem pega cada nota e quem paga', () => {
  render(<Mesa jogadores={jogadores} />);
  clicar('Ana', 'Nota de 20');
  clicar('Bia', 'Nota de 2');
  fireEvent.click(screen.getByRole('button', { name: 'Bia venceu' }));
  fireEvent.click(screen.getByRole('button', { name: 'Encerrar mesa' }));

  expect(screen.getByText('Ana pega a nota #1 (R$ 20)')).toBeTruthy();
  expect(screen.getByText('Ana paga R$ 2 a Bia')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Voltar ao jogo' }));
  expect(screen.getByRole('button', { name: 'Encerrar mesa' })).toBeTruthy();
});
