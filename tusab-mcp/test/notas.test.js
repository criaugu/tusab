// Notas do usuário e material de estudo voltam para a busca (08/12/2026).
// Antes: o que a pessoa e a IA produziam (resumos, flashcards, documentos de estudo) ficava fora do tusab_buscar e não
// existia nota própria. Cada conversa recomeçava do zero. Agora a nota (o que o usuário pensa) e o material de
// estudo (o que a IA gerou) entram na busca, cada um marcado, para a IA nunca citar opinião ou resumo como fonte.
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
import { escreverNota, lerNota, salvarNota } from '../src/nucleo/notas.js';

async function conectar() {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'tusab-notas-'));
  const tusab = await Tusab.abrir(raiz);
  tusab.salvarTexto({ titulo: 'Bancos embutidos', conteudo: 'O SQLite guarda o banco inteiro num arquivo só e não precisa de servidor.', projeto: 'Arquitetura' });
  tusab.sincronizar();
  const painel = new Painel(tusab);
  const servidor = criarServidor(tusab, { painel });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await servidor.connect(b);
  const cliente = new Client({ name: 'teste', version: '1' });
  await cliente.connect(a);
  const chamar = async (name, args) => {
    const r = await cliente.callTool({ name, arguments: args });
    return { erro: r.isError === true, texto: r.content[0].text };
  };
  const fechar = async () => { await cliente.close(); painel.fechar(); tusab.fechar(); };
  return { raiz, tusab, chamar, fechar };
}

test('nota do usuário guardada pela IA volta no tusab_buscar, marcada como nota (não como fonte)', async () => {
  const { raiz, chamar, fechar } = await conectar();
  try {
    const salvo = await chamar('tusab_salvar_nota', {
      projeto: 'Arquitetura', tipo: 'decisao', titulo: 'Por que escolhemos SQLite',
      texto: 'Decidimos usar SQLite porque a base fica num arquivo só, sem servidor para instalar. Revisar se passar de 10 GB.',
      fontes: ['Bancos embutidos'],
    });
    assert.equal(salvo.erro, false, salvo.texto);
    const id = salvo.texto.match(/nota_id (\S+)/)[1];
    const arquivo = path.join(raiz, 'data', 'neural', 'Arquitetura', 'notas', `${id}.md`);
    assert.ok(fs.existsSync(arquivo), 'a nota é um arquivo Markdown na pasta do projeto');
    assert.match(fs.readFileSync(arquivo, 'utf8'), /^---\ntitulo: "Por que escolhemos SQLite"\ntipo: decisao\n/);

    const busca = await chamar('tusab_buscar', { consulta: 'SQLite servidor arquivo', projeto: 'Arquitetura' });
    assert.match(busca.texto, /Por que escolhemos SQLite/);
    assert.match(busca.texto, /📝 Nota do próprio usuário \(decisão\)/, 'a IA precisa saber que é opinião do usuário');
    assert.match(busca.texto, new RegExp(`nota_id ${id}`), 'a IA recebe o id para corrigir ou substituir a nota');
    // A fonte externa continua sem o rótulo de nota.
    const blocoFonte = busca.texto.split('\n\n---\n\n').find((b) => b.includes('Bancos embutidos ('));
    assert.ok(blocoFonte && !blocoFonte.includes('📝'), 'fonte externa não ganha o rótulo de nota');

    const projetos = await chamar('tusab_listar_projetos', {});
    assert.match(projetos.texto, /1 nota\(s\) do usuário/);
  } finally {
    await fechar();
  }
});

test('material de estudo que a IA gerou (tusab_salvar_estudo) volta no tusab_buscar, marcado como gerado por IA', async () => {
  const { chamar, fechar } = await conectar();
  try {
    const r = await chamar('tusab_salvar_estudo', {
      projeto: 'Arquitetura', tipo: 'resumo', tema: 'bancos',
      conteudo: '## Resumo\nO paralelepípedo conceitual dos bancos embutidos: tudo num arquivo, zero administração.',
    });
    assert.equal(r.erro, false, r.texto);
    const busca = await chamar('tusab_buscar', { consulta: 'paralelepípedo conceitual', projeto: 'Arquitetura' });
    assert.match(busca.texto, /paralelepípedo conceitual/, 'antes de 08/12/2026 o material de estudo ficava fora da busca');
    assert.match(busca.texto, /🤖 Material de estudo gerado por IA \(resumo\)/);
  } finally {
    await fechar();
  }
});

test('mudar de ideia: a nota nova substitui a antiga, que continua na busca marcada como substituída', async () => {
  const { chamar, fechar } = await conectar();
  try {
    const antiga = await chamar('tusab_salvar_nota', { projeto: 'Arquitetura', titulo: 'Banco da base', texto: 'Vamos de PostgreSQL para a base local.' });
    const idAntiga = antiga.texto.match(/nota_id (\S+)/)[1];
    const nova = await chamar('tusab_salvar_nota', {
      projeto: 'Arquitetura', tipo: 'decisao', titulo: 'Banco da base (revisto)', substitui: idAntiga,
      texto: 'Trocamos PostgreSQL por SQLite: instalar um servidor no computador do usuário era pedir demais.',
    });
    assert.equal(nova.erro, false, nova.texto);
    const idNova = nova.texto.match(/nota_id (\S+)/)[1];
    assert.match(nova.texto, new RegExp(`A nota ${idAntiga} ficou marcada como substituída`));
    const busca = await chamar('tusab_buscar', { consulta: 'PostgreSQL', projeto: 'Arquitetura' });
    assert.match(busca.texto, new RegExp(`⚠ substituída pela nota ${idNova}`));

    // Corrigir a nota nova mantém o vínculo com a antiga e a data de criação.
    const corrigida = await chamar('tusab_salvar_nota', {
      projeto: 'Arquitetura', tipo: 'decisao', titulo: 'Banco da base (revisto)', nota_id: idNova,
      texto: 'Trocamos PostgreSQL por SQLite: nada de servidor para instalar no computador do usuário.',
    });
    assert.match(corrigida.texto, /atualizada/);
    assert.match(corrigida.texto, new RegExp(`nota_id ${idNova}`));
  } finally {
    await fechar();
  }
});

test('tusab_salvar_nota recusa projeto inexistente, nota vazia, tipo errado e id que tenta sair da pasta', async () => {
  const { chamar, fechar } = await conectar();
  try {
    assert.match((await chamar('tusab_salvar_nota', { projeto: 'NaoExiste', titulo: 'x', texto: 'y' })).texto, /não existe/);
    assert.equal((await chamar('tusab_salvar_nota', { projeto: 'Arquitetura', titulo: 'x', texto: '   ' })).erro, true);
    assert.equal((await chamar('tusab_salvar_nota', { projeto: 'Arquitetura', titulo: 'x', texto: 'y', tipo: 'fofoca' })).erro, true);
    const fora = await chamar('tusab_salvar_nota', { projeto: 'Arquitetura', titulo: 'x', texto: 'y', nota_id: '../../texts/segredo' });
    assert.equal(fora.erro, true);
    assert.match(fora.texto, /não encontrada/);
  } finally {
    await fechar();
  }
});

test('nota escrita à mão (Obsidian, sem cabeçalho) também entra na busca, com o título do "# título"', async () => {
  const { raiz, tusab, chamar, fechar } = await conectar();
  try {
    const pasta = path.join(raiz, 'data', 'neural', 'Arquitetura', 'notas', 'reunioes');
    fs.mkdirSync(pasta, { recursive: true });
    fs.writeFileSync(path.join(pasta, 'retro.md'), '# Retrospectiva de dezembro\n\nA lição: escrever o teste antes de corrigir o erro.\n');
    fs.writeFileSync(path.join(pasta, '_rascunho.md'), 'rascunho que não deve aparecer: retrospectiva');
    tusab.sincronizar();
    const busca = await chamar('tusab_buscar', { consulta: 'retrospectiva lição teste', projeto: 'Arquitetura' });
    assert.match(busca.texto, /Retrospectiva de dezembro/);
    assert.match(busca.texto, /📝 Nota do próprio usuário \(nota\)/);
    assert.doesNotMatch(busca.texto, /rascunho que não deve aparecer/);
  } finally {
    await fechar();
  }
});

test('formato da nota: cabeçalho YAML de ida e volta, com aspas e caracteres especiais', () => {
  const texto = escreverNota({
    titulo: 'Decisão: "SQLite" ou não?', tipo: 'decisao', criado_em: '2026-12-08T10:00', atualizado_em: '2026-12-08T11:00',
    fontes: ['Vídeo ▶ 12:30', 'true'], substitui: '20261201-090000-banco', corpo: '# Corpo\n\nTexto.',
  });
  const lida = lerNota(texto, 'x.md');
  assert.equal(lida.titulo, 'Decisão: "SQLite" ou não?');
  assert.equal(lida.tipo, 'decisao');
  assert.deepEqual(lida.fontes, ['Vídeo ▶ 12:30', 'true']);
  assert.equal(lida.substitui, '20261201-090000-banco');
  assert.equal(lida.atualizado_em, '2026-12-08T11:00');
  assert.equal(lida.corpo, '# Corpo\n\nTexto.');
  // Nota de outro programa, com CRLF e chaves desconhecidas: lida sem erro.
  const outra = lerNota('---\r\ntitle: Ideia solta\r\ntags:\r\n  - x\r\n---\r\nCorpo\r\n', 'y.md');
  assert.equal(outra.titulo, 'Ideia solta');
  assert.equal(outra.tipo, 'nota');
});

test('salvarNota: duas notas com o mesmo título no mesmo segundo não se sobrescrevem', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'tusab-notas-id-'));
  fs.mkdirSync(path.join(raiz, 'data', 'neural', 'P'), { recursive: true });
  const agora = new Date(2026, 11, 8, 10, 0, 0);
  const a = salvarNota(raiz, 'P', { titulo: 'Mesma', texto: 'um' }, agora);
  const b = salvarNota(raiz, 'P', { titulo: 'Mesma', texto: 'dois' }, agora);
  assert.ok(a.ok && b.ok);
  assert.notEqual(a.id, b.id);
  assert.equal(fs.readdirSync(path.join(raiz, 'data', 'neural', 'P', 'notas')).length, 2);
});

test('.tusab: notas e material de estudo só vão junto por escolha; quem recebe acha a nota na busca, marcada', async () => {
  const { exportarBaseCompartilhavel, importarBaseCompartilhavel } = await import('../src/nucleo/exportar.js');
  const { unzipSync } = await import('fflate');
  const { raiz, chamar, fechar } = await conectar();
  try {
    await chamar('tusab_salvar_nota', { projeto: 'Arquitetura', tipo: 'licao', titulo: 'Lição do índice', texto: 'Índice reconstruível poupa migração: basta refazer a partir dos arquivos.' });
    await chamar('tusab_salvar_estudo', { projeto: 'Arquitetura', tipo: 'resumo', conteudo: 'Resumo sobre bancos embutidos.' });

    const semNotas = Object.keys(unzipSync(new Uint8Array((await exportarBaseCompartilhavel(raiz, 'Arquitetura')).corpo)));
    assert.ok(!semNotas.some((n) => /\/(notas|estudo)\//.test(n)), `sem a escolha, nada pessoal vai junto: ${semNotas.join(', ')}`);

    const pacote = await exportarBaseCompartilhavel(raiz, 'Arquitetura', { comNotas: true });
    const comNotas = Object.keys(unzipSync(new Uint8Array(pacote.corpo)));
    assert.ok(comNotas.some((n) => n.startsWith('neural/Arquitetura/notas/') && n.endsWith('.md')), comNotas.join(', '));
    assert.ok(comNotas.some((n) => n.startsWith('neural/Arquitetura/estudo/')), comNotas.join(', '));

    const raizB = fs.mkdtempSync(path.join(os.tmpdir(), 'tusab-notas-b-'));
    const imp = importarBaseCompartilhavel(raizB, { nome: 'Arquitetura.tusab', bytes: pacote.corpo });
    assert.equal(imp.ok, true, JSON.stringify(imp));
    const tusabB = await Tusab.abrir(raizB);
    try {
      const achados = await tusabB.buscar('índice reconstruível migração', [], { projeto: 'Arquitetura' });
      const nota = achados.find((a) => a.titulo === 'Lição do índice');
      assert.ok(nota, 'a nota recebida entra na busca de quem importou');
      assert.equal(nota.tipo, 'nota');
      assert.equal(nota.categoria, 'licao');
    } finally {
      tusabB.fechar();
    }
  } finally {
    await fechar();
  }
});
