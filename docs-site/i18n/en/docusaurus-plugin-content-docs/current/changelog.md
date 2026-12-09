---
id: changelog
title: Changelog
sidebar_label: Changelog
slug: /changelog
---

# Changelog

Technical summary of the versions. From 2.0.0 on, Tusab is only the local connector (MCP server); the numbering continues the product's (the desktop app stopped at 1.0.64). The desktop's complete history, in [Keep a Changelog](https://keepachangelog.com) format, is in [`CHANGELOG.md`](https://github.com/criaugu/tusab/blob/main/CHANGELOG.md).

## Tusab (`tusab-mcp/`)

**Next version (unreleased)**

- Knowledge management: Tusab now keeps what the **user thinks**, not only the sources. The new `tusab_salvar_nota` tool stores conclusions, decisions, lessons, ideas and open questions as Markdown in the project's `notas/` folder (opens in Obsidian; hand-written notes are picked up too). Search returns the notes marked with 📝 as the user's note, and the study material the AI generated (summaries, flashcards, documents), which used to stay out of search, comes back marked with 🤖, so the AI never cites an opinion or a summary as a source. Changing your mind creates a note that replaces the old one; the old one is marked, not deleted. The `.tusab` file carries the notes and materials only if the person ticks the option when exporting. Four new prompts in the **Capture what I know** category (interview, decision record, lessons learned and "what I already thought"): now **91 prompts** and **19 tools**. **Concept map:** notes link to each other through `[[Name]]`, as in Obsidian (its graph draws the same map); a `conceito` note keeps the user's definition, with synonyms. The new `tusab_mapa` tool shows the AI the project's concepts and, for each one, the user's definition, the notes about it, the ideas the user abandoned, the neighboring concepts and what the sources say. The index (`data/tusab.sqlite`) is rebuilt automatically on first start.
- AI experience (*machine experience*): every tool field now tells the AI what to put in it (date format, where `fonte_id` comes from, the 0 to 5 review scale…). When the AI searches a project with the wrong name, `tusab_buscar` returns the right names instead of "no excerpts", so it does not conclude that the base lacks the topic. A new test checks this contract: descriptions, read-only annotations, the notice that source text is data, and whether every tool mentioned in the instructions, prompts and trails exists.
- Library: the **Deep research in my base** prompt (a plan of questions, several searches, a coverage table and what the base does not cover) and the **Research my base in depth** trail. **Audit my text** now says whether each sentence has a single source or two or more independent ones. Four new prompts with checked references: **Fill-in-the-blank cards**, **Examples and non-examples**, **Teach the AI** and **Feedback to a student**. There are now 68 prompts and 6 trails.
- Spaced repetition: a wrong card (grade below 3) comes back at the end of the same session until the user gets it right, in the conversation and on the screen, and only the first grade counts (successive relearning). Without a project, `tusab_revisao_hoje` mixes the due cards of all projects, one from each at a time.
- Library: 19 new prompts, moved from the browser extension into the core (there are now **87 prompts**), in Portuguese, English and Spanish and with checked references: text + diagram, an analogy that teaches, find the error, questions whose options teach, a lesson for everyone (UDL), a lesson that starts from a problem, search strategy, critical appraisal of a study, reading a paper in three passes, argument map, check the source from outside, guided exercise (maths and science), commented clinical case, a legal question in 4 steps, read like a historian, essay marking by competencies, trace the code, questions in the exam board's style and vocabulary in context.
- The AI does more by itself: `tusab_adicionar_arquivo` also accepts PDF, Word, Excel, CSV, images and audio (before, only `.txt` and `.md`), and the new tool `tusab_adicionar_pagina` brings in the text of a public web page (it refuses addresses on this computer and the internal network). There are now 17 tools.
- Source languages: search is by words, so a question in Portuguese does not find a source in English. `tusab_listar_projetos` shows the languages of each project, each excerpt in another language is marked and, when the search finds little, Tusab tells the AI which languages the base is in.
- Empty base: instead of "no excerpt found", the AI gets the ways to start (YouTube, file, page or the screen).
- YouTube subtitles: with no Portuguese, English or Spanish, Tusab now keeps the subtitle in the language spoken in the video (a talk with Korean subtitles only, for example) instead of leaving the video without a transcript.
- Passages from long documents: a large paragraph (common in PDF, Word and web pages with no blank line) is now split at the end of a sentence or, when there is none, between two words. The cut used to fall at a fixed position and could break a word in half. Documents already stored get the new split when the file changes or when the index (`data/tusab.sqlite`) is rebuilt.
- Product name in messages: `tusab_status` shows "Tusab 2.x" (it used to say "Tusab plugin") and the warning about an index created by a newer version asks you to update Tusab.
- For developers: project rules that were only text are now tests (`regras-do-projeto.test.js` and `qualidade-dos-trechos.test.js`): nothing written to the server's stdout, comments that hide code from the language test, the product name in user-facing strings and files that must not be in the repository.
- The site now has [`llms.txt`](https://tusab.solutions/llms.txt): the map of the pages for the AIs that help someone install or use Tusab.
- Fixes: exporting flashcards to Anki works for projects whose name has an emoji or is in Japanese (it returned error 500); "Reset all data" with channels in the queue stops right away instead of extracting the whole queue first; `tusab_ler_original` with a page that does not exist says how many pages the PDF has (it used to say the PDF was scanned); `tusab_registrar_revisao` refuses a project that does not exist (it used to create the folder); "Open folder" for a project with `&`, `#` or `+` in the name opens the right folder; a web page whose `robots.txt` or HTML is crafted to freeze Tusab no longer stalls it, and a `robots.txt` that redirects to the internal network is not followed; a failure to save the extraction queue no longer brings the server down; two AIs starting at the same time no longer both become "primary".

- Credit for public sources: an excerpt from a public source or web page reaches the AI with its source link and, when the source has a license, with it (Wikipedia and other Wikimedia projects: CC BY-SA 4.0; Agência Brasil: reproduction with attribution). Before, the link stayed in the file and never reached the AI. Documents already saved get the credit too: the index is rebuilt automatically on update.
- Tusab always identifies itself when searching public sources: TCU, Câmara (speeches) and IBGE no longer use a browser identification (tested).
- Project Gutenberg per the site's rule for programs: Tusab downloads the open catalog (5.6 MB) from the foundation's official mirror at most once a week, searches it on the computer and downloads books from the same mirror; nothing is requested from www.gutenberg.org (tested). The first search may take about two minutes.
- Smarter search with nothing to install: for open questions, the AI sends a `trecho_esperado` in `tusab_buscar` (2 to 4 sentences like those of a source that answers) and Tusab also searches by its words. When the search finds few excerpts, Tusab asks the AI to try again with other words; if it already did, to tell the user instead of filling in from memory.
- Advanced option, for those who already use [Ollama](https://ollama.com): turned on with `TUSAB_EMBEDDINGS=1`, with it running on the computer and an embedding model, `tusab_buscar` adds the excerpts with similar meaning (rank fusion, RRF). Nobody needs to install it: off by default, nothing changes or shows up. Text only goes to this computer (no redirects followed; cloud models refused). See [environment variables](/desenvolvimento/setup#environment-variables).
- Feedback and privacy (LGPD and security review of Nov 25): the "Include the usage numbers" box now starts unchecked; the form shows who receives it and for how long, with a link to the policy. [Privacy Policy](/politica-de-privacidade) 2.1: CriAugu declares itself controller of voluntary feedback, keeps it for up to 24 months, and the text explains the installation code, the IP and the hosting outside Brazil. The collector (already live) now limits submissions per IP, sends at most 20 emails per hour, accepts only the known count fields and deletes on its own anything older than 24 months.
- In Claude Desktop, "open Tusab" opens the screen directly in Claude's own browser: Tusab no longer opens the computer browser and asks Claude to open the link, without asking. In other AI tools, it still opens the computer browser.

**v2.0.0 (2026-11-19)** — Tusab becomes only the local connector for Claude and other AIs; the desktop app is discontinued.

- Several AIs on the same base at the same time: the first AI tool that opens Tusab in a folder becomes the main one (only it reads and writes the base); the others pass their tools to it through the local API and take over by themselves if it closes. The screen shows all connected AIs. Before, two AIs open on the same folder could corrupt the base.
- Category name: Tusab now presents itself as a **local connector** (formerly "extension"), the name Claude Desktop uses in **+ › Connectors**. Nothing changes in the installation.
- Documentation site reorganized into two guides (Guide and For developers), with a new home page and the pages [Use in other AIs](https://tusab.solutions/en/outras-ias), [First steps](https://tusab.solutions/en/primeiros-passos) (with the precautions) and [Who it is for](https://tusab.solutions/en/perfis-e-jornadas).
- First version of the local connector published in the [releases](https://github.com/criaugu/tusab/releases) as `tusab-2.0.0.mcpb`, with a SHA-256 checksum next to it. GitHub Actions builds the release from the tag: tests, compiled screen, license notices and package.
- Square icon in the package (light and dark theme versions), made from the logo.
- **Materials** tab: what the AI saves in Tusab opens in a dialog on the screen (flashcards with spaced repetition, summaries, sticky notes and documents). New `documento` type in `tusab_salvar_estudo` (Markdown, up to 60,000 characters), and the prompts that produce documents (quiz, mind map, lesson plan, test, technical note…) ask to save them.
- Connection with the AI: every prompt starts with a check (without the Tusab tools, the AI warns instead of answering from memory), and the "copied" notice shows whether Tusab is connected and confirms when the AI queried the base (`GET /api/conexao`).
- Prompt Library: 20 new prompts based on evidence-based techniques (pretest, free recall, interleaved practice, worked example, backward design, rubric, PRISMA, thematic analysis, pre-mortem, competing hypotheses…), with the reference on screen; "What for" tabs (Study, Teach, Research, Work and decisions) instead of profiles, which become a single one in the extension; suggested model badge (Fast · Haiku, Balanced · Sonnet, Most capable · Opus).
- Search with variations: the AI sends `tusab_buscar` up to 4 other ways of saying the question (synonyms, technical term, English) and Tusab merges the results by rank fusion (RRF). It finds the excerpt that uses other words, with no model to download.
- Voluntary feedback: the screen invites at the right moments (trail completed, 5 materials, a week of use, new version; at most every 30 days) and from Help. The user sees exactly what will go (score, comment, optional email and, if they want, usage counts, with no content or names) before sending. See [Privacy Policy](/politica-de-privacidade#feedback-voluntario).
- Prompt Library, third and fourth batches (24/11): 22 prompts for source criticism and studying with video (claim inventory, consensus and minority voice, trace the origin, stress-test the conclusion, audit my text, Cornell notes, mock exam with diagnosis, syllabus coverage, Socratic tutor, watch only the essentials and others), with the references checked. **Trails** (prompts in sequence with the step saved per project; a shortcut in the "+" menu and the `tusab_trilha` tool), **favorites** and **most used**: Claude's "+" menu now shows only those (or all, chosen on the screen). See [Prompt Library](/biblioteca-de-prompts).
- Defense against instructions hidden in sources: source text reaches the AI between markers with a new code on every answer (`⟦fonte <code>⟧`), with a ⚠ warning on excerpts shaped like a command, also in the copy for a browser AI.
- Browser AI: "Open in browser" copies the request with the excerpts from the base inside (from the topic or a project overview), since a browser AI cannot reach the local Tusab.
- After `tusab_salvar_estudo`, the AI receives and shows the **Open in Tusab** link, which opens the screen right on the material.
- Mind maps, flowcharts and timelines (`mermaid` blocks) are drawn in the Materials tab (Mermaid, loaded only when there is a diagram; the optional `elk` layout stays out of the package).
- Tool descriptions in English and Spanish (before, only the titles changed language).
- The Microsoft Clarity SDK (telemetry from the old desktop app) leaves the package: an empty module goes in its place.
- Screen fixes: in the dark theme, the open list of selects was white with white text (native controls now follow the theme); select arrows have a fixed gap from the border.
- A single source for the version number: `tusab-mcp/package.json`. The server and the screen read it from there; a test checks that `manifest.json` matches.
- Extension descriptions (pt, en, es) no longer mention the desktop app.
- Desktop app discontinued: its code (Electron, Python engine, tests and installer automation) left the repository and is preserved in the [`desktop-final`](https://github.com/criaugu/tusab/tree/desktop-final) tag. The 1.0.x releases stay published as history, with no further fixes.
- CI tests the extension on Windows, macOS and Linux and audits the accessibility of the screen served by the plugin (pa11y-ci, light and dark theme).

**v0.6.0 (2026-11-18)** — First version of the extension in the repository (not published as a package).

- MCP server over stdio with 15 tools: search with citations (`tusab_buscar`), reading a source and an original, YouTube extraction, text files, public sources, study memory and spaced repetition, weekly news, token savings, status and opening the screen.
- Tusab screen served on `127.0.0.1` with a per-session key, `Host` and `Origin` checked, no CORS and CSP `'self'`: the desktop app interface built in extension mode.
- YouTube extraction engine in Node, with the same on-disk format as the desktop app; official yt-dlp downloaded with a SHA-256 check; automatic channel updates every hour.
- Documents (PDF with page markers, DOCX, XLSX, CSV, TXT/MD, FHIR, web page), originals stored with type checked by signature, images sent to the AI without EXIF/GPS.
- Exports (zip, XLSX, PDF) and `.tusab` compatible with the desktop app both ways, with optional originals.
- 70 public sources across 11 areas, the same registry as the desktop app.
- Prompt Library: 21 prompts in 6 categories, fixed search and citation rules, "My prompts" with folders.
- Three languages (pt, en, es) on the screen, in plugin messages, tool titles and "+" shortcuts.
- Locally estimated token savings, with a command-line test (`medir-tokens`).
- `.mcpb` package with `LICENSE`, `TRADEMARK.md` and `THIRD_PARTY_NOTICES.txt`.

## Desktop app (discontinued on 2026-11-19)

**v1.0.64 (2026-10-27)** — Optional telemetry is recorded again: the Clarity ID pointed to a mobile app project; it now uses a Site project, with strict masking.

**v1.0.63 (2026-10-27)** — Optional telemetry moves from PostHog to Microsoft Clarity. Still opt-in, with screen content masked on the computer; anyone who had accepted is asked again.

**v1.0.62 (2026-10-27)** — Scrolling fix in the expanded chat; Electron 44.9.3 and updated dependencies.

**v1.0.61 (2026-10-21)** — From 26 to 70 public sources across 11 areas: case law (STF, TCU, TST), Brazil's Senate and Chamber, health (PAHO, WHO, Fiocruz, ANVISA), World Bank, NASA, Hugging Face and more. New **Education** (theses and teaching materials) and **Open data** (about 40 government portals in Brazil and abroad) areas. Teacher and Specialist profiles can now search public sources. Search accepts several sources at once, with filters by region, content type and institution. Chat tables are easier to read and can be downloaded as a spreadsheet (.xlsx) or copied as CSV.

**v1.0.60 (2026-10-20)** — Lighter installer and app: about 240 MB less on disk and a Windows installer about 50 MB smaller. Gemini now uses Google's current official SDK, with the same key. On Windows, the installer now limits the length of the chosen folder path, since long paths made automatic updates hang.

**v1.0.59 (2026-10-20)** — App foundation updated to Electron 44, with the accumulated Chromium and Node.js security fixes. Nothing changes in day-to-day use: your bases, conversations and API keys stay where they were.

**v1.0.58 (2026-10-18)** — The Windows installer includes the app's engine again: versions 1.0.42 to 1.0.57 shipped without the embedded Python, and the app didn't work on Windows. The macOS installer gets smaller, without the semantic reranking stack, which was already not part of the standard Windows version. Security fixes in components used by automatic updates and optional telemetry.

**v1.0.57 (2026-09-28)** — Protection against instructions hidden in indexed documents (indirect prompt injection): malicious content in a video, PDF, or text file is no longer followed as a command by the assistant; when an answer still looks influenced this way, a warning appears in the chat. Dependencies updated, including React and axios (with a security fix).

**v1.0.56 (2026-09-02)** — Fixed the automated accessibility audit in CI, which had been failing since v1.0.55.

**v1.0.55 (2026-08-30)** — OpenRouter as a new free chat provider; search index storage migrated to LanceDB (ranking is still BM25, no perceptible change in answer quality); Especialista profile can hide the Study Mode card on the home screen; tables and lists in assistant replies no longer render glued together on screen; contrast and keyboard focus improvements.

**v1.0.54 (2026-08-22)** — Thumbs-down in chat now has a real effect: it accumulates a per-project counter that widens the search instead of just discarding the response.

**v1.0.53 (2026-08-14)** — Keyboard shortcuts with `⌘` (Cmd) on macOS; a saved flashcard modal now opens the full review experience (flip card, rate); fixed a chat search bug that ignored the actual question term in bases with a lot of formal text; per-file indexing progress with working cancellation; fixes to the expanded chat, a checkbox, and i18n.

**v1.0.52 (2026-08-14)** — Intent routing in chat: questions about the base itself ("how many videos does this base have?", "when was it indexed?") answer with real data from disk, no LLM call; pure calculation questions ("what's 15+27?") are solved by a safe arithmetic evaluator, no LLM or search; automatic retry in Broad Search before showing "not found". macOS keyboard shortcuts documented in Help.

**v1.0.51 (2026-08-12)** — YouTube video chapters longer than 3000 characters were being truncated in the search index and chat citation; now split into multiple parts, with continuity preserved.

**v1.0.50 (2026-08-10)** — Single LLM client factory in chat (fixes a real drift in the Gemini fallback list); full reset now available to every profile, not just Specialist.

**v1.0.49 (2026-08-10)** — Vector search (embeddings via Ollama `nomic-embed-text`) as a complement to BM25+FTS5+CrossEncoder in chat, active in Broad Search with optional one-click download.

**v1.0.46–47 (2026-08-07/09)** — Release fixes (race condition between the Windows and macOS builds) and full Overview translation.

**v1.0.44–45 (2026-08-07)** — Real, persisted audio player for Study Mode summaries, fixed unwanted horizontal scroll in the side menu.

**v1.0.42–43 (2026-08-06/07)** — Complete Study Mode (flashcards with SM-2, summaries, post-its), playlist selection and date filter in extraction, support for Ollama models with native reasoning (thinking), "Agent" renamed to "Assistant" throughout the interface.

**v1.0.41 (2026-07-31)** — macOS installer (Apple Silicon), search public sources by knowledge area (arXiv, OpenAlex, FHIR and others), standalone web page reader, code published under the Elastic License 2.0.

**v1.0.38–40 (2026-07-24/27)** — Automatic legal document recognition, per-sentence graded confidence in chat, MCP Server exposed in the interface.

For the full detail, including internal CI and infrastructure fixes, see [CHANGELOG.md](https://github.com/criaugu/tusab/blob/main/CHANGELOG.md).
