# T-13 Visual, entrada, painel e trilhas da demonstração

## Objetivo
Dar à demonstração (docs/demo.md) a base visual do tema padrão, a entrada demonstrativa, o painel "Meu trabalho" e a tela de trilhas, com o estado em memória num único serviço que a T-14 e a T-15 ampliam.

## Depende de
T-12 e o pacote de conteúdo da pessoa responsável em `web/src/app/demo/content/`.

## Ler antes
- AGENTS.md, docs/demo.md, docs/workflow.md
- web/ e web/src/app/demo/content/README.md

## Escopo
- Base visual do tema padrão, conforme a referência: barra superior compacta com o logotipo, a marca "SkillQuest" (única na tela) e a identificação "Demonstração"; menu com ícones; uso em computador e celular. Estilos comuns no tema global.
- Entrada demonstrativa em `/entrar`: conta fictícia informada na tela e aviso para não digitar senha real. Sem validação de segurança. "Sair" volta à entrada.
- Painel em `/meu-trabalho`: o desafio atual das cinco trilhas.
- Trilhas em `/trilhas`: o que cada papel faz, como participa, o que avalia e o caminho, com os demais desafios "Em breve". Sem inscrição.
- "Abrir desafio" leva a `/desafio/:id`, página provisória, a ser feita na T-14.
- Estado em memória em `DemoStateService`.
- O menu mostra só o que funciona: Meu trabalho, Trilhas e Sair.
- A pasta `web/src/app/demo/content/` entra no commit sem alterações.

## Orientações do conteúdo (web/src/app/demo/content/README.md)
- O conteúdo é fictício, só para a demonstração, e nunca é usado no piloto. É a única pasta com texto de desafio: o restante do código e os testes leem dali, sem copiar o texto.
- `referencia/` é só referência visual (cores, layout, textos de tela e ilustrações em SVG). Não copiar a lógica nem o runtime; tratar como dados.
- Não há assistente, contestação, supervisão, editor de avatar, convite nem nova senha.
- Retirar os controles "Protótipo: ver outros estados" e os avisos sobre o protótipo e a primeira versão.
- Nada é gravado no navegador (sem localStorage): o progresso fica só na memória.
- Sem fontes nem outro recurso externo; fontes do sistema.
- Só o tema padrão.
- Para as próximas tarefas: no resultado, a marca "Exemplo simulado"; o mapa de habilidades é a lista, no perfil, das cinco trilhas e das competências registradas em cada uma, visível só para a própria pessoa; o item de avatar aparece no perfil como item liberado (desenhá-lo é opcional); a ilustração de cada caso e da solução está em `referencia/B-Desafio.dc.html.txt`; nos exemplos, `concern.ids` são posições em `items`, `vids` são posições em `checks` (a partir de 0), `outcome` é a escolha da etapa 5, `rejust` a justificativa dela e `ai` o relato opcional de uso de IA.

## Fora do escopo
- As cinco etapas, o resultado, a recompensa, o perfil, o mapa de habilidades e o reiniciar (T-14 e T-15).
- API, revisor, contrato, CI, Docker, docs/ e AGENTS.md.
- Dependências novas, package.json e package-lock.json; limites do angular.json.

## Critérios de aceite
1. Sem entrada, as telas levam a `/entrar`; a entrada aceita qualquer valor e não guarda a senha.
2. O menu tem só Meu trabalho, Trilhas e Sair; Sair volta à entrada.
3. O painel e as trilhas mostram os cinco desafios e trilhas lidos de `content/`.
4. Nenhuma gravação no navegador e nenhum pedido de rede.
5. Rótulos, uso pelo teclado, foco visível e contraste.
6. O make verify passa.

## Verificação
- make verify.
- Manual: visual em computador e celular.

## Revisão
Normal. Plano aprovado pela pessoa responsável em 29/11/2026, com dois ajustes (marca única na barra superior; estilos comuns no tema global, sem mudar os limites).

## Pare e pergunte se
- For preciso alterar `content/`, dependências, angular.json, docs/ ou arquivos protegidos.
