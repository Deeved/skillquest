# T-19 Tela do desafio conforme o protótipo e Perfil em Configurações

## Objetivo
Dar à tela do desafio da demonstração (docs/demo.md) o visual de `referencia/B-Desafio`, sem mudar o comportamento, e levar "Perfil" para o grupo "Configurações" do menu.

## Depende de
T-14, T-15, T-17 e T-18.

## Ler antes
- AGENTS.md, docs/demo.md e as "Orientações ao participante" em docs/product.md
- `web/src/app/demo/` e, em `web/src/app/demo/content/referencia/`, B-Desafio (tela) e B-Painel (menu), só como dado visual. Não foram copiados Google Fonts, `localStorage`, o assistente, as abas do painel, "Salvar rascunho" nem o seletor de caso do protótipo.

## Escopo
- Regra principal: muda a apresentação, não o comportamento. O `DemoStateService` não mudou.
- Cabeçalho: faixa `--hero` com a ilustração fixa da referência (igual nos cinco desafios, `aria-hidden`), o caminho "Meu trabalho / papel", o título (`h2`) e o texto de apoio. No topo à direita, o botão "Dicas (n de 3)".
- Painel "Ajuda" (`aside#painel-ajuda`), logo depois do cabeçalho no DOM:
  - Só dicas: "n de 3 abertas. Pedir dica não reduz a recompensa.", a lista "Dica 1. …" e "Ver dica n de 3". Sem assistente e sem abas. Não é modal.
  - O botão tem `aria-expanded` e `aria-controls`. Ao abrir, o foco vai para o título "Ajuda". "Fechar ajuda", o próprio botão e Esc (só com o foco dentro do painel) fecham e devolvem o foco ao botão. Depois da 3ª dica, o foco vai para o título "Ajuda".
  - Fechado, fica com `hidden`. Só `.help-panel:not([hidden])` define `display`.
  - Posição só com CSS, sem altura fixa ligada à barra do topo:
    - O painel fica no fluxo da tela, com `position: sticky; top: 0`.
    - Com a página no topo, começa no alto da tela do desafio, abaixo da barra do topo e da linha "Conta fictícia" (em tela estreita, também abaixo do menu). Não cobre a barra, qualquer que seja a altura dela.
    - Ao rolar, gruda no alto da janela, sem vão.
    - Altura `min(100dvh, 100%)`: a da janela ou a da tela do desafio, a que for menor. O fundo e a borda esquerda vão de onde o painel começa até o fim da janela, com 0 ou 3 dicas, com a página no topo, no meio ou no fim da rolagem. Se o conteúdo não couber, o painel tem rolagem própria.
    - A porcentagem não entra no cálculo das linhas da grade, então o painel não alonga a página nem cria espaço depois da tela do desafio.
    - Com o painel aberto, a tela vira uma grade, e o painel ocupa a faixa e o conteúdo. Acima de 1100 px, ganha uma coluna de 360 px, e o conteúdo abre espaço para ele. Até 1100 px, fica na mesma coluna, por cima do conteúdo, encostado à direita, com `max-width: 100%`.
    - Só enquanto o painel está aberto, o conteúdo principal (`main.content`, via `:has()`) vira uma coluna flexível. Assim, a tela do desafio cresce até o fim da janela quando é mais curta que ela, inclusive numa janela alta. Com o painel fechado, a barra do topo, o menu e as outras telas não mudam.
    - Com a página no topo e o conteúdo mais alto que a janela, o painel tem a altura da janela e começa abaixo da barra. A parte final da rolagem dele aparece depois que a página rola esse tanto.
  - Aparece só na fase de resposta. Fecha ao enviar, ao trocar de desafio e ao sair da tela. As dicas abertas continuam guardadas por desafio.
- Trilha de progresso no lugar dos botões de etapa:
  - Cinco círculos ligados por caminho (pontilhado e percorrido), cada um com o ícone da etapa. As concluídas têm a marca ✓.
  - A etapa 5 é um portão com cadeado e borda tracejada até a decisão ser salva e fica âmbar depois.
  - O avatar salvo (`app-demo-avatar`, dentro de `aria-hidden`) aparece sobre a etapa atual.
  - Continuam botões com os nomes "N. Nome (fechada)/(salva)", o `aria-current="step"`, o `disabled` da etapa 5 fechada e as mesmas regras de navegação.
- Duas colunas: material (proporção 2) e resposta (proporção 3), nessa ordem no DOM. Em tela estreita, uma abaixo da outra. As abas do material têm ícone e continuam com `aria-pressed`. As evidências aparecem em quadros "Evidência n".
- Resposta:
  - Cabeçalho da etapa com ícone, título e subtítulo, e o quadro "O que será observado:" com `steps[].guide` do conteúdo, igual nos cinco desafios.
  - Decisões e reavaliação em blocos com rádio oculto só visualmente (focável, nunca `display: none`). Itens e conferências em cartões com a caixa de marcar visível.
  - A seleção aparece também na borda mais grossa e na marca ✓, inclusive em cores forçadas.
  - Os rótulos dos botões não mudaram ("Enviar", sem "para revisão").
- Mantidos: aviso de dados fictícios (logo depois do cabeçalho) e "Demonstração: preencher com um exemplo".
- Escolha do retorno e resultado: mesmo conteúdo, abaixo do novo cabeçalho.
- Menu: "Perfil" entrou no grupo "Configurações", na ordem Perfil, Avatar e Tema. O grupo abre sozinho em `/perfil`, `/avatar` e `/tema`. "Ver no meu perfil" continua.
- Estilos no `demo-theme.css` global, por causa do limite de 4 kB por componente. Animações curtas, sem repetição infinita e desligadas com `prefers-reduced-motion`.

## Decisões do plano (aprovado em 29/11/2026)
1. O botão "Dicas" aparece só na fase de resposta. Ao enviar, o painel fecha.
2. Depois da 3ª dica, o foco vai para o título "Ajuda".
3. Esc fecha só quando o foco está dentro do painel.
4. O rádio fica oculto só visualmente e a caixa de marcar fica visível. Seleção e foco continuam visíveis em cores forçadas.
5. O aviso de dados fictícios fica acima das colunas, logo depois do cabeçalho.
6. Entram os textos "n de 3 abertas. Pedir dica não reduz a recompensa." e "Dica n.".

## Diferenças em relação à referência
- O título continua `h2` e as etapas `h3`.
- O cabeçalho da etapa vem antes do quadro "O que será observado", para quem chega pelo foco no título ler o quadro em seguida.
- Os botões da trilha usam o texto do botão como nome e `aria-current`, não `aria-label` e `aria-pressed`. A etapa 5 fechada fica desativada, em vez de abrir uma tela própria.
- Rádios e caixas de marcar nativos, em vez de botões com `aria-pressed`.
- Fica "Primeira decisão salva: X" na etapa 5, e o preenchimento de exemplo continua com os dois botões.
- O avatar da trilha é o salvo pela pessoa.
- As animações de entrada do conteúdo de cada etapa e de cada aba (`entra`) não foram trazidas. As da trilha, da marca, do portão e da informação nova foram.

## Fora do escopo
- Qualquer mudança no piloto, no comportamento do desafio e no `DemoStateService`.
- Textos de desafio e `content/`, fontes, dependências, contrato, migrações, compose.yaml, docker/, scripts/, Makefile, .github/ e AGENTS.md.

## Critérios de aceite
1. Cabeçalho, trilha, colunas, cartões e painel conforme a referência, com as diferenças acima.
2. Painel: abrir, fechar, foco, Esc e `hidden` como no escopo; dicas guardadas por desafio.
3. Trilha: nomes, estados, `aria-current`, navegação e avatar como no escopo, sem leitura de ícones e desenhos.
4. Menu com Perfil, Avatar e Tema no grupo, que abre sozinho nas três telas.
5. Os testes existentes do desafio passam sem alteração; os do menu foram ajustados só onde dependiam da ordem antiga.
6. Contraste conferido por cálculo nos três temas.
7. make verify passa.

## Verificação
- make verify.
- Manual: 1280, 1366 e 320 px, com o painel aberto e fechado; os três temas, inclusive hover e foco na etapa atual, nos cartões marcados e no botão Dicas sobre a faixa; teclado e leitor de tela na trilha e no painel; cores forçadas e `prefers-reduced-motion`.

## Revisão
Reforçada. Plano aprovado pela pessoa responsável em 29/11/2026, com as respostas acima. Resultado aprovado pela pessoa responsável em 29/11/2026.

## Pare e pergunte se
- For preciso mudar o comportamento, `content/`, dependências, angular.json ou arquivos protegidos.
- A ilustração do cabeçalho precisar mudar conforme o desafio (ela ficaria em `content/`).
