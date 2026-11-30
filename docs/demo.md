# Demonstração

Decisões do dono do produto de 29/11/2026, registradas na T-12. A demonstração vem antes do piloto e não muda nenhuma decisão dele.

## Demonstração (Decidido)
- Objetivo: mostrar o potencial da plataforma antes de decidir sobre o piloto completo. Roda só no computador do dono do produto.
- Somente web (Angular). Não usa API, banco, IA, chave nem serviço externo. Sem dependência nova.
- Entrada só demonstrativa, com conta fictícia. Não protege nada.
- Progresso em memória: recarregar a página reinicia. Há botão para reiniciar.
- O texto digitado não é executado nem interpretado como HTML, não é enviado a nenhum lugar e fica só na memória da página.
- Um desafio funcional para cada trilha: Back-end, Front-end, Mobile, QA e PO, baseado nos exemplos do protótipo. Os demais aparecem como "em breve".
- O protótipo fica fora deste repositório.
- Cinco etapas, como no [desafio de desenvolvimento](product.md#desafio-de-desenvolvimento-decidido). A primeira decisão é salva antes de a informação nova aparecer.
- 3 dicas por desafio, liberadas uma a uma, como no produto.
- Avaliação simulada. Cada desafio tem dois exemplos preparados: "resposta convincente, mas incompleta", com retorno "Ajustar", e "resposta completa", com retorno "Aprovado" e recompensa.
- Se a pessoa escrever ou alterar a resposta, a tela avisa que o texto não é analisado e deixa escolher qual retorno de exemplo ver.
- Todo resultado tem a marca "Exemplo simulado".
- Recompensa: competência, item de avatar e mapa de habilidades.
- Sem assistente. A supervisão fica fora e é mostrada no protótipo.
- A tela se identifica como demonstração.
- Continuam valendo: sem ranking, pontos ou sequências diárias; apenas dados fictícios.

## Tema e avatar (Decidido)
Decisões do dono do produto de 29/11/2026, registradas na T-17.
- A demonstração ganha escolha de tema e editor de avatar.
- Temas: Padrão, Noturno e Alto contraste.
- Avatar: editor conforme o protótipo; cada item conquistado por aprovação pode ser usado no avatar. Substitui, só na demonstração, o que a exclui hoje (o editor de avatar fora da [primeira versão](first-version.md)).
- Tema e avatar ficam só na memória. Nada é gravado no navegador.
- "Reiniciar demonstração" volta ao tema Padrão e ao avatar inicial. "Sair" mantém os dois.
- Nenhuma decisão do piloto muda, e a pendência sobre temas no piloto continua aberta (veja [open-items.md](open-items.md)).

## Tela do desafio e Perfil (Decidido)
Decisões do dono do produto de 29/11/2026, registradas na T-19. Substituem, só na demonstração, a tela do desafio da T-14 e a posição do Perfil no menu da T-17 e da T-18.
- A tela do desafio segue a referência (`referencia/B-Desafio`): faixa de destaque com o caminho "Meu trabalho / papel", trilha de progresso no lugar dos botões de etapa, material e resposta em duas colunas e opções em cartões.
- Muda a apresentação, não o comportamento: estado, validações, mensagens, primeira decisão, informação nova, envio, escolha do retorno, resultado, nova tentativa e preenchimento de exemplo continuam como na T-14.
- As dicas saem da página e ficam num painel lateral "Ajuda", aberto pelo botão "Dicas (n de 3)". O painel tem só as dicas, sem assistente e sem abas, e não é modal. Aparece só enquanto a pessoa responde e fecha ao enviar, ao trocar de desafio ou ao sair da tela. As dicas abertas continuam guardadas por desafio.
- Sem "Salvar rascunho". O aviso de dados fictícios fica logo depois do cabeçalho.
- No menu, "Perfil" passa para o grupo "Configurações", na ordem Perfil, Avatar e Tema. O grupo abre sozinho em qualquer uma das três telas.
- Nenhuma decisão do piloto muda.

## Página inicial (Decidido)
Decisões do dono do produto de 29/11/2026, registradas na T-25. Só valem para a demonstração.
- "/" é a página inicial, pública, conforme a referência (`referencia/B-Entrada`). As outras telas continuam exigindo a entrada demonstrativa e mandam para `/entrar`. Endereço desconhecido vai para "/". "Sair" continua levando a `/entrar`, e a entrada tem o link "Voltar à página inicial".
- O topo continua com a barra global e o selo "Demonstração". Abaixo dela, a página tem o seletor dos três temas e o botão "Entrar". No destaque, o botão é "Entrar na demonstração". Para quem já entrou, os dois viram "Ir para Meu trabalho".
- A página informa que o conteúdo é fictício e que a avaliação é simulada. O título principal continua sendo o da barra global; o destaque é `h2`, as seções `h3` e os passos `h4`.
- O que é só do piloto aparece como plano, com aviso em texto junto do título de "Do desafio à competência", das trilhas e do uso de IA. Em "Seu ritmo, sem ranking individual", o aviso fica só no item das entregas atrasadas; a falta de ranking individual e as dicas sem perda de recompensa valem também na demonstração.
- O exemplo animado usa o desafio de Back-end. O texto do caso fica em `web/src/app/demo/content/demo-home.json`; nomes, resultado, competência e item vêm de `demo-content.json`. O resultado tem a marca "Exemplo simulado".
- A pausa é a mesma de Trilhas ("Pausar animação" / "Retomar animação"). Pausar congela a cena atual com o mesmo visual, e "Retomar animação" continua do mesmo ponto. As cenas trocam sem transição de opacidade, então a cena pausada está sempre inteira e legível. Aberta já pausada, a página mostra a primeira cena, parada. A versão em texto fica sempre disponível para a leitura de tela. Com movimento reduzido, nada se move, o exemplo aparece completo em texto e o botão some. As outras seções animam no máximo uma vez, só em posição e escala, e o conteúdo aparece sem depender da animação.
- Nada é gravado no navegador, e a página não carrega recurso externo.
- Nenhuma decisão do piloto muda.

## Exceção limitada (Decidido)
- Podem ficar neste repositório público somente os cinco desafios fictícios da demonstração, com as respostas de exemplo e os retornos simulados, mesmo que revelem o que seria uma boa resposta.
- Ficam numa única pasta, identificada como conteúdo de demonstração: `web/src/app/demo/content/`. Tudo que tiver texto de desafio da demonstração fica somente nela.
- De material de desafio, os agentes de desenvolvimento leem somente essa pasta. O restante do repositório continua como hoje.
- Esse conteúdo nunca será usado no piloto, nem como desafio, teste do avaliador, entrega de referência ou teste com pessoas.
- A exceção não inclui instruções do avaliador, material, gabaritos ou entregas de referência do piloto, chaves, valores de custo, preço ou limite, nem dados pessoais. Para o piloto, todas as regras continuam iguais.
- Os textos e a referência visual virão num pacote entregue pela pessoa responsável, colocado depois da integração da T-12.

## Relação com o piloto (Decidido)
- Nenhuma decisão do piloto muda, e nenhuma pendência é resolvida (veja [open-items.md](open-items.md)), inclusive a ampliação para um desafio por trilha, a tela de trilhas e os temas.
- A demonstração não segue o contrato da API (`contracts/openapi.yaml`), que continua valendo para o piloto.
- A demonstração não é a [primeira versão](first-version.md) e não conta para a etapa 1 do [roadmap.md](roadmap.md), para as 30 entregas de referência nem para o teste com pessoas.
- Antes do piloto, a entrada demonstrativa, a avaliação simulada e o conteúdo de demonstração precisam ser retirados do produto.

## Organização e tarefas (Plano)
- O restante da demonstração (entrada demonstrativa, avaliação simulada e telas próprias) fica em `web/src/app/demo/`, para ser retirado de uma vez antes do piloto.
- T-13: visual, entrada, painel e trilhas. Revisão normal.
- T-14: cinco etapas, resultado e recompensa, primeiro no Back-end. Revisão normal.
- T-16: fontes locais (Inter e Space Grotesk) e tela de trilhas conforme a referência, antes da T-15. Revisão normal.
- T-15: outros quatro papéis, ilustrações dos desafios, mapa de habilidades e reiniciar. Revisão normal.
- T-17: escolha de tema (Padrão, Noturno e Alto contraste) na tela Tema e grupo "Configurações" no menu. Revisão normal.
- T-18: editor de avatar conforme o protótipo, com os itens conquistados, no grupo "Configurações". Revisão normal.
- T-19: tela do desafio conforme o protótipo, com painel de dicas e trilha de progresso, e Perfil no grupo "Configurações". Revisão reforçada.
- T-25: página inicial pública, antes da entrada. Revisão reforçada.

## Veja também
A T-15 está em [tasks/T-15-demo-papeis-perfil.md](../tasks/T-15-demo-papeis-perfil.md), a T-17 em [tasks/T-17-demo-temas.md](../tasks/T-17-demo-temas.md), a T-18 em [tasks/T-18-demo-avatar.md](../tasks/T-18-demo-avatar.md) a T-19 em [tasks/T-19-demo-tela-desafio.md](../tasks/T-19-demo-tela-desafio.md) e a T-25 em [tasks/T-25-demo-pagina-inicial.md](../tasks/T-25-demo-pagina-inicial.md). A segurança do piloto está em [security.md](security.md).
