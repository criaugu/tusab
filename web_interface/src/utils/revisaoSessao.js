// Copyright (c) 2026 CriAugu — CNPJ 65.131.075/0001-57
// Reaprendizagem sucessiva (Rawson, Dunlosky & Sciartelli, 2013): numa sessão de revisão, o card
// com nota abaixo de 3 volta para o fim da fila até a pessoa acertar. Para a sessão não virar um
// laço sem fim, cada card volta no máximo MAX_VOLTAS vezes. Só a primeira nota vai para o SM-2
// (quem decide isso é o FlashcardPlayer, que guarda os cards já avaliados).

export const MAX_VOLTAS = 3;

/** Fila depois da nota dada ao card: → { fila, volta } (volta = o card foi para o fim). */
export function filaAposNota(fila, card, qualidade, maxVoltas = MAX_VOLTAS) {
  const voltas = fila.filter((c) => c.id === card.id).length - 1;
  const volta = qualidade < 3 && voltas < maxVoltas;
  return { fila: volta ? [...fila, card] : fila, volta };
}
