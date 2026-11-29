# T-07 Decisões do dono do produto: avaliação, contestação, supervisão, entrada e dados

## Objetivo
Registrar nos documentos as decisões de 28/11/2026 e ajustar o contrato da API a elas.

## Depende de
T-05.

## Ler antes
- docs/product.md, docs/architecture.md, docs/security.md, docs/spend-limit.md, docs/first-version.md,
  docs/roadmap.md, docs/proposals.md e docs/open-items.md.
- contracts/openapi.yaml e web/contract-check/.

## Escopo
- Parte A: documentos. Em open-items.md, retirar só o que foi resolvido e registrar as novas pendências.
- Parte B: contrato e testes do contrato (relato de IA opcional, supervisão sem o relato, casos e rotas
  da fila, decisão da contestação e da conferência, estados, erros novos e tamanhos máximos).

## Fora do escopo
- Implementar rotas, telas, banco ou revisor. Decidir pendências. Mudar o AGENTS.md.

## Critérios de aceite
1. Os documentos refletem as decisões, e as pendências que continuam abertas estão em open-items.md.
2. Nenhuma resposta da supervisão traz texto de critérios privados, gabarito, perguntas ao assistente
   ou relato de uso de IA, e um teste falha se um desses campos aparecer.
3. Um teste falha se um campo novo exigido pelas decisões sumir do contrato.
4. O contrato registra os tamanhos máximos decididos.

## Verificação
- make verify, inclusive sem rede.

## Revisão
Reforçada. A parte A e a parte B são revisadas separadamente, num único ramo.

## Pare e pergunte se
- Faltar um limite ou regra, houver conflito entre decisões ou for preciso dependência nova.
