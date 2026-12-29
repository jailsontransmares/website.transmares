import test from 'node:test';
import assert from 'node:assert/strict';
import { lerPreco, resumirPrecos } from './arPrecos.js';

test('preço numérico com centavos não é inflado', () => {
  assert.deepEqual(resumirPrecos({ preco_com_desconto: 159.9, preco_sem_desconto: 189.99 }), {
    preco_com_desconto: '159.90', preco_sem_desconto: '189.99', economia: '30.09'
  });
});

test('texto com ponto decimal, como o numeric serializado', () => {
  assert.deepEqual(resumirPrecos({ preco_com_desconto: '125.50', preco_sem_desconto: '150.00' }), {
    preco_com_desconto: '125.50', preco_sem_desconto: '150.00', economia: '24.50'
  });
});

test('texto em formato brasileiro', () => {
  assert.deepEqual(resumirPrecos({ preco_com_desconto: 'R$ 1.234,56', preco_sem_desconto: '1.500' }), {
    preco_com_desconto: '1234.56', preco_sem_desconto: '1500.00', economia: '265.44'
  });
});

test('preço ausente ou inválido fica vazio, sem economia', () => {
  assert.deepEqual(resumirPrecos({ preco_com_desconto: null, preco_sem_desconto: 'sob consulta' }), {
    preco_com_desconto: '', preco_sem_desconto: '', economia: ''
  });
});

test('inteiro a partir de mil não é dividido por cem', () => {
  assert.deepEqual([1500, '1500', 999, 1500.5, '1.500,00', 'R$ 2.000'].map(lerPreco), [1500, 1500, 999, 1500.5, 1500, 2000]);
});

test('preço vazio ou ilegível é nulo, não zero', () => {
  assert.deepEqual(['', null, undefined, 'R$', 'sob consulta'].map(lerPreco), [null, null, null, null, null]);
});
