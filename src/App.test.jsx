// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import App from './App.jsx';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function adicionar(nome) {
  fireEvent.change(screen.getByLabelText('Nome do jogador'), { target: { value: nome } });
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
}
const iniciar = () => screen.getByRole('button', { name: 'Iniciar mesa' });

test('só permite iniciar com 2 ou mais jogadores', () => {
  render(<App />);
  expect(iniciar().disabled).toBe(true);
  adicionar('Ana');
  expect(iniciar().disabled).toBe(true);
  adicionar('Bia');
  expect(iniciar().disabled).toBe(false);
  fireEvent.click(screen.getByRole('button', { name: 'Remover Bia' }));
  expect(screen.queryByText('Bia')).toBeNull();
  expect(iniciar().disabled).toBe(true);
});

test('respeita o limite de 8 jogadores', () => {
  render(<App />);
  for (let i = 1; i <= 8; i++) adicionar(`J${i}`);
  expect(screen.getByRole('button', { name: 'Adicionar' }).disabled).toBe(true);
  expect(screen.getAllByRole('listitem')).toHaveLength(8);
  fireEvent.submit(screen.getByLabelText('Nome do jogador').closest('form'));
  expect(screen.getAllByRole('listitem')).toHaveLength(8);
});

test('recusa nome vazio ou repetido', () => {
  render(<App />);
  adicionar('   ');
  expect(screen.getByRole('alert').textContent).toMatch('Digite o nome');
  adicionar('Ana');
  adicionar(' ana ');
  expect(screen.getByRole('alert').textContent).toMatch('Já existe');
  expect(screen.getAllByRole('listitem')).toHaveLength(1);
});

test('mantém jogadores, mesa e apostas depois de recarregar', () => {
  render(<App />);
  adicionar('Ana');
  adicionar('Bia');
  fireEvent.click(iniciar());
  fireEvent.click(screen.getAllByRole('button', { name: 'Nota de 20' })[0]);

  cleanup();
  render(<App />);
  expect(screen.getByRole('heading', { name: /pote R\$ 2/ })).toBeTruthy();
  expect(screen.getByRole('listitem', { name: 'Aposta de Ana' }).textContent).toContain('põe a nota de 20 de Ana');
});

test('só apaga a mesa em uso depois de confirmar', () => {
  render(<App />);
  adicionar('Ana');
  adicionar('Bia');
  fireEvent.click(iniciar());
  fireEvent.click(screen.getAllByRole('button', { name: 'Nota de 20' })[0]);
  const voltar = () => fireEvent.click(screen.getByRole('button', { name: /Voltar ao cadastro/ }));

  window.confirm = () => false;
  voltar();
  expect(screen.getByRole('heading', { name: /pote R\$ 2/ })).toBeTruthy();
  window.confirm = () => true;
  voltar();
  expect(iniciar().disabled).toBe(false);
});

test('ignora dados salvos inválidos', () => {
  localStorage.setItem('controle-troco:v1', '{quebrado');
  render(<App />);
  expect(iniciar().disabled).toBe(true);
});
