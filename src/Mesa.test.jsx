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
const tem = (quem) => screen.getByRole('listitem', { name: quem }).textContent;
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

test('mostra por jogador o saldo e o dinheiro em cada nota', () => {
  primeiraRodada();

  expect(tem('Ana')).toBe('Ana▼ −R$ 2R$ 18 na própria nota de 20');
  expect(tem('Bia')).toBe('Bia▲ +R$ 2R$ 2 na nota de 20 de Ana');
});

test('depois de perder usando um crédito de R$ 4, o bloco mostra R$ 2', () => {
  const mesaInicial = {
    jogadores: [1, 2],
    notas: [{ id: 1, valor: 10, donoId: 1, creditos: { 1: 6, 2: 4 } }],
    apostas: [],
    proximaNotaId: 2,
    saldos: { 1: 0, 2: 0 },
    rodadas: [],
  };
  render(<Mesa jogadores={jogadores} mesaInicial={mesaInicial} />);
  expect(tem('Bia')).toContain('R$ 4 na nota de 10 de Ana');
  tocar('Ana venceu');
  expect(tem('Bia')).toContain('R$ 2 na nota de 10 de Ana');
});

test('não desconta nada antes de haver vencedor', () => {
  primeiraRodada();
  trocar('Ana', 'Nota de 5');
  expect(tem('Ana')).toContain('R$ 18 na própria nota de 20');
  expect(tem('Ana')).not.toContain('nota de 5');
  trocar('Ana', 'Usar nota de 20 de Ana (R$ 18)');
  expect(tem('Ana')).toContain('R$ 18 na própria nota de 20');
});

test('distingue duas notas de mesmo valor e dono', () => {
  primeiraRodada();
  trocar('Ana', 'Nota de 20');
  tocar('Bia venceu');
  expect(tem('Ana')).toContain('na própria nota de 20 (1ª)');
  expect(tem('Ana')).toContain('na própria nota de 20 (2ª)');
});

test('histórico visível com uma linha por rodada', () => {
  primeiraRodada();
  tocar('Ana venceu');
  const linhas = within(screen.getByRole('region', { name: 'Histórico' })).getAllByRole('listitem');
  expect(linhas.map((l) => l.textContent)).toEqual(['Rodada 1 — Bia', 'Rodada 2 — Ana']);
  expect(tem('Ana')).toContain('AnaR$ 0');
});

test('troca a nota e tira alguém da rodada', () => {
  primeiraRodada();
  trocar('Bia', 'Nota de 10');
  expect(linha('Aposta de Bia').getByText(/põe a nota de 10 de Bia/)).toBeTruthy();
  trocar('Bia', 'Usar nota de 20 de Ana (R$ 2)');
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
  expect(tem('Bia')).toContain('▲ +R$ 2');

  tocar('Encerrar mesa');
  expect(screen.getByText('Ana pega a nota de 20 de Ana')).toBeTruthy();
  expect(screen.getByText('Ana paga R$ 2 a Bia')).toBeTruthy();
  tocar('Voltar ao jogo');
  expect(screen.getByRole('button', { name: 'Encerrar mesa' })).toBeTruthy();
});

const tres = [...jogadores, { id: 3, nome: 'Caio' }];
const rodadaDeTres = () => {
  render(<Mesa jogadores={tres} />);
  por('Ana', 20);
  por('Bia', 10);
  por('Caio', 2);
  tocar('Caio venceu');
};

test('mostra o acerto da saída, tira o jogador e permite desfazer', () => {
  rodadaDeTres();
  tocar('Ana vai embora');
  expect(screen.getByText('Ana pega a nota de 20 de Ana')).toBeTruthy();
  expect(screen.getByText('Ana paga R$ 2 a Caio')).toBeTruthy();
  tocar('Pago, Ana saiu');

  expect(screen.queryByRole('listitem', { name: 'Ana' })).toBeNull();
  expect(screen.queryByRole('listitem', { name: 'Aposta de Ana' })).toBeNull();
  expect(screen.getByText('Ana saiu — ▼ −R$ 2')).toBeTruthy();

  tocar('Desfazer saída de Ana');
  expect(tem('Ana')).toContain('R$ 18 na própria nota de 20');
  expect(screen.getByRole('button', { name: 'Desfazer última rodada' })).toBeTruthy();
});

test('cancelar a saída não muda a mesa; rodada em andamento bloqueia', () => {
  rodadaDeTres();
  tocar('Bia vai embora');
  tocar('Cancelar');
  expect(tem('Bia')).toContain('R$ 8 na própria nota de 10');
  trocar('Ana', 'Nota de 5');
  expect(screen.getByRole('button', { name: 'Bia vai embora' }).disabled).toBe(true);
});

test('com 2 jogadores, a saída abre o acerto final', () => {
  primeiraRodada();
  tocar('Ana vai embora');
  expect(screen.getByRole('heading', { name: 'Acerto final' })).toBeTruthy();
});

test('abre mesa salva antes da saída existir', () => {
  const mesaInicial = {
    jogadores: [1, 2, 3],
    notas: [{ id: 1, valor: 10, donoId: 1, creditos: { 1: 6, 2: 4 } }],
    apostas: [],
    proximaNotaId: 2,
    saldos: { 1: -4, 2: 4, 3: 0 },
    rodadas: [],
  };
  render(<Mesa jogadores={tres} mesaInicial={mesaInicial} />);
  tocar('Bia vai embora');
  tocar('Pago, Bia saiu');
  expect(screen.getByText('Bia saiu — ▲ +R$ 4')).toBeTruthy();
});
