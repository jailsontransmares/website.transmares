import test from 'node:test';
import assert from 'node:assert/strict';
import { juntarOrdem, ordenarPorChaves } from './homeOrdem.js';

const itens = ['a', 'b', 'c'].map(chave => ({ chave }));
const chaves = lista => lista.map(item => item.chave);

test('sem ordem salva mantém a ordem original', () => {
  assert.deepEqual(chaves(ordenarPorChaves(itens)), ['a', 'b', 'c']);
});

test('aplica a ordem salva e deixa os novos no fim', () => {
  assert.deepEqual(chaves(ordenarPorChaves(itens, ['c', 'a'])), ['c', 'a', 'b']);
});

test('preserva a posição salva de itens ocultos', () => {
  assert.deepEqual(juntarOrdem(['b', 'a'], ['a', 'x', 'b']), ['b', 'a', 'x']);
});
