// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import App from './App.jsx';

afterEach(cleanup);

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
