// Copyright (c) 2026 CriAugu — CNPJ 65.131.075/0001-57
// Livros integrais em domínio público do Project Gutenberg, sem chave. Até 10 livros por busca.
//
// A regra do Gutenberg para robôs diz que o site www.gutenberg.org é só para pessoas; programas usam o catálogo
// em formato de máquina e os espelhos (https://www.gutenberg.org/policy/robot_access.html, conferida em
// 02/12/2026). Por isso o Tusab baixa o catálogo do espelho da própria fundação (PGLAF) no máximo uma vez por
// semana, busca nele no computador e baixa o .txt de cada livro do mesmo espelho. Nenhum pedido vai a
// www.gutenberg.org (há teste); o endereço de lá só aparece como link de origem para a pessoa abrir.

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {
  HEADERS_TUSABBOT, colapsarEspacos, executarBuscaGenerica, fatiar, obter, pastaDocumentos, resultadoVazio,
  MAX_RESULTADOS_PERMITIDO,
} from './_base.js';
import { normalizar, palavrasSignificativas, radical } from './_termos_busca.js';
import { caminhos, escreverAtomico } from '../nucleo/caminhos.js';
import { analisarCsv } from '../nucleo/gestao.js';

export const FONTE_META = {
  "id": "gutenberg",
  "nome": "Project Gutenberg",
  "area": "patrimonio",
  "descricao": "Livros integrais em domínio público — texto completo de cada obra (até 10 por busca).",
  "requer_auth": false,
  "suporta_data": false,
  "suporta_autor": false
};

export const ESPELHO = 'https://gutenberg.pglaf.org';
const CATALOGO_URL = `${ESPELHO}/cache/epub/feeds/pg_catalog.csv.gz`;
const CATALOGO_VALIDADE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_LIVROS_POR_BUSCA = 10;
const THROTTLE_SEGUNDOS = 2.0;
const LIMITE_TEXTO_INTEGRAL = 200_000;

const RE_INICIO = /^\*{3}\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*$/im;
const RE_FIM = /^\*{3}\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*$/im;

/** Corta o cabeçalho (antes de *** START ...) e o rodapé de licença (a partir de *** END ...). */
export function removerLicencaGutenberg(texto) {
  let t = texto.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const inicio = RE_INICIO.exec(t);
  if (inicio) t = t.slice(inicio.index + inicio[0].length);
  const fim = RE_FIM.exec(t);
  if (fim) t = t.slice(0, fim.index);
  return t.trim();
}

/**
 * Livros de texto do catálogo (pg_catalog.csv) que têm todas as palavras da busca no título, autor, assuntos ou
 * estantes: [{id, titulo, autor}], primeiro os que casam no título e no autor.
 */
export function livrosDoCatalogo(csv, query) {
  const [cabecalho = [], ...linhas] = analisarCsv(csv);
  const col = Object.fromEntries(cabecalho.map((nome, i) => [nome, i]));
  let palavras = palavrasSignificativas(query, 3);
  if (!palavras.length) palavras = palavrasSignificativas(query, 1);
  if (!palavras.length) return [];
  // Cada palavra precisa começar uma palavra do catálogo: "Assis" não casa mais o meio de "Passions".
  const padroes = palavras.map((p) => new RegExp(`(?<![\\p{L}\\p{N}])${radical(p)}`, 'u'));
  const achados = [];
  for (const l of linhas) {
    if (l[col.Type] !== 'Text') continue; // áudio e imagens não têm .txt
    const titulo = normalizar(l[col.Title]);
    const autor = normalizar(l[col.Authors]);
    const tudo = `${titulo} ${autor} ${normalizar(l[col.Subjects])} ${normalizar(l[col.Bookshelves])}`;
    if (!padroes.every((re) => re.test(tudo))) continue;
    const pontos = padroes.reduce((s, re) => s + (re.test(titulo) ? 3 : 0) + (re.test(autor) ? 2 : 0), 0);
    achados.push({ id: l[col['Text#']], titulo: colapsarEspacos(l[col.Title] || '') || 'Sem título', autor: colapsarEspacos(l[col.Authors] || ''), pontos });
  }
  achados.sort((a, b) => b.pontos - a.pontos || Number(a.id) - Number(b.id));
  return achados.map(({ id, titulo, autor }) => ({ id, titulo, autor }));
}

/** Texto do catálogo: a cópia guardada se tiver menos de uma semana; senão baixa de novo (ou fica com a velha). */
async function lerCatalogo(raiz) {
  const arquivo = path.join(caminhos(raiz).temp, 'gutenberg_catalogo.csv.gz');
  let idade = Infinity;
  try { idade = Date.now() - fs.statSync(arquivo).mtimeMs; } catch { /* ainda não baixado */ }
  if (idade >= CATALOGO_VALIDADE_MS) {
    try {
      const r = await obter(CATALOGO_URL, { headers: HEADERS_TUSABBOT, timeout: [10, 290] }); // o espelho é lento daqui: 5,6 MB em até 2 min
      r.raise_for_status();
      const bruto = r.conteudo;
      const csv = bruto[0] === 0x1f && bruto[1] === 0x8b ? zlib.gunzipSync(bruto) : bruto;
      if (!csv.subarray(0, 5).toString('utf8').startsWith('Text#')) {
        throw new Error('a resposta não é o catálogo (bloqueio ou manutenção no espelho)');
      }
      escreverAtomico(arquivo, csv === bruto ? zlib.gzipSync(csv) : bruto);
    } catch (e) {
      if (idade === Infinity) throw new Error(`${FONTE_META.nome}: não foi possível baixar o catálogo (${e.message})`);
      // Sem rede ou espelho fora do ar: a cópia antiga ainda serve para achar livros.
    }
  }
  return zlib.gunzipSync(fs.readFileSync(arquivo)).toString('utf8');
}

export async function buscar({ query, max_resultados, projeto_nome, evento_cancelar, dispatch_event, raiz }) {
  const n = Math.trunc(Number(max_resultados));
  const max = Math.max(1, Math.min(Number.isFinite(n) ? n : 1, MAX_RESULTADOS_PERMITIDO, MAX_LIVROS_POR_BUSCA));
  const docDir = pastaDocumentos(raiz, projeto_nome);

  const livros = livrosDoCatalogo(await lerCatalogo(raiz), query).slice(0, max);
  if (!livros.length) return resultadoVazio();

  const extrair = async (livro) => {
    const r = await obter(`${ESPELHO}/cache/epub/${livro.id}/pg${livro.id}.txt`, {
      headers: HEADERS_TUSABBOT, timeout: [10, 60],
    });
    if (r.status === 404) return null; // livro sem versão .txt
    r.raise_for_status();
    let corpo = removerLicencaGutenberg(r.textoUtf8);
    if (!corpo) return null;
    corpo = fatiar(corpo, 0, LIMITE_TEXTO_INTEGRAL);
    const texto = (livro.autor ? `Autor: ${livro.autor}\n\n` : '') + corpo;
    return { titulo: livro.titulo, texto, url_origem: `https://www.gutenberg.org/ebooks/${livro.id}` };
  };

  return executarBuscaGenerica(livros, extrair, 'gutenberg', docDir, { evento_cancelar, dispatch_event, throttle: THROTTLE_SEGUNDOS });
}
