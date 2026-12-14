// Regras do projeto que antes eram só texto (CLAUDE.md, pareceres) e agora são conferidas pela máquina.
// Princípio: quando uma IA (ou uma pessoa) erra duas vezes a mesma coisa, a correção entra aqui como
// conferência, não como mais uma frase nas instruções. Cada falha diz o arquivo, a linha e como corrigir
// a causa. Proposta: Documentação do Produto › "Tusab — Regras Conferidas pela Máquina (2026-12-01)".
import './_ambiente.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { todasAsChaves } from './chaves-i18n.js';
import en from '../src/nucleo/textos/en.js';
import es from '../src/nucleo/textos/es.js';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(AQUI, '../src');
const REPO = path.resolve(AQUI, '../..');

const arquivosJs = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name);
  return e.isDirectory() ? arquivosJs(p) : e.name.endsWith('.js') ? [p] : [];
});
const rel = (p) => path.relative(SRC, p).split(path.sep).join('/');
const linhaDe = (texto, indice) => texto.slice(0, indice).split('\n').length;
const lista = (itens) => `\n  - ${itens.join('\n  - ')}\n`;

// ── 1. O stdout é do protocolo MCP ───────────────────────────────────────────
// Só dois arquivos podem escrever no stdout: o index.js (que desvia o console para o stderr antes de
// carregar o resto) e o cli.js (linha de comando, sem IA do outro lado).
const PODEM_ESCREVER_NO_STDOUT = new Set(['index.js', 'cli.js']);

test('stdout: nada de console.log, console.info, console.debug ou process.stdout no servidor', () => {
  const achados = [];
  for (const arq of arquivosJs(SRC)) {
    if (PODEM_ESCREVER_NO_STDOUT.has(rel(arq))) continue;
    const codigo = fs.readFileSync(arq, 'utf8');
    for (const m of codigo.matchAll(/\bconsole\.(log|info|debug)\s*\(|\bprocess\.stdout\b/g)) {
      achados.push(`${rel(arq)}:${linhaDe(codigo, m.index)}  ${m[0]}`);
    }
  }
  assert.equal(achados.length, 0,
    `O stdout é o canal do protocolo MCP: qualquer texto ali quebra a conversa com a IA.${lista(achados)}` +
    'Como corrigir: use process.stderr.write(...) ou o registro do motor (motor.log). Não acrescente o arquivo à lista de exceções.');
});

// ── 2. Comentário de linha com barra-asterisco ───────────────────────────────
// O coletor de frases (chaves-i18n.js) apaga os comentários de bloco antes dos de linha. Uma
// barra-asterisco dentro de um comentário de linha abre um "bloco" que vai até o próximo
// asterisco-barra do arquivo: todo o código no meio some da conferência de idiomas, sem aviso.
test('comentário de linha não abre comentário de bloco (o coletor de frases perderia código)', () => {
  const achados = [];
  for (const arq of arquivosJs(SRC)) {
    const codigo = fs.readFileSync(arq, 'utf8');
    for (const m of codigo.matchAll(/\/\*[\s\S]*?\*\//g)) {
      const inicioDaLinha = codigo.lastIndexOf('\n', m.index) + 1;
      const antes = codigo.slice(inicioDaLinha, m.index);
      const dentroDeComentarioDeLinha = /(^|[^:'"`\\])\/\//.test(antes);
      const linhasEngolidas = m[0].split('\n').length - 1;
      if (dentroDeComentarioDeLinha && linhasEngolidas > 0) {
        achados.push(`${rel(arq)}:${linhaDe(codigo, m.index)}  esconde ${linhasEngolidas} linha(s) do teste de idiomas`);
      }
    }
  }
  assert.equal(achados.length, 0,
    `Comentário de linha com barra-asterisco.${lista(achados)}` +
    'Como corrigir: reescreva o comentário sem a barra seguida de asterisco (ex.: "/api/…" no lugar de "/api/" + "*").');
});

// ── 3. Nome do produto ───────────────────────────────────────────────────────
// Parecer de Nomenclatura (23/11/2026): o Tusab é um "conector local". "Plugin" e "extensão" não
// são nome do produto em nenhuma frase que o usuário ou a IA dele leem.
// "Extensão" continua valendo para extensão de arquivo e para a tela Extensões do Claude Desktop:
// cada uso legítimo entra aqui, de propósito, com a frase inteira.
const EXTENSAO_PERMITIDA = new Set([
  'sem extensão',
  'Arquivo deve ter extensão .tusab',
]);

test('nome do produto: nenhuma frase para o usuário chama o Tusab de plugin ou extensão', () => {
  const achados = [];
  const frases = todasAsChaves();
  for (const frase of frases) {
    const traducoes = [['pt', frase], ['en', en[frase]], ['es', es[frase]]].filter(([, v]) => typeof v === 'string');
    for (const [idioma, textoDaFrase] of traducoes) {
      if (/\bplug-?in\b/i.test(textoDaFrase)) achados.push(`[${idioma}] "${textoDaFrase}"  → contém "plugin"`);
    }
    if (/extens[aãoõ]/i.test(frase) && !EXTENSAO_PERMITIDA.has(frase)) achados.push(`[pt] "${frase}"  → "extensão" fora da lista de usos permitidos`);
  }
  assert.equal(achados.length, 0,
    `Frases que o usuário lê usando o nome errado do produto.${lista(achados)}` +
    'Como corrigir: diga "Tusab" ou "conector local" (en: "local connector"; es: "conector local"), na frase e nas traduções em textos/en.js e textos/es.js. ' +
    'Se "extensão" for mesmo extensão de arquivo ou a tela Extensões do Claude Desktop, acrescente a frase a EXTENSAO_PERMITIDA.');
});

// ── 4. Repositório público ───────────────────────────────────────────────────
// Instruções de IA, planejamento interno, segredos e certificados não entram no Git.
const NUNCA_NO_GIT = [
  [/(^|\/)CLAUDE\.md$/i, 'instruções de IA'],
  [/(^|\/)AGENTS\.md$/i, 'instruções de IA'],
  [/(^|\/)\.claude\//, 'instruções de IA'],
  [/(^|\/)\.planning\//, 'planejamento interno'],
  [/^Documentação do Produto\//, 'documentação interna'],
  [/(^|\/)credentials\.json$/, 'credenciais'],
  [/\.(p12|pfx|pem|key|cer|csr|certSigningRequest|mobileprovision)$/i, 'certificado ou chave'],
];

// Um arquivo .env só entra no Git se for configuração de build, sem segredo: cada variável permitida
// está nesta lista, de propósito (hoje, só o modo de compilação da tela).
const VARIAVEIS_ENV_PUBLICAS = new Set(['VITE_TUSAB_MODO']);

test('repositório público: instruções de IA, segredos e certificados não estão no Git', (t) => {
  let rastreados;
  try {
    rastreados = execFileSync('git', ['-c', 'core.quotepath=false', 'ls-files'], { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      .split('\n').filter(Boolean);
  } catch {
    t.skip('fora de um repositório Git (pacote instalado): nada a conferir');
    return;
  }
  const achados = [];
  for (const arquivo of rastreados) {
    for (const [padrao, oQue] of NUNCA_NO_GIT) if (padrao.test(arquivo)) achados.push(`${arquivo}  (${oQue})`);
    if (/(^|\/)\.env(\.|$)/.test(arquivo)) {
      const variaveis = fs.readFileSync(path.join(REPO, arquivo), 'utf8').split(/\r?\n/)
        .map((linha) => linha.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/)?.[1]).filter(Boolean);
      for (const v of variaveis) if (!VARIAVEIS_ENV_PUBLICAS.has(v)) achados.push(`${arquivo}  (variável ${v} fora da lista de variáveis públicas)`);
    }
  }
  assert.equal(achados.length, 0,
    `Arquivos que não podem estar no repositório público.${lista(achados)}` +
    'Como corrigir: "git rm --cached <arquivo>" e inclua o caminho no .gitignore. Se for segredo, troque o segredo: o histórico do Git guarda a versão antiga.');
});

// ── 5. O Tusab sempre se identifica nas fontes públicas ─────────────────────────
// Até 02/12/2026, TCU, Câmara (discursos) e IBGE recebiam um User-Agent de navegador para passar pelo
// bloqueio dos sites. Isso é se passar por outra coisa para contornar uma barreira técnica, e os três
// aceitam o Tusab identificado. O cabeçalho de navegador foi apagado; esta conferência impede a volta.

test('regra 5: nenhuma fonte pública se passa por navegador', () => {
  const achados = [];
  for (const arquivo of arquivosJs(SRC)) {
    const texto = fs.readFileSync(arquivo, 'utf8');
    for (const m of texto.matchAll(/Mozilla\/\d|AppleWebKit\/|Chrome\/\d+\.\d|Safari\/\d/g)) {
      achados.push(`src/${rel(arquivo)}:${linhaDe(texto, m.index)}  (${m[0]})`);
    }
  }
  assert.equal(achados.length, 0,
    `User-Agent de navegador no código.${lista(achados)}` +
    'Como corrigir: use HEADERS_TUSABBOT ou deixe o padrão de obter() (USER_AGENT_PADRAO, em src/fontes/_base.js). ' +
    'Se a fonte recusar os dois, tire a fonte do registro e relate ao Augusto: não contorne o bloqueio.');
});
