# Arquitetura

## Arquitetura (Plano)
- Web em Angular, API em Go e PostgreSQL.
- A API grava a resposta e a coloca numa fila no próprio PostgreSQL (`FOR UPDATE SKIP LOCKED`).
- O revisor é um processo Go separado, que chama a API do Claude.
- O agente avalia os critérios. Quem decide o resultado é o back-end, por regras fixas. Em falha da chamada ou falta de saldo, a entrega continua em avaliação e é tentada de novo quando possível; se não resolver, o responsável é avisado e uma pessoa decide. A recompensa só sai com o resultado final "Aprovado", uma única vez.
- Assistente e avaliador usam chamadas, instruções e históricos separados. O processo que atende o assistente está pendente (veja [open-items.md](open-items.md)). Toda chamada parte do servidor.
- Estados de uma entrega: `received`, `evaluating` (inclusive durante as novas tentativas depois de uma falha), `awaiting_human` (a falha não se resolveu e uma pessoa decide; o participante vê "Em revisão humana") e `completed`. A causa da falha não vai ao participante. Uma entrega `completed` tem resultado `approved` ou `changes_requested` (nomes provisórios). A contestação não muda o estado: a entrega continua `completed`, com a contestação registrada. Veja as regras 1 e 5 de [product.md](product.md#regras-dos-desafios-decidido).
- A tentativa fica presa à versão do desafio em que começou, e a entrega aponta para essa versão. Uma versão publicada não muda; correções geram uma versão nova. A supervisão vê o material da versão da entrega, nunca o atual. Decisões são acrescentadas ao histórico, sem apagar as anteriores.
- A recompensa é liberada uma única vez por pessoa e desafio.
- A tela de resultado consulta o andamento periodicamente.
- A API aplica os tamanhos máximos, o contrato os registra e a tela mostra contador (veja [security.md](security.md#tamanhos-máximos-decidido)).
- As orientações ao participante são texto fixo da web, iguais em todos os desafios, sem campo na API.
- Grupos de tabelas sugeridos: acesso; conteúdo; entrega; revisão; evolução; perguntas ao assistente e consumo da API.
- As rotas estão em `contracts/openapi.yaml`, definido na T-05 para o modelo de julgamento e ajustado na T-07. Os pontos sem decisão estão marcados com `x-pending` e listados em [open-items.md](open-items.md).

## Veja também
O bloqueio de gasto está em [spend-limit.md](spend-limit.md), e a segurança em [security.md](security.md).
