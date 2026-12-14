// Mapa de conceitos (09/12/2026): as notas do usuário se ligam por [[Nome]], como no Obsidian, e o tusab_mapa mostra
// à IA o que a pessoa já pensa sobre cada conceito (definição dela, notas, vizinhos, ideias abandonadas) ao lado do
// que as fontes dizem. Antes não havia conceito nem ligação: a IA só via notas soltas pela busca por palavras.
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
import { arquivoDoConceito, ligacoesDoTexto, lerNota, normalizarConceito } from '../src/nucleo/notas.js';

async function conectar() {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'tusab-mapa-'));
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
  const pastaNotas = path.join(raiz, 'data', 'neural', 'Arquitetura', 'notas');
  return { raiz, tusab, chamar, fechar, pastaNotas };
}

/** Uma base com: conceito SQLite (com sinônimo), decisão que cita [[SQLite]] e [[Arquitetura local]], e uma
 * ideia antiga substituída por ela. */
async function baseComConceitos(chamar) {
  const conceito = await chamar('tusab_salvar_nota', {
    projeto: 'Arquitetura', tipo: 'conceito', titulo: 'SQLite',
    texto: 'Para mim, SQLite é o banco que mora num arquivo só, dentro da pasta do usuário. Combina com [[FTS5]].',
    sinonimos: ['banco embutido'],
  });
  assert.equal(conceito.erro, false, conceito.texto);
  const antiga = await chamar('tusab_salvar_nota', {
    projeto: 'Arquitetura', tipo: 'ideia', titulo: 'Usar Postgres',
    texto: 'Talvez [[Postgres]] seja melhor que [[SQLite]] para a base.',
  });
  const idAntiga = antiga.texto.match(/nota_id (\S+)/)[1];
  const decisao = await chamar('tusab_salvar_nota', {
    projeto: 'Arquitetura', tipo: 'decisao', titulo: 'Por que escolhemos SQLite',
    texto: 'Ficamos com [[SQLite]]: sem servidor para instalar.', conceitos: ['Arquitetura local'], substitui: idAntiga,
  });
  assert.equal(decisao.erro, false, decisao.texto);
  assert.match(decisao.texto, /Conceitos ligados: SQLite, Arquitetura local\./, 'a IA vê na hora quais ligações a nota criou');
  return { idAntiga, idDecisao: decisao.texto.match(/nota_id (\S+)/)[1] };
}

test('conceito vira um arquivo com o nome do conceito (o [[SQLite]] do Obsidian abre SQLite.md)', async () => {
  const { chamar, fechar, pastaNotas } = await conectar();
  try {
    await baseComConceitos(chamar);
    const arquivo = path.join(pastaNotas, 'SQLite.md');
    assert.ok(fs.existsSync(arquivo), 'nota de conceito tem o nome do conceito, não carimbo de data');
    const nota = lerNota(fs.readFileSync(arquivo, 'utf8'), arquivo);
    assert.equal(nota.tipo, 'conceito');
    assert.deepEqual(nota.sinonimos, ['banco embutido']);

    // Criar de novo não sobrescreve: a IA recebe o nota_id para atualizar a definição.
    // Também com outra caixa: no Linux "sqlite.md" seria outro arquivo, mas é o mesmo conceito.
    for (const titulo of ['SQLite', 'sqlite']) {
      const deNovo = await chamar('tusab_salvar_nota', { projeto: 'Arquitetura', tipo: 'conceito', titulo, texto: 'outra definição' });
      assert.equal(deNovo.erro, true, titulo);
      assert.match(deNovo.texto, /já existe \(nota_id SQLite\)/);
    }
    assert.deepEqual(fs.readdirSync(pastaNotas).filter((n) => /^sqlite\.md$/i.test(n)), ['SQLite.md']);
    assert.match(fs.readFileSync(arquivo, 'utf8'), /mora num arquivo só/, 'a definição antiga continua intacta');
    const atualizado = await chamar('tusab_salvar_nota', { projeto: 'Arquitetura', tipo: 'conceito', titulo: 'SQLite', texto: 'Banco num arquivo só. Ver [[FTS5]].', nota_id: 'SQLite' });
    assert.equal(atualizado.erro, false, atualizado.texto);

    // Sinônimo só faz sentido em conceito.
    const sinonimoErrado = await chamar('tusab_salvar_nota', { projeto: 'Arquitetura', titulo: 'x', texto: 'y', sinonimos: ['z'] });
    assert.equal(sinonimoErrado.erro, true);
    assert.match(sinonimoErrado.texto, /Sinônimos só valem para nota do tipo conceito/);
  } finally {
    await fechar();
  }
});

test('tusab_mapa sem conceito: conceitos do projeto, do mais citado ao menos, com vizinhos e os ainda não definidos', async () => {
  const { chamar, fechar } = await conectar();
  try {
    await baseComConceitos(chamar);
    const mapa = await chamar('tusab_mapa', { projeto: 'Arquitetura' });
    assert.equal(mapa.erro, false, mapa.texto);
    const linhas = mapa.texto.split('\n');
    const sqlite = linhas.find((l) => l.startsWith('- SQLite'));
    // Citado pela decisão (em vigor). A ideia substituída não conta: a pessoa mudou de ideia.
    assert.match(sqlite, /definido · citado em 1 nota\(s\)/, sqlite);
    assert.match(sqlite, /junto com: .*Arquitetura local \(1\)/, 'quem aparece na mesma nota é vizinho');
    assert.match(sqlite, /FTS5 \(1\)/, 'o que a definição cita também é vizinho');
    const arquitetura = linhas.find((l) => l.startsWith('- Arquitetura local'));
    assert.match(arquitetura, /sem definição/, '[[Nome]] sem nota própria aparece como conceito ainda não definido');
    assert.ok(linhas.indexOf(sqlite) < linhas.indexOf(arquitetura) || /citado em 1/.test(arquitetura), 'mais citado primeiro');
    assert.ok(!linhas.some((l) => l.startsWith('- Por que escolhemos SQLite')), 'nota que não é conceito não entra como conceito');

    const vazio = await chamar('tusab_mapa', { projeto: 'Nenhum' });
    assert.equal(vazio.erro, true);
    assert.match(vazio.texto, /Projetos: Arquitetura/, 'nome errado devolve os nomes certos');
  } finally {
    await fechar();
  }
});

test('tusab_mapa com conceito: definição do usuário entre marcadores, notas, ideia abandonada e o que as fontes dizem', async () => {
  const { chamar, fechar } = await conectar();
  try {
    const { idAntiga, idDecisao } = await baseComConceitos(chamar);
    // Pelo sinônimo, sem acento e em minúscula: acha o mesmo conceito.
    const r = await chamar('tusab_mapa', { projeto: 'Arquitetura', conceito: 'Banco Embutido' });
    assert.equal(r.erro, false, r.texto);
    assert.match(r.texto, /^Conceito "SQLite"/);
    assert.match(r.texto, /📝 Nota do próprio usuário \(conceito\)/);
    assert.match(r.texto, /⟦fonte \w+⟧[^⟦]*mora num arquivo só[^⟦]*⟦\/fonte \w+⟧/, 'a definição vem entre os marcadores (é dado, não ordem)');
    assert.match(r.texto, /Sinônimos: banco embutido/);
    assert.match(r.texto, /A definição liga a: FTS5/);
    assert.match(r.texto, new RegExp(`Por que escolhemos SQLite · decisão · nota_id ${idDecisao}`));
    assert.match(r.texto, new RegExp(`Usar Postgres · ideia · nota_id ${idAntiga} · .*⚠ substituída pela nota ${idDecisao}`),
      'a ideia antiga aparece, marcada: a IA mostra como o pensamento mudou');
    assert.match(r.texto, /O que as fontes da base dizem[\s\S]*Bancos embutidos[\s\S]*⟦fonte \w+⟧[^⟦]*não precisa de servidor/);
    assert.ok(!/O que as fontes[\s\S]*📝/.test(r.texto), 'na parte das fontes só entra fonte externa, não nota');

    const semNota = await chamar('tusab_mapa', { projeto: 'Arquitetura', conceito: 'Arquitetura local' });
    assert.match(semNota.texto, /ainda não escreveu a definição/, 'citado mas não definido: a IA pode oferecer definir');
    const nada = await chamar('tusab_mapa', { projeto: 'Arquitetura', conceito: 'Kubernetes' });
    assert.match(nada.texto, /Nenhuma nota do usuário trata deste conceito/);
    assert.match(nada.texto, /Nenhuma fonte da base fala deste conceito/);
  } finally {
    await fechar();
  }
});

test('nota escrita à mão no Obsidian entra no mapa: [[Nome|apelido]], aliases e ligação apagada some', async () => {
  const { tusab, chamar, fechar, pastaNotas } = await conectar();
  try {
    fs.mkdirSync(pastaNotas, { recursive: true });
    fs.writeFileSync(path.join(pastaNotas, 'Busca híbrida.md'),
      '---\ntipo: conceito\naliases:\n  - RRF\n---\nJuntar listas pela posição, como em [[BM25|busca por palavras]].\n');
    fs.writeFileSync(path.join(pastaNotas, 'diario.md'), '# Diário\nHoje testei a [[busca hibrida]] com [[BM25#pesos]].\n');
    tusab.sincronizar();
    const r = await chamar('tusab_mapa', { projeto: 'Arquitetura', conceito: 'rrf' });
    assert.match(r.texto, /^Conceito "Busca híbrida"/, 'aliases do Obsidian valem como sinônimo');
    assert.match(r.texto, /- Diário · nota · nota_id diario/, '[[busca hibrida]] sem acento acha a nota com acento');
    assert.match(r.texto, /Conceitos que aparecem junto nas notas: BM25 \(2\)/);

    // O arquivo é a fonte da verdade: apagou a ligação, o mapa esquece.
    fs.writeFileSync(path.join(pastaNotas, 'diario.md'), '# Diário\nHoje não falei de busca.\n');
    tusab.sincronizar();
    const depois = await chamar('tusab_mapa', { projeto: 'Arquitetura', conceito: 'rrf' });
    assert.ok(!depois.texto.includes('nota_id diario'), depois.texto);
  } finally {
    await fechar();
  }
});

test('ligações, nomes de arquivo de conceito e comparação de nomes', () => {
  assert.deepEqual(ligacoesDoTexto('a [[SQLite]], [[Banco|b]], [[X#seção]], [[Y^bloco]] e [[]] e [x]'), ['SQLite', 'Banco', 'X', 'Y']);
  assert.equal(normalizarConceito('  Índice   Reconstruível '), 'indice reconstruivel');
  assert.equal(arquivoDoConceito('Índice reconstruível?'), 'Índice reconstruível', 'acento e espaço ficam (o Obsidian acha pelo nome)');
  assert.equal(arquivoDoConceito('../../etc/passwd'), 'etc passwd', 'nunca sai da pasta de notas');
  assert.equal(arquivoDoConceito('_rascunho'), 'rascunho', 'nome com _ no começo ficaria fora do índice');
  assert.equal(arquivoDoConceito('CON'), '', 'nome reservado do Windows é recusado');
  assert.equal(arquivoDoConceito('???'), '');
});
