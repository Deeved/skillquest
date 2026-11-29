# T-18 Editor de avatar da demonstração

## Objetivo
Dar à demonstração (docs/demo.md) o editor de avatar conforme `referencia/B-Avatar`, com os cinco itens conquistados por aprovação, no grupo "Configurações" do menu.

## Depende de
T-13, T-14, T-15, T-16 e T-17.

## Ler antes
- AGENTS.md, docs/demo.md, tasks/T-17-demo-temas.md
- web/ e, em `web/src/app/demo/content/referencia/`, B-Avatar (opções, desenho e textos do editor, só como referência) e B-Avatar-itens (desenhos aprovados dos itens, ordem das camadas e desafio que libera cada item)

## Escopo
- `referencia/B-Avatar.dc.html.txt` e `referencia/B-Avatar-itens.js.txt`, colocados pela pessoa responsável, integrados sem alteração. Não foram copiados o `localStorage`, o menu da referência, "Pular por enquanto" nem os "exemplos" fixos de itens.
- Tela `/avatar`, com entrada obrigatória e título "Avatar · SkillQuest (demonstração)": título "Seu avatar", o texto "Os itens são apenas visuais." e o aviso "Este editor completo está previsto para depois da primeira versão.".
- Menu: o grupo "Configurações" contém Avatar e depois Tema, e abre ao chegar em qualquer uma das duas telas.
- Opções da referência, em `avatar/avatar-parts.ts`, com ids em inglês e rótulos em português:
  - tipo: `person`, `robot`;
  - 14 cabelos com miniaturas, de `none` a `dreads`;
  - cores: 8 de cabelo, 6 de pele (`tone-1` a `tone-6`), 6 de olhos e 5 de roupa;
  - expressão: `smile`, `open-smile`, `neutral`;
  - acessório: `none`, `glasses`, `hearing-aid`.
- Escolher um cabelo volta para Pessoa. Com o tipo Robô, a tela mostra "No robô, o cabelo e o tom de pele não aparecem."; o resto segue a referência (o título do cabelo mantém o nome escolhido e nenhum cabelo fica marcado).
- "Sortear" volta para Pessoa e sorteia pele, cabelo, cor do cabelo, olhos, expressão e roupa; mantém acessório e itens. "Usar modelo pronto" volta ao avatar inicial (o `START` da referência) e tira os itens. Os dois só mexem no rascunho.
- Itens: os cinco aparecem sempre, na ordem do conteúdo, com o nome de `reward.avatarItem`. O desenho é escolhido pelo id do desafio (`back` jaqueta, `front` fone, `mobile` mochila, `qa` boné, `po` crachá).
  - Bloqueado: selo "Bloqueado" e "Aprovação no desafio “título”", com o título do conteúdo, sem botão.
  - Liberado: selo "Liberado" ou "Em uso" e o botão "Vestir" ou "Tirar", com o nome do item oculto visualmente. A aprovação libera, mas não veste. Vários itens podem ser usados juntos.
- Rascunho e salvar:
  - O editor trabalha num rascunho do próprio componente, criado a partir do avatar salvo, com prévia. Sair da tela sem salvar o descarta.
  - "Há mudanças não salvas." aparece enquanto o rascunho difere do salvo.
  - "Salvar avatar" chama `DemoStateService.saveAvatar` e anuncia "Avatar salvo." num `role="status"`. Se o serviço rejeitar, o status diz "Não foi possível salvar o avatar. Confira os itens escolhidos." e nada muda.
- `DemoStateService`, só em memória:
  - `avatar` (salvo), `unlockedItems` (calculado das aprovações), `isItemUnlocked(id)` e `saveAvatar(avatar)`.
  - `saveAvatar` rejeita o salvamento inteiro e mantém o avatar anterior quando há opção desconhecida, item repetido ou desconhecido (`invalid`) ou item bloqueado (`locked-item`). Assim, item bloqueado não é vestido nem por chamada direta.
  - "Reiniciar demonstração" volta ao avatar inicial e, ao apagar as aprovações, bloqueia os itens; o texto da confirmação diz isso. "Sair" mantém o avatar salvo. Nada é gravado no navegador.
- Desenho: um único componente, `app-demo-avatar` (`avatar/demo-avatar.*`), na prévia, em Meu trabalho (cabeçalho) e no Perfil (área de itens, com o link "Editar avatar").
  - Elementos SVG copiados da referência como marcação fixa no template, sem `innerHTML`, na ordem de 16 camadas de B-Avatar-itens. O brilho da gola some com a jaqueta.
  - Cores fixas, inclusive o fundo `#E5E7FA`. Nenhum `id` no SVG, para o desenho e as miniaturas poderem se repetir na página.
  - Nome acessível que cita só os itens vestidos ("Avatar com …", "Avatar sem itens", "Prévia do avatar …"), sem descrever a aparência nem o acessório.
- Rodapé da tela Tema: "A marca, o avatar e as ilustrações das trilhas mantêm as próprias cores em todos os temas."
- Acessibilidade: tudo por botões e links nativos.
  - Cabelos, amostras, tipo, expressão e acessório usam `aria-pressed` em grupos com título. Vestir e Tirar não usam, porque o rótulo muda.
  - Amostras com `aria-label` e `title` e com contorno em `--field-line`.
  - A seleção também aparece no título do grupo ("Tom de pele: Tom 3"), na borda mais grossa e num sinal de marcado. No Alto contraste, a opção de cabelo marcada ganha o anel e o sublinhado da T-17.
  - Miniaturas e ícones com `aria-hidden`.
- Estilos no `demo-theme.css` global, por causa do limite de 4 kB por componente.

## Decisões do plano (aprovado em 29/11/2026)
1. Item bloqueado na chamada direta: o salvamento inteiro é rejeitado e o avatar anterior continua.
2. O nome acessível do avatar cita só os itens.
3. `content/README.md` não foi alterado. Ele ainda diz que não há editor de avatar, que só há o tema padrão e que os avisos sobre a primeira versão devem ser retirados. Nesses três pontos, prevalecem docs/demo.md e as tarefas T-17 e T-18.
4. Com o tipo Robô, a tela mostra "No robô, o cabelo e o tom de pele não aparecem.".

## Fora do escopo
- Editor de avatar no piloto e a pendência sobre temas no piloto (docs/open-items.md).
- Textos de desafio, outros arquivos de `content/`, fontes, dependências, contrato, migrações, compose.yaml, docker/, scripts/, Makefile, .github/ e AGENTS.md.

## Critérios de aceite
1. As opções da referência, com miniaturas, no rascunho e na prévia; escolher cabelo volta para Pessoa.
2. Itens bloqueados mostram o desafio que os libera e não podem ser vestidos, nem pelo serviço; a aprovação libera sem vestir; vestir e tirar vários.
3. Só "Salvar avatar" aplica; sair da tela descarta o rascunho; o aviso de mudança não salva e o anúncio aparecem.
4. O avatar salvo aparece em Meu trabalho e no Perfil, que tem o link para o editor; o rascunho não aparece lá.
5. Reiniciar volta ao avatar inicial e bloqueia os itens; "Sair" mantém o avatar; `/avatar` exige entrada.
6. Nada gravado no navegador nem pedido de rede.
7. Traçados e cores iguais às referências, conferidos por script fora do repositório.
8. Contraste conferido por cálculo nos três temas, com o que ficou abaixo informado.
9. O make verify passa, sem passar do aviso de 500 kB do bundle.

## Verificação
- make verify.
- Manual: os três temas em computador e celular, teclado no editor, leitor de tela no nome do avatar e no anúncio "Avatar salvo.".

## Revisão
Normal. Plano aprovado pela pessoa responsável em 29/11/2026, com as respostas acima.

## Pare e pergunte se
- For preciso alterar `content/`, dependências, angular.json, arquivos protegidos ou outro documento de docs/.
