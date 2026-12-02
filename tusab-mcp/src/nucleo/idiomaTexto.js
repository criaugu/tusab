// Copyright (c) 2026 CriAugu — CNPJ 65.131.075/0001-57
// Em que idioma está um trecho? A busca do Tusab é por palavras: pergunta em português não acha fonte em inglês
// ou coreano. Saber o idioma das fontes deixa a IA buscar no idioma certo. Palpite barato, sem dependência:
// alfabeto (coreano, japonês, chinês, cirílico, árabe) ou palavras comuns (pt, en, es). '' = não deu para saber.

const COMUNS = {
  pt: 'de que não uma para com os como mais foi são isso também já você está nós pelo pela ao à',
  en: 'the of and to in is that it for with as was this are be have you not we they which',
  es: 'de que el la los las una para con como más fue son eso también ya usted está por del al y',
};
const CONJUNTOS = Object.fromEntries(Object.entries(COMUNS).map(([k, v]) => [k, new Set(v.split(' '))]));
const ALFABETOS = [
  ['ko', /[가-힯ᄀ-ᇿ]/g], ['ja', /[぀-ヿ]/g], ['zh', /[一-鿿]/g],
  ['ru', /[Ѐ-ӿ]/g], ['ar', /[؀-ۿ]/g],
];

export function idiomaDoTexto(texto) {
  const amostra = String(texto || '').slice(0, 2000);
  const letras = (amostra.match(/\p{L}/gu) || []).length;
  if (letras < 40) return '';
  for (const [codigo, re] of ALFABETOS) {
    if ((amostra.match(re) || []).length > letras * 0.3) return codigo;
  }
  const palavras = amostra.toLowerCase().match(/\p{L}+/gu) || [];
  const pontos = { pt: 0, en: 0, es: 0 };
  // palavra que mais de um idioma tem ("de", "que", "para"…) divide o ponto entre eles
  for (const p of palavras) {
    const donos = Object.keys(CONJUNTOS).filter((k) => CONJUNTOS[k].has(p));
    for (const k of donos) pontos[k] += 1 / donos.length;
  }
  const [primeiro, segundo] = Object.entries(pontos).sort((a, b) => b[1] - a[1]);
  if (primeiro[1] < Math.max(3, palavras.length * 0.04) || primeiro[1] < segundo[1] * 1.15) return '';
  return primeiro[0];
}

/** Idiomas de uma lista de textos, do mais comum para o menos: ['pt', 'en']. */
export function idiomasDe(textos) {
  const conta = new Map();
  for (const x of textos) { const i = idiomaDoTexto(x); if (i) conta.set(i, (conta.get(i) || 0) + 1); }
  return [...conta.entries()].sort((a, b) => b[1] - a[1]).map(([i]) => i);
}
