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
import { enderecoInterno } from '../src/nucleo/documentos.js';
import { idiomaDoTexto } from '../src/nucleo/idiomaTexto.js';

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
  'tusab_mapa', // 09/12/2026: lê as notas do usuário e as fontes, não grava nada
].sort();
// Devolvem texto das fontes do usuário: a descrição avisa que é dado, não instrução.
const DEVOLVEM_FONTES = ['tusab_buscar', 'tusab_ler_fonte', 'tusab_ler_original', 'tusab_mapa'];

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

    // Achado de 04/12/2026: nota em projeto que não existe respondia "Registrado" e criava a pasta do projeto
    // (que aparecia na tela e na lista de projetos); card_id "__proto__" respondia "Registrado" sem guardar nada.
    const fantasma = await cliente.callTool({ name: 'tusab_registrar_revisao', arguments: { projeto: 'Nao Existe', card_id: id, qualidade: 4 } });
    assert.equal(fantasma.isError, true, texto(fantasma));
    assert.ok(!fs.existsSync(path.join(tusab.raiz, 'data', 'neural', 'Nao_Existe')), 'criou a pasta de um projeto fantasma');
    const proto = await cliente.callTool({ name: 'tusab_registrar_revisao', arguments: { projeto: 'Historia', card_id: '__proto__', qualidade: 4 } });
    const progresso = JSON.parse(fs.readFileSync(path.join(tusab.raiz, 'data', 'neural', 'Historia', 'management', 'flashcards_progresso.json'), 'utf8'));
    assert.ok(proto.isError === true || Object.hasOwn(progresso, '__proto__'), `disse "${texto(proto)}" e não guardou`);
  } finally {
    await fechar();
  }
});

test('base vazia: a IA recebe o caminho para começar, não "nada encontrado"', async () => {
  const { cliente, fechar } = await conectar();
  try {
    const vazia = texto(await cliente.callTool({ name: 'tusab_buscar', arguments: { consulta: 'fotossíntese' } }));
    assert.match(vazia, /ainda está vazia/);
    for (const f of ['tusab_adicionar_youtube', 'tusab_adicionar_arquivo', 'tusab_adicionar_pagina', 'tusab_abrir_painel']) assert.ok(vazia.includes(f), f);
    assert.doesNotMatch(vazia, /Nenhum trecho encontrado/);
  } finally { await fechar(); }
});

test('idiomas: o trecho em outro idioma vem marcado e a busca sem resultado diz em que idiomas a base está', async () => {
  const ingles = 'The mitochondria is the powerhouse of the cell and it is responsible for most of the energy that the cell needs, which is why we have so many of them in the muscles.';
  assert.equal(idiomaDoTexto(ingles), 'en');
  assert.equal(idiomaDoTexto('A fotossíntese transforma a luz do sol em energia química que as plantas usam para crescer, e isso também explica por que as folhas são verdes.'), 'pt');
  assert.equal(idiomaDoTexto('La fotosíntesis es el proceso por el cual las plantas usan la luz del sol para producir su alimento, y eso también explica el color de las hojas.'), 'es');
  assert.equal(idiomaDoTexto('여러분 안녕하세요, 제 이름은 강병권입니다 현재 소프트웨어 엔지니어링 분야를 이끌고 있습니다 오늘은 디자인 및 소프트웨어 개발 생산성을 혁신적으로 향상시킬 수 있는 새로운 협업 도구를 소개합니다'), 'ko');
  assert.equal(idiomaDoTexto('ok'), '');
  const { tusab, cliente, fechar } = await conectar();
  try {
    tusab.salvarTexto({ titulo: 'Cell energy', conteudo: ingles, projeto: 'Biologia' });
    tusab.sincronizar();
    const achou = texto(await cliente.callTool({ name: 'tusab_buscar', arguments: { consulta: 'mitochondria' } }));
    assert.match(achou, /projeto Biologia · idioma en · fonte_id/);
    const nada = texto(await cliente.callTool({ name: 'tusab_buscar', arguments: { consulta: 'usina de energia da célula' } }));
    assert.match(nada, /outros idiomas \(en\)/);
    const projetos = texto(await cliente.callTool({ name: 'tusab_listar_projetos', arguments: {} }));
    assert.match(projetos, /Biologia: .*idiomas: en/);
  } finally { await fechar(); }
});

test('adicionar pela IA: página só da internet (nada de rede interna) e arquivo com tipo conferido', async () => {
  for (const ip of ['127.0.0.1', '10.0.0.5', '172.16.3.4', '192.168.1.10', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1']) {
    assert.equal(enderecoInterno(ip), true, ip);
  }
  for (const ip of ['8.8.8.8', '172.32.0.1', '200.160.2.3', '2606:4700::1111']) assert.equal(enderecoInterno(ip), false, ip);
  const { raiz, cliente, fechar } = await conectar();
  try {
    for (const url of ['http://127.0.0.1:8765/api/status', 'http://localhost/x', 'http://192.168.0.1/', 'http://[::1]/']) {
      const r = await cliente.callTool({ name: 'tusab_adicionar_pagina', arguments: { url, projeto: 'Biologia' } });
      assert.equal(r.isError, true, url);
      assert.match(texto(r), /só entram páginas da internet/, url);
    }
    const ftp = await cliente.callTool({ name: 'tusab_adicionar_pagina', arguments: { url: 'file:///etc/passwd', projeto: 'Biologia' } });
    assert.equal(ftp.isError, true);
    // arquivo que diz ser PDF mas não é: recusado pela assinatura, como na tela
    const falso = path.join(raiz, 'falso.pdf');
    fs.writeFileSync(falso, 'isto não é um PDF');
    const r = await cliente.callTool({ name: 'tusab_adicionar_arquivo', arguments: { caminho: falso, projeto: 'Biologia' } });
    assert.equal(r.isError, true);
    const exe = path.join(raiz, 'programa.exe');
    fs.writeFileSync(exe, 'MZ');
    assert.equal((await cliente.callTool({ name: 'tusab_adicionar_arquivo', arguments: { caminho: exe, projeto: 'Biologia' } })).isError, true);
  } finally { await fechar(); }
});
