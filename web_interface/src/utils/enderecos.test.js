import test from 'node:test';
import assert from 'node:assert/strict';
import { enderecoAbrirPasta } from './enderecos.js';

// Achado de 04/12/2026: "Abrir pasta" do projeto "P&D" abria (e criava) a pasta "P"; "C#" e "C++", a pasta "C".
test('abrir pasta: o servidor lê o nome do projeto inteiro, com &, #, + e %', () => {
  for (const projeto of ['P&D', 'C#', 'C++', '100%_Matemática', 'Ética e Política']) {
    // Mesmo jeito do servidor (tusab-mcp/src/painel.js): new URL(...).searchParams
    const lido = new URL(enderecoAbrirPasta('projeto', projeto), 'http://127.0.0.1:1').searchParams;
    assert.equal(lido.get('name'), 'projeto');
    assert.equal(lido.get('prefixo'), projeto);
  }
  assert.equal(new URL(enderecoAbrirPasta('gestao'), 'http://127.0.0.1:1').searchParams.has('prefixo'), false);
});
