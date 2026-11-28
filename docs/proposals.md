# Propostas

## Propostas ainda não decididas
- Personalização do avatar em camadas, com opções de acessibilidade; itens apenas visuais, sem perda por erro ou ausência.
- Missões em equipe, tempo protegido na jornada e visibilidade do mapa escolhida pela pessoa.
- Sem diagnóstico de nivelamento nem subida de nível no lançamento.
- Piloto de 6 semanas, medindo aprendizado, aplicação no trabalho e experiência.
- Tentativa já enviada não aceita novas perguntas ao assistente (no contrato da T-05: 409 `attempt_submitted`).
- Proteção contra CSRF, no contrato da T-05: token ligado à sessão, entregue por `GET /api/session` e `POST /api/session` e exigido no cabeçalho `X-CSRF-Token` em todo pedido com sessão que altera dados; pedidos sem sessão exigem `Origin` da plataforma e corpo JSON; cookie de sessão com `SameSite=Strict`.
- Tentativa como recurso, no contrato da T-05: a resposta em cinco etapas pertence a uma tentativa, com os estados `drafting`, `decision_saved` e `submitted`.
- Rascunho das etapas 1 a 4, no contrato da T-05: a pessoa salva um rascunho antes de gravar a primeira decisão.
- Contestação só em entrega concluída, no contrato da T-05: antes de `completed` não há resultado para contestar.
- Resultado proposto na supervisão, no contrato da T-05: `proposedResult` usa só os valores do resultado final; a dúvida aparece no motivo do caso.
- Histórico do assistente, no contrato da T-05: a pessoa vê as próprias perguntas e as respostas do assistente na tentativa.
- Retomada da tentativa, no contrato da T-05: `GET /api/challenges/{challengeId}` lista as tentativas da própria pessoa no desafio, com `id`, `state` e `submissionId` quando houver; lista vazia quando não há. Não define quantas podem estar abertas.
- Convite aceito abre a sessão, no contrato da T-05: `POST /api/invitations/{token}/accept` abre a sessão e não devolve `csrfToken`, que vem de `GET /api/session`.
- Situação no painel, no contrato da T-05: `latestSubmission` mostra a última entrega da pessoa no desafio atual de cada trilha.
- Avaliação por critério na supervisão, no contrato da T-05: `assessment` é texto livre, sem valores fixos.
- Motivos da fila da supervisão, no contrato da T-05: `first_review`, `doubt`, `review_failed` e `insufficient_balance`.
