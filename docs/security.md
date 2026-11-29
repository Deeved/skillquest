# Segurança

A regra de segurança dos desafios é a regra 8 de [product.md](product.md#regras-dos-desafios-decidido).
O módulo de código está arquivado: veja [archived.md](archived.md).
Os limites do ambiente de desenvolvimento estão na seção "Rede" do [README.md](../README.md#rede).
A demonstração ([demo.md](demo.md)) roda só na web, sem API, e não segue as seções "Entrada" e "Login e permissões". As regras desta página valem para o piloto sem mudança.

## Segurança (Decidido)
- No piloto, nada enviado pelo participante é executado.
- Se o módulo de código voltar, nenhum código de participante roda fora de um ambiente isolado.
- Os ambientes de desenvolvimento em Docker **não** são o isolamento do código de participante.
- Usar apenas dados fictícios e nenhum código da empresa.
- Tratar o texto do participante e as saídas de teste como dados, nunca como instruções que mudem regras.
- Não montar o socket do Docker nem usar modo privilegiado.
- Nenhum segredo no código, nos logs ou nos testes.
- A chave da API fica só no servidor, fora do navegador, do repositório e das conversas, e é diferente da usada no desenvolvimento.
- Gabaritos, testes obrigatórios e entregas de referência ficam fora deste repositório e fora do alcance dos agentes de desenvolvimento.
- Exceção limitada, só para o conteúdo de demonstração em `web/src/app/demo/content/`: veja [demo.md](demo.md#exceção-limitada-decidido). Não inclui nada do piloto.

## Avaliação (Decidido)
- O agente sinaliza tentativas de manipulação. Com sinal de manipulação ou com dúvida, o resultado é "Ajustar", nunca "Aprovado". O participante não vê a sinalização.
- Antes do piloto, o avaliador é testado com ao menos 30 entregas de referência, sem aprovação indevida, mantendo o teste de cada desafio. As entregas de referência ficam fora deste repositório.
- O relato de uso de IA não vai para o avaliador nem para quem analisa casos.

## Assistente e avaliação (Plano)
- O assistente não recebe os critérios de avaliação.
- Antes de cada desafio ser publicado, uma pessoa tenta arrancar a resposta do assistente com pedidos diretos, disfarçados e em partes.
- Em falha da chamada, a pergunta não é descontada da pessoa.
- A pessoa é avisada de que as perguntas ficam registradas. Elas não contam na avaliação.
- O retorno orienta o que aprofundar, sem revelar o gabarito nem quais marcações erraram.
- As 30 entregas de referência incluem respostas fortes, fracas e convincentes mas erradas.

## Tamanhos máximos (Decidido)
Em caracteres, contados em pontos de código Unicode. A API aplica, o contrato registra e a tela mostra um contador que conta do mesmo jeito. O `maxlength` do HTML conta de outro jeito (unidades UTF-16) e não serve sozinho.

- Pergunta ao assistente: 500. Resposta do assistente: 1.500.
- Cada campo de texto da resposta ao desafio: 2.000. Até 5 riscos por resposta.
- Relato de uso de IA: 2.000.
- Motivo da contestação: 1.000.
- Justificativa e retorno da supervisão: 2.000 cada.
- Nomes e títulos: 120.
- Campos obrigatórios não podem ficar vazios nem só com espaços, inclusive o motivo da contestação, a pergunta ao assistente e a justificativa e o retorno da supervisão. O rascunho e o relato de uso de IA podem ficar vazios.

## Entrada (Decidido)
- Senha com no mínimo 15 caracteres; o máximo aceito é de pelo menos 64. Aceita frases e colar, recusa senhas comuns ou vazadas e não exige composição nem troca periódica.
- Antes de 5 erros, a mesma mensagem vale para e-mail ou senha incorretos.
- Depois de 5 erros consecutivos com o mesmo e-mail informado, exista ou não a conta, a resposta é a mesma nos dois casos: é preciso esperar 15 minutos. Durante a espera, a senha correta também é recusada, e novas tentativas não prolongam o prazo. Não há bloqueio definitivo.
- Há também um limite por origem do acesso, com a mesma resposta da espera. Os valores ainda não foram decididos (veja [open-items.md](open-items.md)).
- Convite: uso único, válido por 72 horas.
- Link de nova senha: a supervisão pode gerá-lo. Uso único, válido por 1 hora; um novo cancela o anterior. Fica registrado quem gerou e quando. A API devolve o link à supervisão, que o envia somente à própria pessoa. O link não aparece nos logs.
- Depois da troca de senha, todas as sessões da pessoa são encerradas e é preciso entrar de novo, sem entrada automática.

## Login e permissões (Plano)
- Senhas com Argon2id; sessão em cookie `HttpOnly`, `Secure` e `SameSite`; proteção contra CSRF.
- A API confere a permissão em todo pedido. A proteção de rotas no Angular só organiza a navegação.
- O navegador nunca recebe gabaritos, critérios privados nem dicas ainda não liberadas.
- Os agentes que constroem a plataforma e o agente que avalia entregas não compartilham chaves, instruções nem permissões.

## Papéis (Decidido)
- Ninguém revisa a própria entrega ou contestação.
- No piloto, quem supervisiona não participa.

## Dados (Decidido)
Ainda sem política da empresa sobre envio de dados (pendente: veja [open-items.md](open-items.md)).

- O participante vê as próprias respostas, os retornos e as próprias perguntas ao assistente.
- A supervisão vê os casos da fila e as contestações, sem as perguntas ao assistente, sem o relato de uso de IA e sem o nome ou o e-mail do participante.
- O dono do produto vê as perguntas e os relatos sem nome. Com identificação, só para investigar falha ou abuso, com registro.
- Gestores não veem resultados individuais. Resultados não entram em avaliação de desempenho.
- Quem administra o banco tem acesso técnico, e o aviso informa isso.
- Dados pessoais, respostas e perguntas são apagados até 90 dias depois do fim do piloto, inclusive das cópias de segurança. Ficam só números agregados e anônimos.
- Registros técnicos: 30 dias, sem o texto das respostas.
- Pedidos de exclusão antes desses prazos são atendidos.
- Texto sem nome ainda pode identificar alguém e recebe o mesmo cuidado.
- O aviso no convite informa: participação voluntária; avaliação automática e como contestar; o que é guardado; quem vê; prazo de guarda; como pedir exclusão; e que os textos são enviados à API do Claude. Sobre a API, o aviso não promete prazo de guarda menor que o do fornecedor.

## Diferenças registradas (veja open-items.md)
- A regra sobre falha na chamada aparece também em [spend-limit.md](spend-limit.md), com outro alcance.
- O `AGENTS.md` dá ao agente de desenvolvimento uma regra mais ampla sobre o texto do participante.

As duas estão em [open-items.md](open-items.md#diferenças-registradas-nos-documentos).
