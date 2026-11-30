// Experiência da IA (machine experience): o Tusab visto por quem o usa de verdade, a ferramenta de IA.
// A IA decide o que chamar pelas descrições, preenche os campos pelo que cada um diz e segue as
// referências de uma ferramenta a outra. Estes testes conferem esse contrato, sem modelo de IA.
import './_ambiente.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { Tusab } from '../src/nucleo/tusab.js';
import { criarServidor } from '../src/servidor.js';
import { Painel } from '../src/painel.js';
import { PROMPTS, montarPrompt } from '../src/nucleo/prompts.js';
import { TRILHAS, pedidoDaTrilha } from '../src/nucleo/trilhas.js';

async function conectar() {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'tusab-ia-'));
  const tusab = await Tusab.abrir(raiz);
  const painel = new Painel(tusab);
  const servidor = criarServidor(tusab, { painel });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await servidor.connect(b);
  const cliente = new Client({ name: 'teste', version: '1' });
  await cliente.connect(a);
  return { raiz, tusab, cliente, fechar: async () => { await cliente.close(); painel.fechar(); tusab.fechar(); } };
}
const texto = (r) => r.content.map((c) => c.text || '').join('\n');
const citadas = (s) => new Set(String(s).match(/\btusab_[a-z_]+\b/g) || []);

// Só leem a base (a IA pode chamar sem pedir licença). Mudar esta lista é decisão consciente.
const SO_LEITURA = [
  'tusab_buscar', 'tusab_listar_projetos', 'tusab_ler_fonte', 'tusab_economia', 'tusab_status',
  'tusab_fontes_publicas', 'tusab_novidades_semana', 'tusab_ler_original', 'tusab_revisao_hoje',
].sort();
// Devolvem texto das fontes do usuário: a descrição avisa que é dado, não instrução.
const DEVOLVEM_FONTES = ['tusab_buscar', 'tusab_ler_fonte', 'tusab_ler_original'];

test('ferramentas: nome, título, descrição útil, anotações e todo campo explicado', async () => {
  const { cliente, fechar } = await conectar();
  try {
    const { tools } = await cliente.listTools();
    assert.ok(tools.length >= 15);
    for (const f of tools) {
      assert.match(f.name, /^tusab_[a-z_]+$/, f.name);
      assert.ok(f.title?.trim(), `${f.name} sem título`);
      assert.ok(f.description?.length >= 60, `${f.name}: descrição curta demais para a IA decidir quando usar`);
      assert.equal(typeof f.annotations?.readOnlyHint, 'boolean', `${f.name} sem readOnlyHint`);
      assert.equal(typeof f.annotations?.openWorldHint, 'boolean', `${f.name} sem openWorldHint`);
      for (const [campo, def] of Object.entries(f.inputSchema?.properties || {})) {
        assert.ok(def.description?.trim(), `${f.name}.${campo} sem descrição: a IA preenche no escuro`);
      }
    }
    assert.deepEqual(tools.filter((f) => f.annotations.readOnlyHint).map((f) => f.name).sort(), SO_LEITURA);
    for (const nome of DEVOLVEM_FONTES) {
      assert.match(tools.find((f) => f.name === nome).description, /⟦fonte/, `${nome} sem o aviso de que o texto é dado`);
    }
  } finally {
    await fechar();
  }
});

test('toda ferramenta citada nas instruções, descrições, prompts e trilhas existe', async () => {
  const { raiz, cliente, fechar } = await conectar();
  try {
    const { tools } = await cliente.listTools();
    const existem = new Set(tools.map((f) => f.name));
    const textos = [
      ['instruções', cliente.getInstructions()],
      ...tools.map((f) => [f.name, `${f.description} ${JSON.stringify(f.inputSchema)}`]),
      ...PROMPTS.flatMap((p) => ['pt', 'en', 'es'].map((lng) => [`prompt ${p.id} ${lng}`, montarPrompt(p.id, { projeto: 'Bio', tema: 'x' }, raiz, lng)])),
      ...TRILHAS.map((tr) => [`trilha ${tr.id}`, pedidoDaTrilha(raiz, { projeto: 'Bio', trilha: tr.id }, 'pt')]),
    ];
    for (const [onde, s] of textos) {
      for (const nome of citadas(s)) assert.ok(existem.has(nome), `${onde} cita ${nome}, que não existe`);
    }
    assert.match(cliente.getInstructions(), /tusab_buscar[\s\S]+cite/, 'as instruções dizem como buscar e citar');
  } finally {
    await fechar();
  }
});

test('busca: trecho com fonte_id, citação e marcadores; nome de projeto errado devolve os nomes certos', async () => {
  const { tusab, cliente, fechar } = await conectar();
  try {
    tusab.salvarTexto({ titulo: 'Fotossíntese', conteudo: 'A fotossíntese transforma luz em energia química nas folhas das plantas verdes.', projeto: 'Biologia' });
    tusab.sincronizar();
    const achou = texto(await cliente.callTool({ name: 'tusab_buscar', arguments: { consulta: 'fotossíntese', projeto: 'Biologia' } }));
    assert.match(achou, /\[1\] Fotossíntese[\s\S]*fonte_id \d+/);
    assert.match(achou, /⟦fonte [0-9a-f]{8}⟧[\s\S]+luz em energia[\s\S]+⟦\/fonte [0-9a-f]{8}⟧/);

    const errado = texto(await cliente.callTool({ name: 'tusab_buscar', arguments: { consulta: 'fotossíntese', projeto: 'Biologi' } }));
    assert.match(errado, /"Biologi" não tem trechos[\s\S]+Biologia/, 'a IA não conclui que a base não tem o assunto');

    const nada = texto(await cliente.callTool({ name: 'tusab_buscar', arguments: { consulta: 'astronomia quântica', projeto: 'Biologia' } }));
    assert.match(nada, /Nenhum trecho encontrado/, 'projeto certo e assunto ausente: a resposta de sempre');
  } finally {
    await fechar();
  }
});

test('revisão: sem projeto, cards de todos os projetos intercalados; o card errado volta na sessão', async () => {
  const { tusab, cliente, fechar } = await conectar();
  try {
    for (const projeto of ['Biologia', 'Historia']) tusab.salvarTexto({ titulo: `Aula de ${projeto}`, conteudo: 'Texto da aula.', projeto });
    const guardar = (projeto, cards) => cliente.callTool({ name: 'tusab_salvar_estudo', arguments: { projeto, tipo: 'flashcards', conteudo: cards } });
    await guardar('Biologia', [{ pergunta: 'B1?', resposta: 'b1' }, { pergunta: 'B2?', resposta: 'b2' }]);
    await guardar('Historia', [{ pergunta: 'H1?', resposta: 'h1' }]);

    const todos = texto(await cliente.callTool({ name: 'tusab_revisao_hoje', arguments: {} }));
    assert.match(todos, /3 card\(s\) para revisar hoje/);
    const ordem = [...todos.matchAll(/projeto (Biologia|Historia)/g)].map((m) => m[1]);
    assert.deepEqual(ordem, ['Biologia', 'Historia', 'Biologia'], 'um de cada projeto por vez');
    assert.match(todos, /volta para o fim desta sessão até a pessoa acertar[\s\S]+só a primeira nota/);

    // A nota vai para o projeto do card, como a lista mostrou
    const [, id, projeto] = todos.match(/card_id (\w+) · projeto (\w+)/);
    const rev = await cliente.callTool({ name: 'tusab_registrar_revisao', arguments: { projeto, card_id: id, qualidade: 5 } });
    assert.notEqual(rev.isError, true);
    assert.match(texto(await cliente.callTool({ name: 'tusab_revisao_hoje', arguments: {} })), /2 card\(s\) para revisar hoje/);

    const um = texto(await cliente.callTool({ name: 'tusab_revisao_hoje', arguments: { projeto: 'Historia' } }));
    assert.ok(!/· projeto/.test(um), 'com projeto, a lista não repete o nome em cada card');
  } finally {
    await fechar();
  }
});
