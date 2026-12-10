---
id: changelog
title: Changelog
sidebar_label: Changelog
slug: /changelog
---

# Changelog

Resumo técnico das versões. A partir da 2.0.0 o Tusab é só o conector local (servidor MCP); a numeração continua a do produto (o app desktop parou na 1.0.64). O histórico completo do desktop, no formato [Keep a Changelog](https://keepachangelog.com), está em [`CHANGELOG.md`](https://github.com/criaugu/tusab/blob/main/CHANGELOG.md).

## Tusab (`tusab-mcp/`)

**Próxima versão (não publicada)**

- Gestão do conhecimento: o Tusab passa a guardar o que o **usuário pensa**, não só as fontes. A ferramenta nova `tusab_salvar_nota` grava conclusões, decisões, lições, ideias e perguntas em aberto como Markdown na pasta `notas/` do projeto (abre no Obsidian; nota escrita à mão também entra). A busca devolve as notas marcadas com 📝 como nota do usuário, e o material de estudo que a IA gerou (resumos, flashcards, documentos), que antes ficava fora da busca, volta marcado com 🤖, para a IA nunca citar opinião ou resumo como fonte. Quem muda de ideia cria uma nota que substitui a antiga; a antiga fica marcada, não é apagada. O `.tusab` leva as notas e os materiais só se a pessoa marcar a opção na hora de exportar. Quatro prompts novos na categoria **Guardar o que sei** (entrevista, registro de decisão, lições aprendidas e "o que eu já pensei"): agora são **91 prompts** e **19 ferramentas**. **Mapa de conceitos:** as notas se ligam por `[[Nome]]`, como no Obsidian (o grafo dele desenha o mesmo mapa); a nota do tipo `conceito` guarda a definição do usuário, com sinônimos. A ferramenta nova `tusab_mapa` mostra à IA os conceitos do projeto e, para cada um, a definição do usuário, as notas que tratam dele, as ideias que ele abandonou, os conceitos vizinhos e o que as fontes dizem. O índice (`data/tusab.sqlite`) é refeito sozinho na primeira abertura.
- Experiência da IA (*machine experience*): todo campo das ferramentas agora diz à IA o que pôr nele (formato de data, de onde vem o `fonte_id`, a escala de 0 a 5 da revisão…). Quando a IA busca num projeto com o nome errado, `tusab_buscar` devolve os nomes certos em vez de "nenhum trecho", para ela não concluir que a base não tem o assunto. Um teste novo confere esse contrato: descrições, anotações de leitura, o aviso de que o texto das fontes é dado e se toda ferramenta citada nas instruções, nos prompts e nas trilhas existe.
- Biblioteca: prompt **Pesquisa profunda na minha base** (plano de perguntas, várias buscas, tabela de cobertura e o que a base não cobre) e a trilha **Pesquisar a fundo na minha base**. A **Auditoria do meu texto** passa a dizer se cada frase tem uma fonte só ou duas ou mais independentes. Quatro prompts novos com referência conferida: **Cards de completar**, **Exemplos e não-exemplos**, **Ensine a IA** e **Feedback ao aluno**. Agora são 68 prompts e 6 trilhas.
- Revisão espaçada: o card errado (nota abaixo de 3) volta no fim da mesma sessão até o usuário acertar, na conversa e na tela, e só a primeira nota conta (reaprendizagem sucessiva). Sem projeto, `tusab_revisao_hoje` mistura os cards vencidos de todos os projetos, um de cada por vez.
- Biblioteca: 19 prompts novos, vindos da extensão de navegador para o núcleo (agora são **87 prompts**), em português, inglês e espanhol e com referência conferida: texto + esquema, analogia que ensina, ache o erro, questões com alternativas que ensinam, aula para todos (DUA), aula a partir de um problema, estratégia de busca, avaliação crítica de um estudo, leitura de artigo em três passadas, mapa do argumento, checar a fonte por fora, exercício guiado (exatas), caso clínico comentado, questão jurídica em 4 passos, ler como historiador, correção de redação por competências, rastrear o código, questões no estilo da banca e vocabulário em contexto.
- A IA faz mais sozinha: `tusab_adicionar_arquivo` aceita também PDF, Word, Excel, CSV, imagens e áudio (antes só `.txt` e `.md`), e a ferramenta nova `tusab_adicionar_pagina` traz o texto de uma página pública da internet (recusa endereços deste computador e da rede interna). Agora são 17 ferramentas.
- Idiomas das fontes: a busca é por palavras, então pergunta em português não acha fonte em inglês. `tusab_listar_projetos` mostra os idiomas de cada projeto, cada trecho em outro idioma vem marcado e, quando a busca acha pouco, o Tusab avisa a IA em que idiomas a base está.
- Base vazia: em vez de "nenhum trecho encontrado", a IA recebe os caminhos para começar (YouTube, arquivo, página ou a tela).
- Legenda do YouTube: sem português, inglês nem espanhol, o Tusab agora fica com a legenda do idioma falado no vídeo (uma palestra só com legenda em coreano, por exemplo), em vez de deixar o vídeo sem transcrição.
- Trechos de documentos longos: um parágrafo grande (comum em PDF, Word e página web sem linha em branco) agora é dividido no fim de uma frase ou, sem frase, entre duas palavras. Antes o corte caía numa posição fixa e podia partir uma palavra ao meio. Documentos já guardados ganham o corte novo quando o arquivo muda ou quando o índice (`data/tusab.sqlite`) é refeito.
- Nome do produto nas mensagens: `tusab_status` mostra "Tusab 2.x" (antes, "Plugin Tusab") e o aviso de índice criado por versão mais nova pede para atualizar o Tusab.
- Para quem desenvolve: as regras do projeto que eram só texto viraram testes (`regras-do-projeto.test.js` e `qualidade-dos-trechos.test.js`): nada escrito no stdout do servidor, comentários que escondem código do teste de idiomas, nome do produto nas frases e arquivos que não podem estar no repositório.
- O site ganhou o [`llms.txt`](https://tusab.solutions/llms.txt): o mapa das páginas para as IAs que ajudam alguém a instalar ou usar o Tusab.
- Correções: exportar flashcards para o Anki funciona com projeto de nome com emoji ou em japonês (antes dava erro 500); "Resetar todos os dados" com canais na fila para na hora, em vez de extrair a fila inteira antes; `tusab_ler_original` com página inexistente diz quantas páginas o PDF tem (antes dizia que o PDF estava digitalizado); `tusab_registrar_revisao` recusa projeto que não existe (antes criava a pasta); "Abrir pasta" de projeto com `&`, `#` ou `+` no nome abre a pasta certa; uma página da internet com `robots.txt` ou HTML montados para travar o Tusab não o deixa mais parado, e o `robots.txt` que redireciona para a rede interna não é seguido; falha ao gravar a fila de extração não derruba mais o servidor; duas IAs abrindo ao mesmo tempo não viram as duas "principal".

- Crédito das fontes públicas: o trecho de uma fonte pública ou página web chega à IA com o link de origem e, quando a fonte tem licença, com ela (Wikipédia e demais projetos Wikimedia: CC BY-SA 4.0; Agência Brasil: reprodução com indicação da fonte). Antes o link ficava no arquivo e não chegava à IA. Documentos já guardados também recebem o crédito: o índice é refeito sozinho na atualização.
- O Tusab sempre se identifica ao buscar em fontes públicas: TCU, Câmara (discursos) e IBGE deixaram de usar a identificação de navegador (há teste).
- Project Gutenberg conforme a regra do site para programas: o Tusab baixa o catálogo aberto (5,6 MB) do espelho oficial da fundação no máximo uma vez por semana, busca nele no computador e baixa os livros do mesmo espelho; nada é pedido a www.gutenberg.org (há teste). A primeira busca pode levar uns dois minutos.
- Busca mais esperta sem instalar nada: em perguntas abertas, a IA manda em `tusab_buscar` um `trecho_esperado` (2 a 4 frases como as de uma fonte que responde) e o Tusab busca também pelas palavras dele. Quando a busca acha poucos trechos, o Tusab pede à IA que tente de novo com outras palavras; se ela já tentou, que avise o usuário em vez de completar de memória.
- Opção avançada, para quem já usa o [Ollama](https://ollama.com): ligada com `TUSAB_EMBEDDINGS=1`, com ele aberto no computador e um modelo de embeddings, `tusab_buscar` soma os trechos de sentido parecido (fusão de posição, RRF). Ninguém precisa instalá-lo: desligada por padrão, nada muda nem aparece. O texto só vai para este computador (sem seguir redirecionamento; modelos de nuvem recusados). Ver [variáveis de ambiente](/desenvolvimento/setup#variáveis-de-ambiente).
- Feedback e privacidade (revisão de LGPD e segurança de 25/11): a caixa "Incluir os números de uso" passa a vir desmarcada; o formulário mostra quem recebe e por quanto tempo, com link para a política. [Política de Privacidade](/politica-de-privacidade) 2.1: a CriAugu se declara controladora do feedback voluntário, guarda por até 24 meses, e o texto explica o código da instalação, o IP e a hospedagem fora do Brasil. O coletor (já no ar) passa a limitar envios por IP, mandar no máximo 20 e-mails por hora, aceitar só os campos de contagem conhecidos e apagar sozinho o que tiver mais de 24 meses.
- No Claude Desktop, "abrir o Tusab" abre a tela direto no navegador do próprio Claude: o Tusab não abre mais o navegador do computador e pede ao Claude que abra o link, sem perguntar. Nas outras ferramentas de IA, continua abrindo o navegador do computador.

**v2.0.0 (2026-11-19)** — O Tusab passa a ser só o conector local para o Claude e outras IAs; o app desktop é descontinuado.

- Várias IAs na mesma base ao mesmo tempo: a primeira ferramenta de IA que abre o Tusab numa pasta vira a principal (só ela lê e grava a base); as outras repassam as ferramentas a ela pela API local e assumem sozinhas se ela fechar. A tela mostra todas as IAs conectadas. Antes, duas IAs abertas na mesma pasta podiam corromper a base.
- Nome da categoria: o Tusab passa a se apresentar como **conector local** (antes, "extensão"), o nome que o Claude Desktop usa em **+ › Conectores**. Nada muda na instalação.
- Site de documentação reorganizado em dois guias (Guia e Para desenvolvedores), com página inicial nova e as páginas [Usar em outras IAs](https://tusab.solutions/outras-ias), [Primeiros passos](https://tusab.solutions/primeiros-passos) (com os cuidados) e [Para quem é](https://tusab.solutions/perfis-e-jornadas).
- Primeira versão do conector local publicada nas [releases](https://github.com/criaugu/tusab/releases) como `tusab-2.0.0.mcpb`, com soma SHA-256 ao lado. A release é gerada pelo GitHub Actions a partir da etiqueta: testes, tela compilada, avisos de licença e pacote.
- Ícone quadrado no pacote (versões para tema claro e escuro), feito a partir do logo.
- Aba **Materiais**: o que a IA guarda no Tusab abre numa janela da tela (flashcards com revisão espaçada, resumos, post-its e documentos). Novo tipo `documento` em `tusab_salvar_estudo` (Markdown, até 60.000 caracteres), e os prompts que produzem documentos (quiz, mapa mental, plano de aula, prova, nota técnica…) pedem para guardá-los.
- Conexão com a IA: todo prompt começa com uma checagem (sem as ferramentas do Tusab, a IA avisa em vez de responder de memória), e o aviso de "copiado" mostra se o Tusab está conectado e confirma quando a IA consultou a base (`GET /api/conexao`).
- Biblioteca de Prompts: 20 prompts novos baseados em técnicas com evidência (pré-teste, recordação livre, prática intercalada, exemplo resolvido, planejamento reverso, rubrica, PRISMA, análise temática, pre-mortem, hipóteses concorrentes…), com a referência na tela; abas "Para quê" (Estudar, Ensinar, Pesquisar, Trabalho e decisões) no lugar dos perfis, que viram um só na extensão; selo de modelo sugerido (Rápido · Haiku, Intermediário · Sonnet, Mais capaz · Opus).
- Busca com variações: a IA manda em `tusab_buscar` até 4 outras formas de dizer a pergunta (sinônimos, termo técnico, inglês) e o Tusab junta os resultados por fusão de posição (RRF). Acha o trecho que usa outras palavras, sem baixar modelo.
- Feedback voluntário: a tela convida em momentos certos (trilha concluída, 5 materiais, uma semana de uso, versão nova; no máximo a cada 30 dias) e pela Ajuda. O usuário vê exatamente o que vai (nota, comentário, e-mail opcional e, se quiser, contagens de uso, sem conteúdo nem nomes) antes de enviar. Ver [Política de Privacidade](/politica-de-privacidade#feedback-voluntario).
- Biblioteca de Prompts, terceira e quarta leva (24/11): 22 prompts de crítica das fontes e estudo com vídeo (inventário de afirmações, consenso e voz minoritária, rastro da origem, teste de estresse da conclusão, auditoria do meu texto, anotações Cornell, simulado com diagnóstico, cobertura do edital, tutor socrático, assistir só o essencial e outros), com as referências conferidas. **Trilhas** (prompts em sequência com o passo guardado por projeto; atalho no "+" e ferramenta `tusab_trilha`), **favoritos** e **mais usados**: o "+" do Claude passa a mostrar só esses (ou todos, por escolha na tela). Ver [Biblioteca de Prompts](/biblioteca-de-prompts).
- Defesa contra instrução escondida nas fontes: o texto das fontes chega à IA entre marcadores com código novo a cada resposta (`⟦fonte <código>⟧`), com aviso ⚠ no trecho com forma de comando, também na cópia para IA no navegador.
- IA no navegador: "Abrir no navegador" copia o pedido com os trechos da base dentro (do tema ou um panorama do projeto), porque a IA do navegador não alcança o Tusab local.
- Depois de `tusab_salvar_estudo`, a IA recebe e mostra o link **Abrir no Tusab**, que abre a tela direto no material.
- Mapas mentais, fluxogramas e linhas do tempo (blocos `mermaid`) aparecem desenhados na aba Materiais (Mermaid, carregada só quando há diagrama; o layout opcional `elk` fica fora do pacote).
- Descrições das ferramentas em inglês e espanhol (antes só os títulos mudavam de idioma).
- O SDK do Microsoft Clarity (telemetria do antigo desktop) sai do pacote: no lugar dele vai um módulo vazio.
- Correções na tela: no tema escuro, a lista aberta dos selects era branca com texto branco (agora os controles nativos seguem o tema); seta dos selects com espaço fixo da borda.
- Uma só fonte para o número da versão: `tusab-mcp/package.json`. O servidor e a tela leem dali; um teste confere que o `manifest.json` bate.
- Descrições da extensão (pt, en, es) sem referência ao app desktop.
- App desktop descontinuado: o código (Electron, motor Python, testes e automações do instalador) saiu do repositório e está preservado na etiqueta [`desktop-final`](https://github.com/criaugu/tusab/tree/desktop-final). As releases 1.0.x continuam publicadas como histórico, sem novas correções.
- CI testa a extensão no Windows, no macOS e no Linux e audita a acessibilidade da tela servida pelo plugin (pa11y-ci, tema claro e escuro).

**v0.6.0 (2026-11-18)** — Primeira versão da extensão no repositório (não publicada como pacote).

- Servidor MCP por stdio com 15 ferramentas: busca com citação (`tusab_buscar`), leitura de fonte e de original, extração do YouTube, arquivos de texto, fontes públicas, memória de estudo e revisão espaçada, novidades da semana, economia de tokens, status e abertura da tela.
- Tela do Tusab servida em `127.0.0.1` com chave por sessão, `Host` e `Origin` conferidos, sem CORS e com CSP `'self'`: a interface do app desktop compilada em modo extensão.
- Motor de extração do YouTube em Node, com o mesmo formato em disco do app desktop; yt-dlp oficial baixado com conferência SHA-256; atualização automática de canais a cada hora.
- Documentos (PDF com marca de página, DOCX, XLSX, CSV, TXT/MD, FHIR, página web), originais guardados com conferência de tipo pela assinatura, imagens enviadas à IA sem EXIF/GPS.
- Exportações (zip, XLSX, PDF) e `.tusab` compatível com o desktop nos dois sentidos, com originais opcionais.
- 70 fontes públicas em 11 áreas, o mesmo registro do desktop.
- Biblioteca de Prompts: 21 prompts em 6 categorias, regras fixas de busca e citação, "Meus prompts" com pastas.
- Três idiomas (pt, en, es) na tela, nas mensagens do plugin, nos títulos das ferramentas e nos atalhos do "+".
- Economia de tokens estimada localmente, com teste por linha de comando (`medir-tokens`).
- Pacote `.mcpb` com `LICENSE`, `TRADEMARK.md` e `THIRD_PARTY_NOTICES.txt`.

## App desktop (descontinuado em 19/11/2026)

**v1.0.64 (2026-10-27)** — Telemetria opcional volta a ser gravada: o ID do Clarity apontava para um projeto do tipo aplicativo móvel; agora usa um projeto do tipo Site, com mascaramento rígido.

**v1.0.63 (2026-10-27)** — Telemetria opcional passa do PostHog para o Microsoft Clarity. Continua opt-in, com o conteúdo da tela mascarado no computador; quem tinha aceitado é consultado de novo.

**v1.0.62 (2026-10-27)** — Correção de rolagem no chat expandido; Electron 44.9.3 e dependências atualizadas.

**v1.0.61 (2026-10-21)** — De 26 para 70 fontes públicas, em 11 áreas: jurisprudência (STF, TCU, TST), Senado e Câmara, saúde (OPAS, OMS, Fiocruz, ANVISA), Banco Mundial, NASA, Hugging Face e outras. Novas áreas **Educação** (teses e material didático) e **Dados abertos** (cerca de 40 portais de governo do Brasil e do exterior). Professor e Especialista passam a buscar em fontes públicas. A busca aceita várias fontes de uma vez, com filtros por região, tipo de conteúdo e instituição. Tabelas no chat ficam mais legíveis e podem ser baixadas como planilha (.xlsx) ou copiadas como CSV.

**v1.0.60 (2026-10-20)** — Instalador e app mais leves: cerca de 240 MB a menos no disco e instalador do Windows cerca de 50 MB menor. Gemini passa a usar o SDK oficial atual do Google, com a mesma chave. No Windows, o instalador passa a limitar o comprimento do caminho da pasta escolhida, porque caminhos longos travavam a atualização automática.

**v1.0.59 (2026-10-20)** — Base do aplicativo atualizada para o Electron 44, com as correções de segurança acumuladas do Chromium e do Node.js. Nada muda no uso: bases, conversas e chaves de API continuam onde estavam.

**v1.0.58 (2026-10-18)** — O instalador para Windows volta a incluir o motor do app: as versões 1.0.42 a 1.0.57 saíram sem o Python embutido, e o app não funcionava no Windows. O instalador do macOS fica menor, sem a stack de reordenação semântica, que já não fazia parte da versão padrão no Windows. Correções de segurança em componentes da atualização automática e da telemetria opcional.

**v1.0.57 (2026-09-28)** — Proteção contra instruções escondidas em documentos indexados (prompt injection indireto): conteúdo malicioso num vídeo, PDF ou texto não é mais obedecido como comando pelo assistente; quando a resposta parece ter sido influenciada mesmo assim, um aviso aparece no chat. Dependências atualizadas, incluindo React e axios (com correção de segurança).

**v1.0.56 (2026-09-02)** — Correção da auditoria automatizada de acessibilidade no CI, que estava falhando desde a v1.0.55.

**v1.0.55 (2026-08-30)** — OpenRouter como novo provedor de chat gratuito; armazenamento do índice de busca migrado para LanceDB (ranqueamento continua BM25, sem mudança perceptível na qualidade das respostas); Especialista pode ocultar o card de Estudo na tela inicial; tabelas e listas do assistente não aparecem mais coladas na tela; melhorias de contraste e foco de teclado.

**v1.0.54 (2026-08-22)** — 👎 no chat agora tem efeito real: acumula um contador por projeto que amplia a busca em vez de só descartar a resposta.

**v1.0.53 (2026-08-14)** — Atalhos de teclado com `⌘` (Cmd) no macOS; modal de flashcard salvo abre a experiência de revisão completa (virar carta, avaliar); fix de busca do chat que ignorava o termo real da pergunta em bases com muito texto formal; barra de progresso de indexação granular por arquivo com cancelamento funcional; correções de chat expandido, checkbox e i18n.

**v1.0.52 (2026-08-14)** — Roteamento de intenção no chat: perguntas sobre a própria base ("quantos vídeos tem essa base?", "quando foi indexada?") respondem com dado real do disco, sem chamada de LLM; perguntas de cálculo puro ("quanto é 15+27?") são resolvidas por um avaliador aritmético seguro, sem LLM nem busca; retry automático em Busca Ampla antes de mostrar "não encontrei". Atalhos de teclado para macOS documentados na Ajuda.

**v1.0.51 (2026-08-12)** — Capítulos de vídeo do YouTube maiores que 3000 caracteres eram truncados no índice de busca e na citação do chat; agora são divididos em múltiplas partes, com continuidade preservada.

**v1.0.50 (2026-08-10)** — Fábrica única de cliente LLM no chat (corrige um drift real na lista de fallback do Gemini); reset total disponível para todos os perfis, não só Especialista.

**v1.0.49 (2026-08-10)** — Busca vetorial (embeddings via Ollama `nomic-embed-text`) como complemento ao BM25+FTS5+CrossEncoder no chat, ativa em Busca Ampla com download opcional de 1 clique.

**v1.0.46–47 (2026-08-07/09)** — Correções de release (corrida entre os builds Windows e macOS) e tradução completa da Visão Geral.

**v1.0.44–45 (2026-08-07)** — Player de áudio real e persistido para resumos do Modo Estudo, correções de scroll horizontal indevido no menu lateral.

**v1.0.42–43 (2026-08-06/07)** — Modo Estudo completo (flashcards com SM-2, resumos, post-its), seleção de playlists e filtro de data na extração, suporte a modelos Ollama com raciocínio nativo (thinking), renomeação de "Agente" para "Assistente" em toda a interface.

**v1.0.41 (2026-07-31)** — Instalador para macOS (Apple Silicon), busca em fontes públicas por área de conhecimento (arXiv, OpenAlex, FHIR e outras), leitor de página web avulsa, código publicado sob a Elastic License 2.0.

**v1.0.38–40 (2026-07-24/27)** — Reconhecimento automático de documentos jurídicos, confiança graduada por sentença no chat, exposição do MCP Server na interface.

Para o detalhe completo, incluindo correções internas de CI e infraestrutura, consulte o [CHANGELOG.md](https://github.com/criaugu/tusab/blob/main/CHANGELOG.md).
