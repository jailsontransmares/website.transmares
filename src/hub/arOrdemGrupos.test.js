import test from 'node:test';
import assert from 'node:assert/strict';
import { ordenarGrupos, moverGrupo } from './arOrdemGrupos.js';

test('segue a ordem salva e põe grupo novo no fim, em ordem alfabética', () => {
  assert.deepEqual(ordenarGrupos(['CTe', 'OAB', 'e-CPF', 'NF-e'], ['e-CPF', 'CTe']), ['e-CPF', 'CTe', 'NF-e', 'OAB']);
});

test('sem ordem salva fica alfabética, sem repetir nomes', () => {
  assert.deepEqual(ordenarGrupos(['OAB', 'CTe', 'OAB']), ['CTe', 'OAB']);
});

test('arrastar para antes ou para depois assume o lugar do alvo', () => {
  assert.deepEqual(moverGrupo(['A', 'B', 'C', 'D'], 'D', 'B'), ['A', 'D', 'B', 'C']);
  assert.deepEqual(moverGrupo(['A', 'B', 'C', 'D'], 'A', 'C'), ['B', 'C', 'A', 'D']);
});

test('soltar em si mesmo ou em nome desconhecido não muda nada', () => {
  assert.deepEqual(moverGrupo(['A', 'B'], 'A', 'A'), ['A', 'B']);
  assert.deepEqual(moverGrupo(['A', 'B'], 'A', 'X'), ['A', 'B']);
});
