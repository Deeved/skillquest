# T-09 Decisões do dono do produto: QA e PO, teste com pessoas e passo seguinte

## Objetivo
Registrar as decisões de 29/11/2026 (horário de São Paulo) e retirar do contrato as pendências resolvidas.

## Depende de
T-07.

## Ler antes
- docs/README.md, docs/product.md, docs/first-version.md, docs/roadmap.md, docs/open-items.md, docs/workflow.md
- contracts/openapi.yaml (schema Challenge) e web/contract-check/

## Escopo
- QA e PO no formato de julgamento, com critérios escritos; as orientações ao participante valem para eles sem
  mudança no texto.
- Ensaio em formulário ou documento retirado; teste com 3 a 5 pessoas como primeiros participantes, quando o
  piloto estiver pronto, antes de convidar os demais participantes do piloto. Pontos a observar sem mudança; a
  pessoa que confere avalia sem ver antes o resultado do agente.
- Primeira versão com um único desafio na trilha Back-end, agora como decisão (antes era plano).
- Passo seguinte à primeira versão: ampliação para um desafio em cada trilha do lançamento.
- Nova pendência em open-items.md: ordem de construção da ampliação, o que conta como desafio testado e se a
  ampliação acontece durante ou depois do piloto.
- Retirar os dois x-pending de QA e PO do schema Challenge. A versão do contrato continua 0.2.0, porque só
  mudam anotações, sem mudar rotas nem esquemas.

## Fora do escopo
- Critérios, metas ou regras de parada do teste; datas, ordem de construção, critério de desafio testado e
  se a ampliação acontece durante ou depois do piloto.
- Revisão de entregas de QA e PO (continua fora da primeira versão).
- Material de desafio, exemplos, gabaritos e entregas de referência. Outras tarefas.
- Testes novos em web/contract-check: a conferência existente já reprova x-pending sem a pendência em
  open-items.md.

## Critérios de aceite
1. open-items.md não lista mais as duas pendências de QA e PO e lista a pendência da ampliação; o contrato não
   tem mais as duas marcas.
2. first-version.md, roadmap.md e product.md refletem as decisões sem mudar o escopo da primeira versão, o
   lançamento (5 trilhas, 3 desafios cada) nem as 30 entregas de referência antes do piloto.
3. O make verify passa.

## Verificação
- make verify.
- Demonstração temporária, fora do diff: com as pendências retiradas só de open-items.md, o conferidor do
  contrato falha com pending_ref.

## Revisão
Reforçada: altera o contrato. Plano aprovado pela pessoa responsável em 29/11/2026, com ajustes; o resultado é
aprovado antes do commit.

## Pare e pergunte se
- Uma decisão exigir definir algo que segue pendente ou mudar outro arquivo além dos listados.
