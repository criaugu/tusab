// Qualidade do que o Tusab entrega à IA: os trechos. Um trecho cortado no meio da palavra, vazio ou
// com texto perdido vira resposta ruim, e nenhuma instrução para a IA conserta isso depois.
// Estas conferências olham o corte dos textos e documentos (trechosDeTexto) e o que a busca devolve.
import './_ambiente.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { trechosDeTexto } from '../src/nucleo/indice.js';
import { Tusab } from '../src/nucleo/tusab.js';

const palavras = (s) => String(s).match(/\S+/g) || [];

// Textos difíceis de cortar: é o que sai de PDF e de página web quando não há linha em branco.
const frase = (i) => `A frase número ${i} fala de fotossíntese, clorofila e energia química nas folhas.`;
const CASOS = {
  'parágrafo único, com frases': Array.from({ length: 120 }, (_, i) => frase(i)).join(' '),
  'parágrafo único, sem pontuação': Array.from({ length: 900 }, (_, i) => `palavra${i}`).join(' '),
  'parágrafos curtos': Array.from({ length: 60 }, (_, i) => frase(i)).join('\n\n'),
  'parágrafo gigante entre dois curtos': [frase(1), Array.from({ length: 400 }, (_, i) => frase(i)).join(' '), frase(2)].join('\n\n'),
};

for (const [nome, texto] of Object.entries(CASOS)) {
  test(`corte dos trechos (${nome}): nenhuma palavra partida, nada perdido, nada vazio`, () => {
    const alvo = 1200;
    const trechos = trechosDeTexto(texto, alvo);
    assert.ok(trechos.length > 1, 'o caso de teste precisa gerar mais de um trecho');

    // Nada se perde e nenhuma palavra é partida: as palavras, na ordem, são as mesmas do original.
    // (Uma palavra partida em "pa" + "lavra" mudaria a lista.)
    assert.deepEqual(trechos.flatMap(palavras), palavras(texto),
      'As palavras dos trechos não batem com as do texto original: houve corte no meio de uma palavra ou perda de texto. ' +
      'Como corrigir: em trechosDeTexto (src/nucleo/indice.js), corte no fim de uma frase ou em um espaço, nunca numa posição fixa.');

    for (const [i, t] of trechos.entries()) {
      assert.ok(t.trim().length > 0, `trecho ${i + 1} vazio`);
      assert.equal(t, t.trim(), `trecho ${i + 1} começa ou termina com espaço`);
      assert.ok(t.length <= alvo * 2, `trecho ${i + 1} tem ${t.length} caracteres (o teto é ${alvo * 2})`);
    }
  });
}

test('corte dos trechos: havendo frases, o trecho termina no fim de uma frase', () => {
  const trechos = trechosDeTexto(CASOS['parágrafo único, com frases']);
  for (const [i, t] of trechos.slice(0, -1).entries()) {
    assert.match(t, /[.!?…]["'”’)\]]*$/, `trecho ${i + 1} termina em "…${t.slice(-25)}", no meio de uma frase`);
  }
});

test('corte dos trechos: uma "palavra" maior que o teto não trava nem some', () => {
  const gigante = 'x'.repeat(7000);
  const trechos = trechosDeTexto(`início ${gigante} fim`);
  assert.equal(trechos.join('').replace(/\s/g, ''), `início${gigante}fim`);
  assert.ok(trechos.every((t) => t.length <= 2400));
});

test('busca: o que chega à IA tem texto inteiro, fonte e projeto (documento longo, sem linha em branco)', async () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'tusab-trechos-'));
  const tusab = await Tusab.abrir(raiz);
  try {
    const conteudo = CASOS['parágrafo único, com frases'];
    tusab.salvarTexto({ titulo: 'Apostila de biologia', conteudo, projeto: 'Biologia' });
    tusab.sincronizar();
    const achados = await tusab.buscar('fotossíntese clorofila', [], { projeto: 'Biologia', limite: 20 });
    assert.ok(achados.length > 1, 'a busca devolve mais de um trecho do documento');
    const originais = new Set(palavras(conteudo));
    for (const a of achados) {
      assert.ok(Number.isInteger(a.fonte_id) && a.projeto === 'Biologia' && a.titulo === 'Apostila de biologia', 'trecho sem fonte, projeto ou título');
      const estranhas = palavras(a.texto).filter((p) => !originais.has(p));
      assert.deepEqual(estranhas, [], `trecho com pedaço de palavra que não existe no documento: ${estranhas.slice(0, 3).join(', ')}`);
    }
  } finally {
    tusab.fechar();
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});
