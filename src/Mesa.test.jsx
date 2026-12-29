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
const tocar = (name) => fireEvent.click(screen.getByRole('button', { name }));
const por = (quem, valor) =>
  fireEvent.click(linha(`Nota para ${quem}`).getByRole('button', { name: `Nota de ${valor}` }));
const trocar = (quem, botao) =>
  fireEvent.click(linha(`Aposta de ${quem}`).getByRole('button', { name: botao }));
const pote = (v) => screen.getByRole('heading', { name: new RegExp(`pote R\\$ ${v}$`) });
const primeiraRodada = () => {
  render(<Mesa jogadores={jogadores} />);
  por('Ana', 20);
  por('Bia', 2);
  tocar('Bia venceu');
};

test('só oferece vencedor quando todos têm nota ou estão fora', () => {
  render(<Mesa jogadores={jogadores} />);
  por('Ana', 20);
  expect(screen.queryByRole('button', { name: 'Ana venceu' })).toBeNull();
  por('Bia', 2);
  expect(pote(4)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Ana venceu' })).toBeTruthy();
});

test('mostra saldos e dívidas, e na rodada seguinte só pede nota a quem não tem', () => {
  primeiraRodada();

  expect(linha('Saldo de Ana').getByText('▼ −R$ 2')).toBeTruthy();
  expect(linha('Saldo de Bia').getByText('▲ +R$ 2')).toBeTruthy();
  expect(screen.getByText(/Ana deve R\$ 2 a Bia/).textContent).toBe('Ana deve R$ 2 a Bia (nota de 20)');
  expect(screen.queryByRole('listitem', { name: 'Nota para Ana' })).toBeNull();
  // Bia usa o crédito de R$ 2 na nota de Ana: ninguém precisa escolher nada.
  expect(pote(4)).toBeTruthy();
  tocar('Ana venceu');
  expect(screen.getByText('Ninguém deve nada.')).toBeTruthy();
  expect(linha('Saldo de Ana').getByText('R$ 0')).toBeTruthy();
});

test('troca a nota e tira alguém da rodada', () => {
  primeiraRodada();
  trocar('Bia', 'Nota de 10');
  expect(linha('Aposta de Bia').getByText(/põe a nota de 10 de Bia/)).toBeTruthy();
  expect(screen.getByText(/Ana deve R\$ 2 a Bia/)).toBeTruthy();

  trocar('Bia', 'Usar nota de 20 de Ana (R$ 2)');
  expect(screen.queryByRole('listitem', { name: 'nota de 10 de Bia' })).toBeNull();

  trocar('Bia', 'Tirar da rodada');
  expect(linha('Aposta de Bia').getByText(/fora desta rodada/)).toBeTruthy();
  expect(screen.getByText('A rodada precisa de pelo menos 2 jogadores.')).toBeTruthy();
  tocar('Limpar rodada');
  expect(pote(4)).toBeTruthy();
});

test('desfaz a rodada e encerra a mesa', () => {
  primeiraRodada();
  tocar('Ana venceu');
  tocar('Desfazer última rodada');
  expect(linha('Saldo de Bia').getByText('▲ +R$ 2')).toBeTruthy();
  expect(screen.getByText(/Ana deve R\$ 2 a Bia/)).toBeTruthy();

  tocar('Encerrar mesa');
  expect(screen.getByText('Ana pega a nota de 20 de Ana')).toBeTruthy();
  expect(screen.getByText('Ana paga R$ 2 a Bia')).toBeTruthy();
  tocar('Voltar ao jogo');
  expect(screen.getByRole('button', { name: 'Encerrar mesa' })).toBeTruthy();
});
