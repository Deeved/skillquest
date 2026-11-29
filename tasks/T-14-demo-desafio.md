# T-14 Desafio completo da demonstração, primeiro no Back-end

## Objetivo
Dar à demonstração (docs/demo.md) o desafio completo, com material, cinco etapas, dicas, exemplos, avaliação simulada, resultado e recompensa, habilitado primeiro no Back-end e montado a partir do conteúdo, para a T-15 só habilitar os outros papéis.

## Depende de
T-13.

## Ler antes
- AGENTS.md, docs/demo.md, docs/product.md (desafio de desenvolvimento), docs/workflow.md, tasks/T-13-demo-visual.md
- web/ e web/src/app/demo/content/ (README, JSON e, em `referencia/`, B-Desafio, B-Resultado e B-Aprovado, só como referência visual e de textos). Onde a referência diverge, vale docs/demo.md e depois o pedido.

## Escopo
- Desafio em `/desafio/back`: material em três partes (pedido e cenário, solução da IA e evidências) e o aviso "Use apenas dados fictícios e nenhum código da empresa."
- Cinco etapas, com nome e orientação lidos do conteúdo. Campos de texto com limite de 2000 caracteres e contador; até 5 riscos.
- Antes de salvar a primeira decisão, navegação livre entre as etapas 1 a 4; a 5 fica fechada. "Salvar primeira decisão" fica na etapa 4 e exige decisão e justificativa.
- A informação nova só é renderizada depois de salvar. Depois disso, as etapas 1 a 4 aparecem como resumo, sem campos.
- Enviar exige manter ou mudar e a justificativa; se mudar, a nova decisão. O relato de uso de IA é opcional.
- 3 dicas, liberadas uma a uma. Sem assistente e sem rascunho.
- Controles "Demonstração: preencher com um exemplo", com os rótulos do conteúdo. Antes de salvar, preenchem toda a resposta; depois, só a etapa 5 e o relato de IA.
- Avaliação simulada: resposta idêntica a um exemplo (a ordem das marcações não importa) mostra o retorno dele. Qualquer outra resposta avisa que o texto não é analisado e pede a escolha do retorno ("Ajustar" ou "Aprovado"), com "Voltar à resposta". Nenhuma regra julga o texto.
- Resultado com a marca "Exemplo simulado", o resultado e o retorno do conteúdo. "Ajustar" oferece nova tentativa, vazia nas cinco etapas e com as dicas já abertas. "Aprovado" mostra a competência e o item de avatar do conteúdo e registra a aprovação em `DemoStateService.approvals` (para a T-15). Sem nova tentativa.
- "Meu trabalho" mostra a situação: "Nenhuma entrega ainda", "Em andamento" ou o último retorno ("Ajustar" ou "Aprovado").
- Estado em memória em `DemoStateService`: resposta, etapa, parte do material, dicas e resultado sobrevivem à navegação.
- Front-end, Mobile, QA e PO seguem com o aviso provisório. A tela é montada a partir do conteúdo; a T-15 só acrescenta os ids em `DEMO_READY_CHALLENGES`.
- A página provisória da T-13 (`challenge-placeholder.*`) foi substituída por `challenge.page.*`, que mostra o mesmo aviso para os desafios ainda não habilitados.

## Decisões do plano (aprovado em 29/11/2026)
1. "Salvar primeira decisão" só na etapa 4, como na referência.
2. A comparação com os exemplos é exata: qualquer diferença no texto, inclusive um espaço, pede a escolha.
3. Depois de "Ajustar", a situação continua "Ajustar" durante a nova tentativa, até o próximo envio.
4. `challenge-placeholder.*` é removido e substituído pela nova página.

Ajustes pedidos na aprovação:
5. Ao escolher "Manter a decisão", a nova decisão é limpa. Escolher "Mudar", selecionar uma nova decisão e voltar para "Manter" deixa a nova decisão vazia, e um exemplo sem outras alterações continua sendo reconhecido.
6. Em "Mudar a decisão", só aparecem as decisões diferentes da primeira decisão salva, e o envio recusa uma nova decisão igual a ela.

## Fora do escopo
- Outros quatro papéis, perfil, mapa de habilidades, edição de avatar e reiniciar (T-15).
- Contestação, prazos, frase sobre o próximo desafio, assistente e rascunho.
- Ilustrações, fontes e animações.
- `content/`, docs/, AGENTS.md, dependências, package.json, package-lock.json, angular.json e arquivos protegidos.

## Critérios de aceite
1. A informação nova não está no DOM antes de salvar a primeira decisão.
2. Depois de salvar, as etapas 1 a 4 não podem ser alteradas, nem pela tela nem pelo serviço.
3. Salvar e enviar validam os campos obrigatórios, com erro anunciado.
4. Cada exemplo leva ao seu retorno; resposta alterada, escrita ou misturada pede a escolha.
5. "Ajustar" → nova tentativa → "Aprovado" com recompensa registrada.
6. O estado é mantido ao navegar.
7. Texto com marcação HTML aparece como texto.
8. Nenhuma gravação no navegador e nenhum pedido de rede.
9. Textos de desafio, exemplos, retornos e recompensas só vêm de `content/`, sem cópia no código nem nos testes.
10. Rótulos, uso pelo teclado, foco visível e levado ao título ao trocar de etapa e ao mostrar o resultado; uso em computador e celular.
11. O make verify passa.

## Verificação
- make verify.
- Manual: visual e teclado em computador e celular; leitor de tela.

## Revisão
Normal. Plano aprovado pela pessoa responsável em 29/11/2026, com os ajustes 5 e 6 acima.

## Pare e pergunte se
- For preciso alterar `content/`, dependências, angular.json, docs/ ou arquivos protegidos.
