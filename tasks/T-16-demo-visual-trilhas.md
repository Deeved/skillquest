# T-16 Fontes e tela de Trilhas da demonstração

## Objetivo
Dar à demonstração (docs/demo.md) as fontes locais da referência e a tela de trilhas conforme `referencia/B-Trilhas`: uma trilha por vez, escolhida num seletor por papel, com ilustração e animações.

## Depende de
T-13 e T-14. Vem antes da T-15.

## Ler antes
- AGENTS.md, docs/demo.md, docs/workflow.md, tasks/T-13-demo-visual.md
- web/ e web/src/app/demo/content/ (README, JSON e `referencia/B-Trilhas`, como referência visual e dados)

## Escopo
- Fontes: `web/public/fonts/` com `inter.ttf`, `space-grotesk.ttf`, `OFL-Inter.txt` e `OFL-SpaceGrotesk.txt` (fontes oficiais, SIL OFL 1.1), colocados pela pessoa responsável e integrados sem alteração. As duas são variáveis; um `@font-face` de cada, com a faixa de pesos, `font-display: swap` e fontes do sistema como reserva. Inter no texto; Space Grotesk em h1, h2 (inclusive a marca) e no nome do papel nos cartões. Servidas só pela própria aplicação, sem recurso externo.
- Isto substitui, só quanto às fontes locais, a orientação "Use fontes do sistema" de `content/README.md` e da T-13.
- `/trilhas`: faixa de destaque com ícone, "Conheça as trilhas", o texto "Veja cada papel. Na demonstração, todas as trilhas estão abertas." e o botão "Pausar animações" / "Retomar animações".
- Seletor com os cinco papéis em cartões (`button` com `aria-pressed`, num grupo rotulado), uma trilha por vez. Back-end começa selecionado. A seleção é indicada por borda, marcação e texto ("Selecionada" / "Ver detalhes"), não só por cor. Substitui os atalhos internos e a página longa.
- Ilustração de cada papel copiada da referência (SVG sem texto), em `TrackIllustration`, com `aria-hidden`.
- Detalhes em duas colunas (uma no celular): o que esse papel faz e como você participa | "O que você vai avaliar", com a nota e os marcadores da referência.
- "Seu caminho na trilha": desafio atual, com a competência e "Abrir desafio"; os demais "Em breve", sem link.
- Animações em CSS da referência. O botão pausa as animações contínuas das ilustrações e desliga as de entrada; com `prefers-reduced-motion: reduce`, nenhuma animação nem transição roda e o botão fica oculto.
- Estado em memória em `DemoStateService`: `selectedTrack` e `animationsPaused`.

## Decisões do plano (aprovado em 29/11/2026)
1. O botão de pausa não usa `aria-pressed`, porque o rótulo já muda. Os cartões do seletor usam `aria-pressed`.
2. A pausa se mantém ao navegar.
3. Com `prefers-reduced-motion: reduce`, o botão de pausa fica oculto.
4. A trilha selecionada e a pausa se mantêm depois de "Sair", até recarregar. O reinício fica para a T-15.
5. O título da faixa é h2: o h1 continua sendo a marca única da barra superior (T-13).

## Fora do escopo
- Inscrição, escolha de várias trilhas, confirmação, avisos sobre lançamento ou datas e controles do protótipo.
- Ilustrações dos desafios (T-15) e qualquer mudança no comportamento do desafio.
- `content/`, AGENTS.md, dependências, package.json, package-lock.json, angular.json e arquivos protegidos. Em docs/, só docs/demo.md.

## Critérios de aceite
1. Uma trilha por vez; Back-end começa selecionado; a seleção se mantém ao navegar.
2. Textos de trilha e desafio só vêm de `content/`, sem cópia no código nem nos testes.
3. Seletor por teclado, com o estado anunciado e indicado além da cor, e foco visível.
4. Pausa com rótulo alternado, sem `aria-pressed`, mantida ao navegar; nenhuma animação com movimento reduzido.
5. Sem inscrição; "Abrir desafio" leva a `/desafio/:id`; os demais passos são "Em breve", sem link.
6. Fontes só locais; nenhum innerHTML, armazenamento no navegador, rede ou recurso externo.
7. O make verify passa, sem mudar os limites.

## Verificação
- make verify.
- Manual: visual em computador e celular; teclado e leitor de tela no seletor; `prefers-reduced-motion`; fontes carregadas de `/fonts/` (aba de rede do navegador).

## Revisão
Normal. Plano aprovado pela pessoa responsável em 29/11/2026, com o ajuste 1 acima.

## Pare e pergunte se
- For preciso alterar `content/`, dependências, angular.json, arquivos protegidos ou outro documento de docs/.
