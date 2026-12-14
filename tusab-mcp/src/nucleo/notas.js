// Copyright (c) 2026 CriAugu — CNPJ 65.131.075/0001-57
// Notas do usuário: o que a PESSOA pensa (conclusão, decisão, lição, ideia, pergunta em aberto, conceito), escrito
// pela IA dela a pedido dela e guardado neste computador. As fontes são o que outros disseram; a nota é o que a pessoa
// tirou disso. A busca devolve as duas, marcadas de jeitos diferentes, para a IA nunca citar opinião como fonte.
//
//   data/neural/{projeto}/notas/{AAAAMMDD-HHMMSS}-{titulo}.md      nota comum (decisão, lição...)
//   data/neural/{projeto}/notas/{Nome do conceito}.md              conceito: o nome do arquivo é o do conceito
//
// Markdown com cabeçalho YAML (o mesmo das notas do Obsidian e do Foam: a pasta abre num desses programas):
//
//   ---
//   titulo: "Por que escolhemos SQLite"
//   tipo: decisao
//   criado_em: 2026-12-08T10:15
//   atualizado_em: 2026-12-08T10:15
//   conceitos:
//     - "Arquitetura local"
//   sinonimos:                      (só em conceito: outros nomes que acham o mesmo conceito)
//     - "banco embutido"
//   fontes:
//     - "Vídeo X ▶ 12:30"
//   substitui: 20261201-090000-escolha-do-banco
//   substituida_por: 20261210-180000-banco-revisto
//   ---
//   Escolhemos [[SQLite]] porque...
//
// Mapa de conceitos: o conceito é uma nota e a ligação é o [[Nome]] no texto (ou a lista conceitos do cabeçalho),
// como no Obsidian: o grafo dele desenha o mesmo mapa que a IA vê pelo tusab_mapa. Por isso a nota de conceito
// tem o nome do arquivo igual ao do conceito ([[SQLite]] abre SQLite.md).
//
// O arquivo é a fonte da verdade: o índice (indice.js) lê a pasta e se refaz a partir dela. A pessoa pode criar ou
// editar notas à mão (com ou sem cabeçalho); sem cabeçalho, o título é o primeiro "# título" ou o nome do arquivo.
// O id da nota é o nome do arquivo sem ".md".
//
// substitui / substituida_por: quando a pessoa muda de ideia, a nota nova aponta para a antiga e a antiga ganha o
// aviso "substituída por". A antiga não é apagada (o histórico de como o pensamento mudou também é conhecimento).

import fs from 'node:fs';
import path from 'node:path';
import { caminhos, dentroDe, escreverAtomico, sanitizarNome } from './caminhos.js';
import { segmentoSeguro } from './exportar.js';
import { t } from './idioma.js';

export const TIPOS_NOTA = ['nota', 'decisao', 'licao', 'ideia', 'pergunta', 'conceito'];
export const LIMITES_NOTA = Object.freeze({ titulo: 150, texto: 30_000, fontes: 50, fonte: 300, conceitos: 30, conceito: 100, sinonimos: 20 });

const p2 = (n) => String(n).padStart(2, '0');
const carimbo = (d) => `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
const isoMinuto = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`;

/** "Por que escolhemos SQLite?" → "por-que-escolhemos-sqlite" (sem acento: o nome do arquivo vale em todo sistema). */
function trechoDoNome(titulo) {
  return String(titulo).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50).replace(/-+$/, '') || 'nota';
}

/**
 * Nome do conceito → nome de arquivo (sem ".md"), mantendo acento e espaço para o [[Nome]] do Obsidian achar o
 * arquivo. Tira o que o Windows, o macOS ou o Obsidian não aceitam no nome; '' se não sobrar nada utilizável.
 */
export function arquivoDoConceito(nome) {
  const limpo = String(nome ?? '').replace(/[\x00-\x1f\x7f<>:"/\\|?*#^[\]]/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^[_. ]+/, '').replace(/[. ]+$/, '').slice(0, LIMITES_NOTA.conceito).trim();
  return segmentoSeguro(`${limpo}.md`) && segmentoSeguro(limpo) ? limpo : '';
}

/** Forma de comparar nomes de conceito: sem acento, sem diferença de maiúscula, espaços únicos. */
export function normalizarConceito(nome) {
  return String(nome ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** [[Nome]], [[Nome|apelido]], [[Nome#seção]] → "Nome" (ligações do texto, como no Obsidian). */
export function ligacoesDoTexto(texto) {
  const nomes = [];
  for (const m of String(texto ?? '').matchAll(/\[\[([^\]\n|#^]{1,200})(?:[#^][^\]\n|]*)?(?:\|[^\]\n]*)?\]\]/g)) {
    const nome = m[1].trim();
    if (nome) nomes.push(nome);
  }
  return nomes;
}

export function pastaNotas(raiz, projeto) {
  return path.join(caminhos(raiz).neural, projeto, 'notas');
}

// ── Formato do arquivo ───────────────────────────────────────────────────────

/** Valor do cabeçalho: texto entre aspas no padrão JSON (que o YAML também lê) ou palavra simples. */
function valorYaml(v) {
  return /^[\p{L}\p{N}_:.-]+$/u.test(v) && !/^(true|false|null|yes|no|~)$/i.test(v) ? v : JSON.stringify(v);
}

function lerValor(bruto) {
  const v = bruto.trim();
  if (v.startsWith('"')) { try { return String(JSON.parse(v)); } catch { return v.slice(1, v.endsWith('"') ? -1 : undefined); } }
  if (v.startsWith("'") && v.endsWith("'") && v.length > 1) return v.slice(1, -1).replace(/''/g, "'");
  return v;
}

export function escreverNota({ titulo, tipo, criado_em, atualizado_em, conceitos = [], sinonimos = [], fontes = [], substitui, substituida_por, corpo }) {
  const linhas = ['---', `titulo: ${valorYaml(titulo)}`, `tipo: ${tipo}`, `criado_em: ${criado_em}`, `atualizado_em: ${atualizado_em}`];
  const lista = (chave, valores) => { if (valores.length) linhas.push(`${chave}:`, ...valores.map((f) => `  - ${valorYaml(f)}`)); };
  lista('conceitos', conceitos);
  lista('sinonimos', sinonimos);
  lista('fontes', fontes);
  if (substitui) linhas.push(`substitui: ${substitui}`);
  if (substituida_por) linhas.push(`substituida_por: ${substituida_por}`);
  linhas.push('---', '');
  return `${linhas.join('\n')}${String(corpo).trim()}\n`;
}

/**
 * Lê uma nota (gravada pelo Tusab ou escrita à mão). Tolerante: cabeçalho ausente ou com chaves desconhecidas não
 * impede a leitura. Devolve { titulo, tipo, criado_em, atualizado_em, conceitos, sinonimos, fontes, substitui,
 * substituida_por, corpo, ligacoes } (ligacoes: os [[Nome]] do texto mais a lista conceitos, sem repetir).
 */
export function lerNota(conteudo, nomeArquivo = 'nota.md') {
  let texto = String(conteudo).replace(/^﻿/, '').replace(/\r\n/g, '\n');
  const meta = {};
  const cab = texto.match(/^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
  if (cab) {
    let lista = null;
    for (const linha of cab[1].split('\n')) {
      const item = linha.match(/^\s+-\s+(.*)$/);
      if (item && lista) { meta[lista].push(lerValor(item[1])); continue; }
      const par = linha.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
      if (!par) { lista = null; continue; }
      const [, chave, valor] = par;
      if (valor.trim() === '') { meta[chave] = []; lista = chave; } else { meta[chave] = lerValor(valor); lista = null; }
    }
    texto = texto.slice(cab[0].length);
  }
  const corpo = texto.trim();
  const nomeDoArquivo = path.basename(nomeArquivo, path.extname(nomeArquivo));
  const titulo = (typeof meta.titulo === 'string' && meta.titulo.trim())
    || (typeof meta.title === 'string' && meta.title.trim())
    || corpo.match(/^#\s+(.+)$/m)?.[1].trim()
    || nomeDoArquivo.replace(/^\d{8}-\d{6}-/, '').replace(/[-_]+/g, ' ');
  const comoTexto = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
  const comoLista = (v) => (Array.isArray(v) ? v.filter((f) => typeof f === 'string' && f.trim()).map((f) => f.trim()) : []);
  const conceitos = comoLista(meta.conceitos);
  const vistos = new Set();
  const ligacoes = [...ligacoesDoTexto(corpo), ...conceitos].filter((n) => {
    const k = normalizarConceito(n);
    if (!k || vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
  return {
    titulo,
    tipo: TIPOS_NOTA.includes(meta.tipo) ? meta.tipo : 'nota',
    criado_em: comoTexto(meta.criado_em),
    atualizado_em: comoTexto(meta.atualizado_em) || comoTexto(meta.criado_em),
    conceitos,
    // Obsidian chama os sinônimos de aliases.
    sinonimos: [...comoLista(meta.sinonimos), ...comoLista(meta.aliases)],
    fontes: comoLista(meta.fontes),
    substitui: comoTexto(meta.substitui),
    substituida_por: comoTexto(meta.substituida_por),
    corpo,
    ligacoes,
  };
}

/** id de nota aceito: um nome de arquivo seguro, sem "_" ou "." no começo (esses ficam fora do índice). */
function idValido(id) {
  return typeof id === 'string' && id.length <= 120 && !/^[_.]/.test(id) && segmentoSeguro(id) && segmentoSeguro(`${id}.md`);
}

/** Caminho da nota pelo id, ou null se o id for inválido, sair da pasta ou a nota não existir. */
function arquivoDaNota(raiz, projeto, id) {
  if (!idValido(id)) return null;
  const pasta = pastaNotas(raiz, projeto);
  const alvo = path.join(pasta, `${id}.md`);
  return dentroDe(pasta, alvo) && fs.existsSync(alvo) ? alvo : null;
}

/** Lista de textos curtos vinda da IA: limpa, sem repetir; null se passar dos limites. */
function listaCurta(valores, max, maxCada) {
  const vistos = new Set();
  const lista = (Array.isArray(valores) ? valores : []).map((f) => String(f ?? '').trim()).filter((f) => {
    if (!f || vistos.has(f)) return false;
    vistos.add(f);
    return true;
  });
  return lista.length > max || lista.some((f) => f.length > maxCada) ? null : lista;
}

// ── Gravação ─────────────────────────────────────────────────────────────────

/**
 * Guarda (ou reescreve) uma nota do usuário. Devolve { ok, id, titulo, projeto, arquivo, substituiu? } ou
 * { error: true, message } (mensagem pronta para a IA corrigir). Nada é gravado se a entrada for recusada.
 *
 * nota_id: reescreve essa nota (mantém criado_em e os vínculos de substituição).
 * substitui: id de uma nota antiga que esta nova substitui (a antiga ganha substituida_por).
 * conceitos: nomes de conceito ligados à nota (além dos [[Nome]] do texto).
 * sinonimos: só para tipo conceito; outros nomes que acham o mesmo conceito.
 */
export function salvarNota(raiz, projeto, { titulo, texto, tipo = 'nota', fontes = [], conceitos = [], sinonimos = [], nota_id = null, substitui = null } = {}, agora = new Date()) {
  const proj = sanitizarNome(String(projeto ?? '').trim().slice(0, 120), '');
  const pastaProj = proj ? path.join(caminhos(raiz).neural, proj) : null;
  if (!pastaProj || !fs.existsSync(pastaProj) || !fs.statSync(pastaProj).isDirectory()) {
    return { error: true, message: t('Projeto "{projeto}" não existe. Veja os nomes com tusab_listar_projetos.', { projeto: String(projeto ?? '') }) };
  }
  const tit = String(titulo ?? '').trim();
  if (!tit) return { error: true, message: t('A nota precisa de um titulo que diga do que ela trata.') };
  if (tit.length > LIMITES_NOTA.titulo) return { error: true, message: t('Título longo demais (máximo de {n} caracteres).', { n: LIMITES_NOTA.titulo }) };
  const corpo = String(texto ?? '').trim();
  if (!corpo) return { error: true, message: t('A nota está vazia: mande o texto em texto.') };
  if (corpo.length > LIMITES_NOTA.texto) return { error: true, message: t('Nota longa demais (máximo de {n} caracteres). Divida em notas menores.', { n: LIMITES_NOTA.texto }) };
  if (!TIPOS_NOTA.includes(tipo)) return { error: true, message: t('Tipo de nota inválido. Use: {lista}.', { lista: TIPOS_NOTA.join(', ') }) };
  const lista = listaCurta(fontes, LIMITES_NOTA.fontes, LIMITES_NOTA.fonte);
  if (!lista) {
    return { error: true, message: t('Fontes demais ou longas demais (até {n}, com até {m} caracteres cada).', { n: LIMITES_NOTA.fontes, m: LIMITES_NOTA.fonte }) };
  }
  const listaConceitos = listaCurta(conceitos, LIMITES_NOTA.conceitos, LIMITES_NOTA.conceito);
  const listaSinonimos = listaCurta(sinonimos, LIMITES_NOTA.sinonimos, LIMITES_NOTA.conceito);
  if (!listaConceitos || !listaSinonimos) {
    return { error: true, message: t('Conceitos ou sinônimos demais ou longos demais (até {n} conceitos e {s} sinônimos, com até {m} caracteres cada).', { n: LIMITES_NOTA.conceitos, s: LIMITES_NOTA.sinonimos, m: LIMITES_NOTA.conceito }) };
  }
  if (listaSinonimos.length && tipo !== 'conceito') return { error: true, message: t('Sinônimos só valem para nota do tipo conceito.') };

  let existente = null;
  if (nota_id) {
    const arq = arquivoDaNota(raiz, proj, nota_id);
    if (!arq) return { error: true, message: t('Nota "{id}" não encontrada no projeto {projeto}. Para criar uma nota nova, não mande nota_id.', { id: nota_id, projeto: proj }) };
    existente = { id: nota_id, arquivo: arq, ...lerNota(fs.readFileSync(arq, 'utf8'), arq) };
  }
  let antiga = null;
  if (substitui) {
    const arq = arquivoDaNota(raiz, proj, substitui);
    if (!arq) return { error: true, message: t('A nota a substituir, "{id}", não existe no projeto {projeto}.', { id: substitui, projeto: proj }) };
    if (substitui === nota_id) return { error: true, message: t('Uma nota não pode substituir a si mesma.') };
    antiga = { id: substitui, arquivo: arq, ...lerNota(fs.readFileSync(arq, 'utf8'), arq) };
  }

  const pasta = pastaNotas(raiz, proj);
  let id = existente?.id;
  if (!id && tipo === 'conceito') {
    // O arquivo tem o nome do conceito, para o [[Nome]] do Obsidian achar. Conceito que já existe: a IA atualiza.
    id = arquivoDoConceito(tit);
    if (!id) return { error: true, message: t('Nome de conceito sem letras ou números utilizáveis: "{titulo}".', { titulo: tit }) };
    // "sqlite" e "SQLite" são o mesmo conceito em todo sistema (no Linux seriam dois arquivos).
    let nomes = [];
    try { nomes = fs.readdirSync(pasta).filter((n) => n.endsWith('.md')); } catch { /* pasta ainda não existe */ }
    const igual = nomes.find((n) => normalizarConceito(n.slice(0, -3)) === normalizarConceito(id));
    if (igual) {
      const existente = igual.slice(0, -3);
      return { error: true, message: t('O conceito "{titulo}" já existe (nota_id {id}). Para mudar a definição, mande nota_id {id}.', { titulo: tit, id: existente }) };
    }
  }
  if (!id) {
    let quando = new Date(agora.getTime());
    const nome = trechoDoNome(tit);
    while (fs.existsSync(path.join(pasta, `${carimbo(quando)}-${nome}.md`))) quando = new Date(quando.getTime() + 1000);
    id = `${carimbo(quando)}-${nome}`;
  }
  const agoraIso = isoMinuto(agora);
  const arquivo = path.join(pasta, `${id}.md`);
  escreverAtomico(arquivo, escreverNota({
    titulo: tit,
    tipo,
    criado_em: existente?.criado_em || agoraIso,
    atualizado_em: agoraIso,
    conceitos: listaConceitos,
    sinonimos: listaSinonimos,
    fontes: lista,
    substitui: antiga?.id || existente?.substitui || null,
    substituida_por: existente?.substituida_por || null,
    corpo,
  }));
  if (antiga) {
    escreverAtomico(antiga.arquivo, escreverNota({
      ...antiga, criado_em: antiga.criado_em || agoraIso, atualizado_em: antiga.atualizado_em || agoraIso, substituida_por: id,
    }));
  }
  return {
    ok: true, id, titulo: tit, projeto: proj, tipo,
    arquivo: `data/neural/${proj}/notas/${id}.md`,
    ligacoes: lerNota(fs.readFileSync(arquivo, 'utf8'), arquivo).ligacoes,
    ...(antiga ? { substituiu: antiga.id } : {}),
  };
}
