# T-12 Demonstração anterior ao piloto

## Objetivo
Registrar as decisões de 29/11/2026 (horário de São Paulo) sobre a demonstração que vem antes do piloto e a exceção limitada para o seu conteúdo, sem mudar nenhuma decisão do piloto.

## Depende de
T-09.

## Ler antes
- AGENTS.md
- docs/README.md, docs/product.md, docs/first-version.md, docs/roadmap.md, docs/security.md, docs/open-items.md, docs/repository-setup.md

## Escopo
- docs/demo.md novo: demonstração só na web, sem API, banco, IA, chave, serviço externo nem dependência nova; entrada demonstrativa; progresso em memória e botão para reiniciar; o texto digitado não é executado nem interpretado como HTML, não é enviado a nenhum lugar e fica só na memória da página; um desafio por trilha do lançamento, baseado nos exemplos do protótipo; cinco etapas; 3 dicas por desafio, liberadas uma a uma, como no produto; avaliação simulada com dois exemplos e a marca "Exemplo simulado"; recompensa; sem assistente; relação com o piloto.
- O protótipo fica fora do repositório. Os textos e a referência visual virão num pacote da pessoa responsável, depois da integração da T-12.
- Exceção limitada: os cinco desafios fictícios da demonstração, com respostas de exemplo e retornos simulados, somente em `web/src/app/demo/content/`. De material de desafio, os agentes de desenvolvimento leem somente essa pasta; o restante do repositório continua como hoje. O restante da demonstração fica em `web/src/app/demo/`.
- AGENTS.md, docs/security.md e docs/repository-setup.md: registrar a exceção, só para a demonstração.
- docs/README.md, docs/roadmap.md e docs/first-version.md: índice, origem e relação com as etapas e a primeira versão.
- Registrar as próximas tarefas: T-13 (visual, entrada, painel e trilhas), T-14 (cinco etapas, resultado e recompensa, primeiro no Back-end) e T-15 (outros quatro papéis, mapa de habilidades e reiniciar), com revisão normal.

## Fora do escopo
- Código, contrato, CI, Docker, migrações e tarefas concluídas.
- Conteúdo de desafios e o pacote do protótipo.
- Os arquivos das tarefas T-13 a T-15.
- Data e público da apresentação.
- Qualquer decisão ou pendência do piloto.

## Critérios de aceite
1. A exceção aparece em AGENTS.md, docs/security.md e docs/demo.md, com a mesma pasta, e diz que não vale para o piloto.
2. Nenhuma pendência sai de docs/open-items.md, e o contrato não muda.
3. docs/demo.md registra que a entrada demonstrativa, a avaliação simulada e o conteúdo de demonstração são retirados antes do piloto.
4. O make verify passa.

## Verificação
- make verify.

## Revisão
Reforçada: altera o AGENTS.md e cria uma exceção a uma regra de segurança. Plano aprovado pela pessoa responsável em 29/11/2026, com um ajuste; o resultado é aprovado antes do commit.

## Pare e pergunte se
- For preciso mudar outro arquivo, decidir algo pendente ou incluir conteúdo de desafio.
