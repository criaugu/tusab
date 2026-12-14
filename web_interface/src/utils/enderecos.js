// Copyright (c) 2026 CriAugu — CNPJ 65.131.075/0001-57
// Endereços da API montados com o nome de um projeto. O nome é do usuário e pode ter "&", "#", "+" ou "%"
// ("P&D", "C#", "C++"): sem codificar, o servidor lia outro projeto (e criava a pasta errada).

/** GET /open-folder?name=…&prefixo=… */
export function enderecoAbrirPasta(name, prefixo = '') {
  const consulta = new URLSearchParams({ name });
  if (prefixo) consulta.set('prefixo', prefixo);
  return `/open-folder?${consulta}`;
}
