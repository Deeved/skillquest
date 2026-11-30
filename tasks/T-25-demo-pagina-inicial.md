# T-25 Página inicial pública da demonstração

## Objetivo
Dar à demonstração (docs/demo.md) uma página inicial pública em "/", antes da entrada, com o visual de `referencia/B-Entrada`, deixando claro o que é só do piloto.

## Depende de
T-13 a T-19.

## Ler antes
- AGENTS.md, docs/demo.md e docs/product.md.
- `web/src/app/demo/` e `content/referencia/B-Entrada.dc.html.txt`, só como dado visual e de texto. Não foram copiados Google Fonts, `localStorage`, scripts nem a mensagem entre abas.

## Escopo
- Rotas:
  - `''` com `pathMatch: 'full'` abre a `HomePage` pública ("Página inicial · SkillQuest (demonstração)") e vem antes do grupo protegido, que perdeu o filho `'' → meu-trabalho`.
  - As telas protegidas mandam para `/entrar`. `**` vai para "/", com ou sem entrada. "Sair" continua indo para `/entrar`.
  - A entrada tem o link "Voltar à página inicial".
  - Os links usam `routerLink`. "Pular para o conteúdo" leva o foco ao `main#inicio` sem seguir a âncora, por causa do `<base href="/">`.
- Topo: a barra global (marca e selo "Demonstração") não mudou. Abaixo dela, a página tem o grupo "Tema da plataforma", com os três temas, `aria-pressed` e `DemoStateService.setTheme`, e o botão "Entrar".
- Destaque (`h2`): "Entrar na demonstração", mais o aviso "Esta é uma demonstração: o conteúdo é fictício e a avaliação é simulada." Para quem já entrou, os dois botões viram "Ir para Meu trabalho".
- Exemplo animado:
  - O caso é o de Back-end.
  - A parte animada fica em `aria-hidden`. A versão completa em texto fica sempre na leitura de tela e só aparece na tela com movimento reduzido.
  - O resultado tem a marca "Exemplo simulado".
  - A pausa é o `animationsPaused` do serviço, a mesma de Trilhas, com o botão "Pausar animação" / "Retomar animação", sem `aria-pressed`.
- Seções (`h3`, passos em `h4`), com os avisos em texto junto do título:
  - "Do desafio à competência": "Previsto para o piloto. Nesta demonstração não há calendário, revisão real nem contestação: o retorno é um exemplo simulado."
  - "Trilhas do lançamento": "Previsto para o piloto: 3 desafios por trilha. Esta demonstração tem um desafio fictício em cada." Em cada trilha: "Único desafio desta trilha na demonstração."
  - "Uso de IA": "Previsto para o piloto; não está nesta demonstração."
  - "Seu ritmo, sem ranking individual": sem aviso de seção. Itens: "Não há ranking individual, nem no piloto nem nesta demonstração.", "Pedir dica não reduz a recompensa, no piloto e também nesta demonstração." e "Entregas atrasadas são aceitas até o fim. Previsto para o piloto; não está nesta demonstração.", com o aviso visível no próprio item.
- Texto de desafio:
  - O caso do exemplo (cenas e versão em texto) fica em `content/demo-home.json`.
  - Título, nomes das etapas, rótulos de decisão, resultado, competência, item, papéis, tecnologias e títulos das trilhas vêm de `demo-content.json`.
  - Os ícones das trilhas são do papel, não do caso, e ficam no componente.
- Animação:
  - O exemplo repete em ciclo de 30 s.
  - Pausar congela a cena atual com o mesmo visual: cenas, barra de etapas, marca, "Primeira decisão salva" e avatar param com `animation-play-state: paused`. "Retomar animação" continua do mesmo ponto, sem recomeçar.
  - As cenas trocam sem transição de opacidade (`step-start`): cada cena fica totalmente opaca durante o seu intervalo e some um instante depois de a seguinte começar. As cenas têm fundo opaco e a mesma altura, e "Primeira decisão salva" aparece inteira de uma vez (`step-end`). Pausada em qualquer instante, a cena está legível, sem vão em branco, transparência parcial ou duas cenas visíveis. Só a entrada da cena tem um pequeno movimento.
  - Aberta já pausada (por exemplo, pausada em Trilhas), mostra a primeira cena, completa e parada. "Retomar animação" começa a animar.
  - Texto das etapas inativas (opacidade 0,65) conferido por cálculo: 5,22:1 no Padrão, 6,86:1 no Noturno e 8,63:1 no Alto contraste.
  - Com `prefers-reduced-motion`, nada se move, o texto aparece e o botão de pausa some.
  - As outras seções animam no máximo uma vez, ao aparecer (IntersectionObserver), e só em posição e escala, nunca em opacidade. O conteúdo aparece sem depender do observador nem do fim da animação.
  - Pausar encerra as animações de entrada em curso, e as seções não animam mais depois disso.
- Estilos em `demo-theme.css`, todos dentro de `.home-page` ou com classes `home-*`, mais `.login-back` para o link da entrada.

## Decisões do plano (aprovado em 29/11/2026)
1. O título principal continua sendo o `h1` da barra global. `app.html` e `app.ts` não mudaram.
2. A pausa é o `animationsPaused` do serviço.
3. Entram os textos "Único desafio desta trilha na demonstração." e "Exemplo simulado" no lugar de "Depois da revisão".
4. "Seu ritmo": sem aviso de seção, com o aviso no item das entregas atrasadas.
5. Pausada ao abrir, a página mostra a primeira cena, completa e parada. Pausar não esconde conteúdo das seções.
6. Depois do teste na tela, decisão do dono do produto (29/11/2026): pausar congela a cena atual com o mesmo visual, em vez de trocar o exemplo pela versão em texto. Substitui o trecho anterior. O conteúdo é visível por padrão. O CSS novo não muda Trilhas, a entrada nem o desafio.

## Diferenças em relação à referência
- Sem Google Fonts, `localStorage`, evento `storage` nem scripts. O tema é o do serviço, em memória.
- A marca SkillQuest não se repete: fica só na barra global. As ações ficam numa faixa abaixo dela.
- "Entrar no piloto" virou "Entrar na demonstração", e os botões mudam para quem já entrou.
- "Depois da revisão" virou "Exemplo simulado". "Mantém a decisão" virou "Manter a decisão", o rótulo do conteúdo.
- O botão de pausa não tem `aria-pressed`.
- As cenas trocam sem transição de opacidade, e a entrada da cena se move 6 px em vez de 10 px.
- As animações de entrada não mexem na opacidade e não desenham os traços dos ícones. O primeiro item de "Seu ritmo" é novo, com ícone próprio.
- Os níveis de título são `h2`, `h3` e `h4`, e entram os avisos de plano.

## Fora do escopo
- Qualquer mudança no piloto, no `DemoStateService`, em `app.html` ou `app.ts`, nas fontes, nas dependências, no contrato, nas migrações, em compose.yaml, docker/, scripts/, Makefile, .github/ e AGENTS.md.

## Critérios de aceite
1. Rotas, guard, botões e link de volta como no escopo.
2. Tema com `aria-pressed`, ligado ao estado da demonstração.
3. Avisos de cada seção em texto, junto do título.
4. Pausa, versão em texto, movimento reduzido e animação única como no escopo.
5. Testes ajustados só onde dependiam da rota antiga.
6. make verify passa.

## Testes ajustados
- `demo.routes.spec.ts`, "sem entrada, %s leva a /entrar": saiu o `'/'`, que agora é público. Um teste novo cobre a página inicial.
- `demo.routes.spec.ts`, "endereço desconhecido…": passou a esperar "/" com e sem entrada.
- `home.page.spec.ts`, página aberta já pausada (depois da decisão de congelar a cena): o comentário que dizia que a versão em texto é a que aparece foi trocado. O teste passou a conferir que a parte animada continua na página, em `aria-hidden`, começando pela primeira etapa, e que depois de retomar é o mesmo elemento. As verificações da versão em texto, do rótulo, de `data-paused` e das seções continuam.
- Novo teste em `home.page.spec.ts`: pausar no meio mantém a parte animada e as cenas (os mesmos elementos, sem `hidden`), e retomar não as recria.

## Verificação
- make verify.
- Manual: 1280 e 320 px; os três temas, inclusive hover e foco no Alto contraste; teclado e leitor de tela no exemplo; `prefers-reduced-motion`; página aberta já pausada; Trilhas, entrada e desafio sem mudança visual.

## Revisão
Reforçada. Plano aprovado pela pessoa responsável em 29/11/2026, com as respostas acima. Resultado aprovado pela pessoa responsável em 29/11/2026.

## Pare e pergunte se
- For preciso mudar o comportamento de outras telas, dependências ou arquivos protegidos.
