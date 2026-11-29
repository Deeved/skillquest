# T-08 Desativar a memória automática do agente de desenvolvimento

## Objetivo
O agente de desenvolvimento roda no contêiner sem memória automática. Decidido pela pessoa responsável em
28/11/2026 (horário de São Paulo).

## Depende de
T-02.

## Ler antes
- AGENTS.md, compose.yaml, README.md (seção "Trabalhar com o agente"), docs/workflow.md

## Escopo
- Definir `CLAUDE_CODE_DISABLE_AUTO_MEMORY: "1"` no `environment` do serviço `dev` em `compose.yaml`.
- Registrar a decisão em docs/workflow.md e descrever o efeito no README.md.

## Fora do escopo
- Ler, alterar ou apagar memórias e o login em `/home/dev/.claude`.
- Mudar o volume `claude` ou outros serviços (o `verify` não roda o agente).
- O AGENTS.md e os arquivos de instruções do projeto, que a variável não afeta.

## Critérios de aceite
1. No `dev` recriado, `CLAUDE_CODE_DISABLE_AUTO_MEMORY` vale `1`.
2. O login do agente continua depois de recriar o `dev`.
3. O `make verify` passa.

Os critérios 1 e 2 são conferidos por uma pessoa, no computador, depois do commit: recriar o `dev` encerra a
sessão do agente. Até essa conferência, eles não estão feitos.

## Verificação
- Critério 3: `make verify`, dentro do `dev`, pelo agente.
- Critérios 1 e 2, por uma pessoa, no computador:
  ```sh
  dc config dev | grep CLAUDE_CODE_DISABLE_AUTO_MEMORY   # valor resolvido pelo Compose
  dc up -d dev                                             # recria o dev (o environment mudou)
  dc exec dev printenv CLAUDE_CODE_DISABLE_AUTO_MEMORY     # deve mostrar 1
  dc exec dev claude --permission-mode manual              # não deve pedir login de novo
  ```
- Observação, não critério: no agente, `/memory` deve indicar a memória automática desligada. Não foi conferido
  como essa tela mostra isso na versão fixada.

O `make verify` não confere: a validade do `compose.yaml`, a chegada da variável ao `dev`, o efeito dela no
Claude Code, configurações no volume `claude` que possam contrariá-la e as memórias gravadas antes, que continuam
no volume.

## Revisão
Reforçada: o ambiente define os limites dos agentes. Plano aprovado antes da mudança; resultado aprovado depois.

## Pare e pergunte se
- For preciso apagar memórias existentes, mexer no volume `claude` ou mudar outro serviço.
- For preciso alterar outro arquivo além de compose.yaml, este arquivo, docs/workflow.md e README.md.
