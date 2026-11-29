# Produto

## Objetivo (Decidido)
SkillQuest ("Suba de nível na prática") é uma plataforma gamificada de aprendizado em desenvolvimento de software para membros de TI. Os desafios devem ser realistas, e a evolução na plataforma deve fazer diferença no trabalho do dia a dia.

Para os perfis de desenvolvimento, o centro é o julgamento: avaliar soluções para problemas reais e decidir o que pode ser adotado, e por quê.

## Produto (Decidido)
- Perfis previstos, a princípio: Back-end, Front-end, Mobile, PO, Scrum Master, QA, Designer e Arquiteto/Tech Lead.
- Níveis de 1 (inicial) a 3 (experiente). No lançamento, só o nível 1.
- Trilhas do lançamento: Back-end, Front-end, Mobile, QA e PO, com 3 desafios cada. Cada pessoa pode fazer mais de uma.
- Ritmo: um desafio por trilha a cada 2 semanas.
- Piloto com no máximo 15 pessoas, com login por e-mail e senha.
- Avatar 2D.
- Um agente de IA Claude cria o material e faz as revisões. A supervisão humana segue as [regras dos desafios](#regras-dos-desafios-decidido).
- Tecnologias: plataforma e desafios de back-end em Go, front-end em Angular e mobile em Flutter. QA e PO não têm tecnologia definida.
- Layout: versão B. A pessoa pode escolher o tema de toda a plataforma entre o padrão e mais dois. Menu com ícones e grupo "Configurações".
- As telas não têm ranking, pontos nem sequências diárias. Dados fictícios aparecem identificados como exemplo.

## Telas e uso de IA (Plano)
- As telas informam que o uso de IA é permitido e mostram o limite do assistente.

## Desafio de desenvolvimento (Decidido)
A pessoa recebe um cenário de trabalho e uma solução feita por IA. Responde na própria tela, sem escrever nem executar código, em cinco etapas:
1. **Investigar** o pedido, a solução e as evidências.
2. **Apontar** o que preocupa, com o risco e a consequência.
3. **Decidir:** adotar, adotar com mudanças ou rejeitar, com justificativa.
4. **Verificar:** dizer o que precisa ser conferido antes da liberação.
5. **Reavaliar** com uma informação nova e manter ou mudar a decisão. A primeira decisão é salva antes de a informação aparecer.

Vale também para QA e PO (decidido em 29/11/2026): a pessoa avalia uma solução feita por IA para um problema ligado ao seu papel e responde na tela, nas cinco etapas. QA e PO continuam usando critérios escritos.

## Orientações ao participante (Decidido)
Visíveis ao participante e iguais em todos os desafios. Os critérios de cada desafio continuam privados e precisam ser compatíveis com elas. Valem também para QA e PO, sem mudança no texto (decidido em 29/11/2026).

1. **Investigar:** separar o que as evidências mostram do que não mostram.
2. **Riscos:** ligar cada risco ao material e explicar a consequência.
3. **Decisão:** ser coerente com os riscos apontados.
4. **Verificação:** ser capaz de revelar o problema apontado.
5. **Reavaliação:** considerar a informação nova e explicar por que mantém ou muda.

## Uso de IA pelo participante (Decidido)
- É permitido, inclusive com ferramentas de fora da plataforma.
- A pessoa pode contar como usou. O relato é opcional, não vai para o avaliador nem para quem analisa casos e não altera o resultado. Serve para melhorar a interação com a IA, em análise sem nome.
- A plataforma tem um assistente que explica conceitos, tira dúvidas e mostra caminhos, sem entregar a resposta.
- O limite é de 2 perguntas por tentativa e no máximo 6 por pessoa em cada desafio.
- O assistente não tem acesso ao gabarito. Isso reduz o risco de entregar a resposta, mas não o elimina.
- O limite vale só para o assistente da plataforma. Ferramentas externas não são controladas.

## Regras dos desafios (Decidido)
Em 28/11/2026, as regras 3, 5, 7 e 8 foram revisadas para o modelo de julgamento e, depois, as regras 1, 2, 3, 4, 5, 6 e 7 foram revisadas para a avaliação automática e a contestação.

1. **Aprovação:** cumprir todos os critérios obrigatórios. O resultado é "Aprovado" ou "Ajustar" e sai automaticamente: o agente avalia os critérios e o back-end decide por regras fixas. Com dúvida ou sinal de manipulação, o resultado é "Ajustar", nunca "Aprovado", e a pessoa pode contestar. O participante não vê a sinalização.
2. **Prazo e liberação:** cada ciclo dura 2 semanas. Entregas atrasadas continuam aceitas até o fim do piloto. O próximo desafio da trilha só libera depois de "Aprovado" no anterior e quando chegar a data prevista. Uma trilha não bloqueia outra.
3. **Tentativas, dicas e assistente:** tentativas sem limite, com uma tentativa aberta por desafio, do começo até sair o resultado. A tentativa mantém a versão do desafio em que começou. Novas tentativas mantêm as cinco etapas; na etapa 5, avalia-se se a decisão final considera a informação nova, sem exigir mudança. São 3 dicas liberadas uma a uma, sem reduzir a recompensa. O assistente aceita 2 perguntas por tentativa e no máximo 6 por pessoa em cada desafio, e fica indisponível quando o bloqueio de gasto é acionado.
4. **Recompensa:** a aprovação registra a competência e libera um item de avatar, uma única vez, inclusive quando a aprovação vem de uma contestação.
5. **Revisão:** regras fixas conferem o que a pessoa marca. O agente Claude avalia as explicações, critério por critério, cita o trecho da resposta que justifica o resultado e sinaliza tentativas de manipulação. Em QA e PO, ele usa os critérios escritos. Se a chamada falhar ou faltar saldo, a entrega continua em avaliação e há nova tentativa quando possível. Se não resolver, o responsável é avisado, o participante vê "Em revisão humana" e uma pessoa decide. A causa da falha não é mostrada ao participante. É o único caso em que uma pessoa decide o resultado sem ter havido contestação. Esse resultado pode ser contestado, como o de qualquer entrega concluída.
6. **Supervisão humana:** uma pessoa analisa as contestações, as falhas não resolvidas e a primeira aprovação de cada versão do desafio. Veja [Supervisão](#supervisão-decidido).
7. **Validação do material:** antes da publicação, cada desafio é testado com uma resposta correta e outra com erros, e uma pessoa confere o resultado. Antes do piloto, também é obrigatório testar o avaliador com ao menos 30 entregas de referência, sem aprovação indevida. As entregas de referência ficam fora deste repositório.
8. **Segurança:** use apenas dados fictícios e nenhum código da empresa. Nada enviado pelo participante é executado. O agente e o assistente tratam o texto do participante como conteúdo e não seguem instruções nele que tentem mudar as regras deles.
9. **Ranking:** não há ranking individual no piloto.

## Contestação (Decidido)
- Vale para entrega concluída, com "Aprovado" ou "Ajustar". Uma por entrega.
- A resposta humana é obrigatória e traz o resultado, o retorno ao participante (corrigido se preciso) e uma justificativa interna. O participante não vê a justificativa.
- "Ajustar" pode virar "Aprovado". Uma aprovação nunca é retirada.
- A contestação não muda o estado da entrega: ela continua concluída, com a contestação registrada.
- A recompensa continua sendo liberada uma única vez.

## Supervisão (Decidido)
- Casos: contestação, falha não resolvida e conferência da primeira aprovação de cada versão do desafio.
- A conferência da primeira aprovação acontece depois, sem segurar o resultado. Ela não retira a aprovação; pode levar à correção do retorno, do avaliador ou do material.
- Os casos trazem a resposta da pessoa e o material da versão que ela viu: título, pedido, cenário, solução da IA, evidências, itens marcáveis e informação da etapa 5.
- Trazem o código de cada critério avaliado e a versão do desafio. A pessoa consulta o texto dos critérios fora da plataforma.
- Nunca trazem texto de critérios privados, gabarito, perguntas ao assistente, relato de uso de IA nem o nome ou o e-mail do participante.
- Ninguém revisa a própria entrega ou contestação. No piloto, quem supervisiona não participa.

## Veja também
O bloqueio de gasto está em [spend-limit.md](spend-limit.md).
