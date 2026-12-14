import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_VOLTAS, filaAposNota } from './revisaoSessao.js';

const A = { id: 'a' };
const B = { id: 'b' };

test('errou: o card volta para o fim; acertou: a fila não muda', () => {
  const r1 = filaAposNota([A, B], A, 1);
  assert.deepEqual(r1, { fila: [A, B, A], volta: true });
  const r2 = filaAposNota(r1.fila, A, 5);
  assert.deepEqual(r2, { fila: [A, B, A], volta: false });
  assert.equal(filaAposNota([A, B], B, 3).volta, false, 'nota 3 (lembrou com esforço) já conta como acerto');
});

test(`cada card volta no máximo ${MAX_VOLTAS} vezes`, () => {
  let fila = [A];
  for (let i = 0; i < MAX_VOLTAS; i++) fila = filaAposNota(fila, A, 0).fila;
  assert.equal(fila.length, 1 + MAX_VOLTAS);
  assert.deepEqual(filaAposNota(fila, A, 0), { fila, volta: false });
});
