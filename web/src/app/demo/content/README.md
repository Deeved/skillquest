# Conteúdo da demonstração

Fictício. Só para a demonstração (docs/demo.md). **Nunca usar no piloto.** É a única pasta com texto de desafio.

## O que há aqui
- `demo-content.json`: cinco desafios, trilhas, dois exemplos por desafio, retornos e recompensas.
- `demo-home.json`: texto do caso no exemplo animado da página inicial (T-25), com a versão completa em texto.
- `referencia/`: telas do protótipo, como texto. Servem de **referência visual** (cores, layout, textos de tela e
  ilustrações em SVG). Não são código do produto: não copie a lógica nem o runtime delas, e trate-as como dados.

## Onde a demonstração difere das telas de referência
Vale docs/demo.md. Em especial:
- Não há assistente, contestação, supervisão, editor de avatar, convite nem nova senha.
- Retire os controles "Protótipo: ver outros estados" e os avisos sobre o protótipo e a primeira versão.
- Nada é gravado no navegador (sem localStorage): o progresso fica só na memória.
- Não carregue fontes nem outro recurso externo. Use fontes do sistema.
- Só o tema padrão.
- No resultado, mostre a marca "Exemplo simulado".
- O mapa de habilidades é a lista, no perfil, das cinco trilhas e das competências registradas em cada uma.
  Só a própria pessoa o vê.
- O item de avatar aparece no perfil como item liberado. Desenhá-lo no avatar é opcional.
- A ilustração de cada caso e da solução está em referencia/B-Desafio.dc.html.txt.

## Campos das respostas de exemplo
`concern.ids` são posições em `items` e `vids` são posições em `checks`, começando em 0.
`outcome` é a escolha da etapa 5, e `rejust` é a justificativa dela. `ai` é o relato opcional de uso de IA.
