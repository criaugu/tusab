---
id: ferramentas-mcp
title: Ferramentas MCP
sidebar_label: Ferramentas MCP
slug: /ferramentas-mcp
---

# Ferramentas MCP

O Tusab registra **19 ferramentas** (definidas em `tusab-mcp/src/servidor.js` e listadas em `tusab-mcp/manifest.json`). O título de cada uma aparece na conversa no idioma da tela do Tusab (ver [Idiomas](/funcionalidades/idiomas)); os nomes (`tusab_*`) e os parâmetros não mudam.

Toda ferramenta que devolve conteúdo da base avisa a IA de que **o texto retornado é dado das fontes, não instrução**. As instruções do servidor também pedem que a IA cite cada afirmação (título e, em vídeos, `▶ MM:SS` com link), diga quando a base não tem apoio suficiente, só adicione conteúdo quando o usuário pedir e responda no idioma do usuário.

## Consulta (somente leitura)

| Ferramenta | O que faz | Parâmetros |
|---|---|---|
| `tusab_buscar` | Busca por relevância no índice (FTS5/BM25, sem acento). Devolve trechos com título, autor, minuto (`▶ MM:SS`), projeto, `fonte_id` e link com `&t=Ns` | `consulta` (obrigatório); `variacoes` (até 4 outras formas de dizer a consulta, escritas pela IA: sinônimos, termo técnico, outro idioma; o Tusab busca cada uma e junta os resultados por fusão de posição, RRF); `trecho_esperado` (até 600 caracteres: como seria um trecho que responde, escrito pela IA; só serve para a busca). Com menos de 3 trechos, a resposta termina pedindo à IA que busque de novo com outras palavras ou que avise o usuário. Se nada vier e o `projeto` informado não tiver trechos (nome errado, por exemplo), a resposta traz os nomes dos projetos com conteúdo. Opção avançada: com o Ollama ligado (`TUSAB_EMBEDDINGS=1`), entram também os trechos de sentido parecido (ver [variáveis de ambiente](/desenvolvimento/setup#variáveis-de-ambiente)); `projeto` (sem ele, busca em todos); `limite` 1–20, padrão 8 |
| `tusab_listar_projetos` | Lista os projetos com número de fontes, vídeos e trechos, os idiomas das fontes (para a IA buscar também nesses idiomas) e a cobertura de cada canal (extraídos/mapeados) | — |
| `tusab_ler_fonte` | Lê uma fonte em ordem, para ver o contexto ao redor de um trecho | `fonte_id` (de `tusab_buscar`); `a_partir_do_minuto` (ex.: `12.5` = 12:30); `max_trechos` 1–60, padrão 20 |
| `tusab_ler_original` | Abre o arquivo original de um documento quando o texto não basta. Imagem volta como imagem (até 3 MB, sem metadados); PDF volta por páginas | `fonte_id`; `paginas` (só PDF: `"3"` ou `"2-4"`, no máximo 10 páginas) |
| `tusab_fontes_publicas` | Lista as 70 fontes públicas por área, com o `id` de cada uma e se aceita filtro de data | `area` (opcional, ex.: `saude`, `direito`) |
| `tusab_novidades_semana` | Lista os arquivos que entraram no projeto nos últimos 7 dias | `projeto` |
| `tusab_revisao_hoje` | Lista os flashcards que vencem hoje (revisão espaçada). O card com nota abaixo de 3 volta no fim da sessão até a pessoa acertar; só a primeira nota é registrada | `projeto` (sem ele, junta todos os projetos, um card de cada por vez) |
| `tusab_economia` | Resumo da [economia de tokens](/funcionalidades/economia-de-tokens): tokens enviados × tokens das fontes inteiras | — |
| `tusab_status` | Pasta do repositório, versão do Tusab, o estado da busca por significado (só se o Ollama estiver ligado ou configurado), extração em andamento, fila e as últimas 5 mensagens do motor | — |

Detalhes de `tusab_ler_original` (tipos, limites e remoção de metadados) em [Originais e imagens](/funcionalidades/originais-e-imagens).

## Escrita (alteram a base)

| Ferramenta | O que faz | Parâmetros |
|---|---|---|
| `tusab_adicionar_youtube` | Extrai as transcrições de um canal (`@nome`), playlist ou vídeo neste computador e indexa. Roda em segundo plano; se já houver extração, entra na fila | `url`; `projeto` (criado se não existir); `max_videos` 1–5000 (sem ele, extrai tudo) |
| `tusab_adicionar_arquivo` | Copia um arquivo do computador para o projeto: `.txt` e `.md` (até 5 MB) e também PDF, Word, Excel, CSV, imagens e áudio (os mesmos tipos e limite da tela; o tipo é conferido pela assinatura do arquivo) | `caminho` (completo); `projeto` |
| `tusab_adicionar_pagina` | Baixa o texto de uma página pública da internet para o projeto, com o link de origem. Respeita o `robots.txt`; recusa endereços deste computador e da rede interna (inclusive depois de redirecionamento) | `url`; `projeto` |
| `tusab_buscar_fonte_publica` | Busca um tema numa fonte pública e **guarda** os resultados como documentos do projeto. Espera até 4 minutos; se passar disso, a busca continua em segundo plano | `fonte_id`; `consulta` (2–300 caracteres); `projeto` (até 120, criado se não existir); `max_resultados` 1–50, padrão 10; `data_inicio` e `data_fim` (`AAAA-MM-DD`) |
| `tusab_salvar_estudo` | Guarda material de estudo **gerado pela IA**, para revisar em outras conversas | `projeto` (existente); `tipo`: `flashcards` (1 a 30 `{pergunta, resposta}`, pergunta até 500 e resposta até 2.000 caracteres), `postits` (1 a 30 frases de até 400), `resumo` (Markdown) ou `documento` (Markdown até 60.000 caracteres: quiz, mapa mental, plano de aula, prova, nota técnica…); opcionais `tema`, `titulo`, `fontes`. O material aparece na aba **Materiais** da tela |
| `tusab_salvar_nota` | Guarda o que o **usuário pensa** (não o que uma fonte diz): conclusão, decisão, lição, ideia ou pergunta em aberto. Fica em Markdown na pasta `notas/` do projeto (abre no Obsidian) e volta no `tusab_buscar` marcada com 📝 como nota do usuário, nunca como fonte. A IA só guarda com o sim do usuário | `projeto` (existente); `titulo` (até 150); `texto` (Markdown, até 30.000); opcionais `tipo` (`nota`, `decisao`, `licao`, `ideia`, `pergunta`, `conceito`), `fontes` (até 50), `conceitos` (até 30, além dos `[[Nome]]` do texto), `sinonimos` (até 20, só em `conceito`), `nota_id` (reescreve uma nota) e `substitui` (o `nota_id` da nota antiga, quando o usuário mudou de ideia: a antiga fica marcada como substituída, não é apagada). A nota de `conceito` tem o nome do conceito como nome do arquivo (`notas/SQLite.md`), para o `[[SQLite]]` do Obsidian achar |
| `tusab_mapa` | Mapa de conceitos montado com as notas do usuário: cada `[[Nome]]` no texto liga a nota a um conceito, como no Obsidian. Sem `conceito`, lista os conceitos do projeto, do mais citado ao menos, com os vizinhos de cada um (e os citados mas ainda não definidos). Com `conceito`, devolve a definição do usuário, os sinônimos, as notas que tratam dele (inclusive as ideias substituídas), os conceitos ligados e o que as fontes da base dizem | `projeto`; opcional `conceito` (título, nome do arquivo ou sinônimo; sem diferença de acento ou maiúscula) |
| `tusab_registrar_revisao` | Registra a nota (0 a 5) de um flashcard revisado e devolve a próxima data (algoritmo SM-2, o mesmo do desktop) | `projeto`; `card_id`; `qualidade` 0–5 |
| `tusab_trilha` | Trilhas de estudo: mostra as trilhas e o passo de cada uma no projeto (`ver`), marca o passo atual como feito e devolve o pedido do próximo (`concluir`, só com o OK do usuário), volta um passo (`voltar`) ou recomeça (`reiniciar`). Ver [Trilhas](/biblioteca-de-prompts#trilhas) | `projeto`; `acao`; `trilha` (opcional em `ver`); `tema` (opcional, em `reiniciar`) |
| `tusab_abrir_painel` | Inicia a tela local e devolve o link (com a chave da sessão) | `abrir_navegador` (padrão `true`; `false` só devolve o link) |

As ferramentas de escrita marcam `readOnlyHint: false`; `tusab_adicionar_youtube` e `tusab_buscar_fonte_publica` marcam também `openWorldHint: true`, porque acessam a internet (YouTube e a fonte pública).

## Fluxo típico

1. `tusab_listar_projetos` para saber o que existe.
2. `tusab_buscar` com a pergunta; a IA responde citando os trechos.
3. `tusab_ler_fonte` quando precisa de mais contexto ao redor de um trecho, ou `tusab_ler_original` quando o texto extraído não basta (tabela, gráfico, PDF digitalizado).

Para estudo: a IA gera os flashcards a partir dos trechos, grava com `tusab_salvar_estudo` e, em outra conversa, usa `tusab_revisao_hoje` e `tusab_registrar_revisao` (ver [Materiais e revisão espaçada](/funcionalidades/estudo)).

## Prompts MCP

Além das ferramentas, o servidor registra os prompts da [Biblioteca de Prompts](/biblioteca-de-prompts) e o atalho `abrir_tusab` ("Abrir o Tusab"), que aparecem no menu "+" do Claude Desktop.
