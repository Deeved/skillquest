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
- Histórico do assistente, no contrato da T-05: a pessoa vê as próprias perguntas e as respostas do assistente na tentativa.
- Retomada da tentativa, no contrato da T-05: `GET /api/challenges/{challengeId}` lista as tentativas da própria pessoa no desafio, com `id`, `state` e `submissionId` quando houver; lista vazia quando não há.
- Convite aceito abre a sessão, no contrato da T-05: `POST /api/invitations/{token}/accept` abre a sessão e não devolve `csrfToken`, que vem de `GET /api/session`.
- Situação no painel, no contrato da T-05: `latestSubmission` mostra a última entrega da pessoa no desafio atual de cada trilha.
- Avaliação por critério na supervisão, no contrato da T-05: `assessment` é texto livre, sem valores fixos.
- Casos da fila da supervisão, no contrato da T-07: `failure` (com causa `call_failed` ou `insufficient_balance`), `first_approval` e `appeal`; a fila lista só os casos abertos.
- Rotas da supervisão, no contrato da T-07: `/api/supervision/failures/{failureId}`, `/api/supervision/first-approvals/{checkId}` e `/api/supervision/appeals/{appealId}`, cada uma com a própria rota de decisão ou de conferência; 409 `case_not_open` quando o caso já foi resolvido.
- Conferência da primeira aprovação, no contrato da T-07: `outcome` é `confirmed` ou `correction_needed`; as correções são `feedback`, `evaluator` e `material`; `correctedFeedback` só quando as correções incluem o retorno.
- Contestação na entrega do participante, no contrato da T-07: `appeal` com estado `open` ou `decided`; a decidida traz `appealedResult`; 409 `appeal_already_exists` para a segunda contestação e 409 `approval_not_removable` quando a decisão tentaria retirar uma aprovação.
- Bloqueio e tentativa aberta, no contrato da T-07: 409 `challenge_locked` em `getChallenge`, `releaseHint` e `startAttempt`; 409 `attempt_already_open` em `startAttempt`; `available` no painel.
- Versão do desafio na tentativa, no contrato da T-07: `challengeVersion` em `Challenge`, `Attempt` e `AttemptCreated`.
- Respostas da própria pessoa na tentativa, no contrato da T-07: depois de gravada a primeira decisão, `Attempt` traz `decision`; depois do envio, também `reassessment`.
- Nova senha, no contrato da T-07: `POST /api/password-resets/{token}` troca a senha, responde 204, não abre sessão e encerra as sessões; link inválido, usado ou vencido responde 404 `reset_link_invalid`, sem dizer qual.
- Limite de entrada, no contrato da T-07: a espera depois de 5 erros e o limite por origem respondem 429 `too_many_requests`, com o mesmo corpo.
- Tamanho máximo da senha, no contrato da T-07: 128 caracteres.
