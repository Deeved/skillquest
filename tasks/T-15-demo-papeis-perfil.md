# T-15 Outros papéis, ilustrações, perfil e reiniciar da demonstração

## Objetivo
Completar a demonstração (docs/demo.md): habilitar Front-end, Mobile, QA e PO com o fluxo do Back-end, mostrar as ilustrações dos desafios, criar o perfil com o mapa de habilidades e o botão para reiniciar.

## Depende de
T-13, T-14 e T-16.

## Ler antes
- AGENTS.md, docs/demo.md, docs/workflow.md, tasks/T-14-demo-desafio.md, tasks/T-16-demo-visual-trilhas.md
- web/ e web/src/app/demo/content/ (README, JSON, `ilustracoes/` e, em `referencia/`, B-Desafio, B-Perfil e B-Aprovado, só como referência)

## Escopo
- Outros papéis: os cinco desafios usam o mesmo fluxo, montado só a partir do conteúdo. O aviso provisório, `DEMO_READY_CHALLENGES` e `isReady` foram removidos; id desconhecido continua em "Desafio não encontrado".
- Ilustrações: `content/ilustracoes/` (README e 10 SVGs), colocados pela pessoa responsável e integrados sem alteração. Cada SVG é o `templateUrl` de um componente em `challenge/challenge-illustrations.ts`, mostrado com `NgComponentOutlet`: `<id>-caso.svg` em "Pedido e cenário" e `<id>-solucao.svg` em "Solução da IA", num quadro com o fundo `--tint`, como na referência. Sem innerHTML nem bypass; desenho, textos e descrição (`aria-label`) ficam só em `content/`.
- Tema: `--tint`, `--ok-solid`, `--on-ok` e `--warn` com os valores do tema padrão da referência; animação `chega` nas classes `chega1`, `chega2` e `chega3`, desligada com `prefers-reduced-motion: reduce`.
- Perfil em `/perfil`, com entrada obrigatória e item "Perfil" no menu (Meu trabalho, Trilhas, Perfil e Sair): título "Meu perfil", conta fictícia, "Somente você vê seu perfil.", mapa de habilidades (as cinco trilhas, cada uma com as competências registradas ou "Nenhuma competência registrada ainda") e itens de avatar liberados (ou "Nenhum item de avatar liberado ainda."). Dados lidos de `approvals` e do conteúdo. Sem datas, ranking, pontos, desenho ou edição de avatar.
- Resultado "Aprovado": link "Ver no meu perfil".
- Reiniciar: quadro "Controle da demonstração" no perfil, com "Reiniciar demonstração" e confirmação na própria tela ("Confirmar reinício" e "Cancelar"). `DemoStateService.reset()` apaga respostas, dicas, resultados, aprovações, trilha selecionada e pausa, e mantém a entrada. Depois vai para Meu trabalho, com o foco no título.

## Decisões do plano (aprovado em 29/11/2026)
1. O botão de pausa continua só em Trilhas; as entradas das ilustrações dos desafios são desligadas só por `prefers-reduced-motion`.
2. Textos de tela: "Mapa de habilidades", "Itens de avatar liberados", "Nenhum item de avatar liberado ainda.", "Controle da demonstração", a explicação da confirmação, "Confirmar reinício" e "Cancelar".
3. A animação de entrada das ilustrações repete a cada troca da parte do material.
4. O foco no título de Meu trabalho depois de reiniciar é feito sem passar estado pela navegação (nada em `history.state`).

## Fora do escopo
- Desenho e edição de avatar, datas, ranking e pontos.
- `content/`, AGENTS.md, fontes, dependências, package.json, package-lock.json, angular.json e arquivos protegidos. Em docs/, só a frase de "Veja também" de docs/demo.md.

## Critérios de aceite
1. Nos cinco desafios: exemplo incompleto → "Ajustar" → nova tentativa → exemplo completo → "Aprovado", com a recompensa do conteúdo; os desafios não interferem uns nos outros.
2. A ilustração certa em cada parte do material, com a descrição preservada; a informação nova continua fora do DOM antes de salvar.
3. Perfil vazio, parcial e completo, a partir de `approvals` e do conteúdo.
4. Reiniciar com confirmação na tela; cancelar não muda nada; confirmar não deixa estado em nenhum serviço ou componente e mantém a entrada.
5. Menu com Perfil; o perfil exige entrada.
6. Textos de desafio só vêm de `content/`, sem cópia no código nem nos testes.
7. Nenhuma gravação no navegador, pedido de rede ou recurso externo.
8. Teclado, foco visível, uso em computador e celular; estilos no tema global, sem mudar os limites.
9. O make verify passa.

## Verificação
- make verify.
- Manual: visual em computador e celular; teclado e leitor de tela no perfil e na confirmação; `prefers-reduced-motion` nas ilustrações.

## Revisão
Normal. Plano aprovado pela pessoa responsável em 29/11/2026, sem ajustes.

## Pare e pergunte se
- For preciso alterar `content/`, dependências, angular.json, arquivos protegidos ou outro documento de docs/.
