# T-17 Temas da demonstração

## Objetivo
Dar à demonstração (docs/demo.md) a escolha de tema, com Padrão, Noturno e Alto contraste, numa tela própria e num grupo "Configurações" do menu, conforme `referencia/B-Aparencia`.

## Depende de
T-13, T-14, T-15 e T-16. Vem antes da T-18 (editor de avatar).

## Ler antes
- AGENTS.md, docs/demo.md, docs/workflow.md, tasks/T-15-demo-papeis-perfil.md, tasks/T-16-demo-visual-trilhas.md
- web/ e, em `web/src/app/demo/content/referencia/`, B-Aparencia (cores dos blocos `[data-theme]` e textos da tela, só como referência)

## Escopo
- `referencia/B-Aparencia.dc.html.txt`, colocado pela pessoa responsável, integrado sem alteração.
- Tela `/tema`, com entrada obrigatória: título "Tema", o texto "O tema vale para toda a plataforma. Dá para trocar quando quiser.", três cartões com prévia, nome, descrição e botão ("Em uso" no tema atual, "Usar o tema X" nos outros), sem `aria-pressed`, porque o rótulo muda. "Tema em uso: X." num `role="status"`. A prévia é decorativa (`aria-hidden`) e o papel e o título do exemplo vêm do conteúdo. Rodapé: "A marca e as ilustrações das trilhas mantêm as próprias cores em todos os temas."
- Menu: Meu trabalho, Trilhas, Perfil, grupo "Configurações" (botão com `aria-expanded` e `aria-controls`, que abre e fecha e contém "Tema") e Sair. O grupo abre ao chegar numa tela dele, também na primeira carga, e pode ser fechado. Os ícones são decorativos. No celular, o grupo ocupa a linha inteira do menu.
- Estado em memória em `DemoStateService`: `theme` e `setTheme(id)`. Ids em inglês (`default`, `night`, `high-contrast`); id desconhecido é ignorado. O serviço põe `data-theme` em `<html>`, então o tema vale para todas as telas, inclusive a entrada, e para o fundo da página. Nada é gravado no navegador; o uso de `localStorage` da referência não foi copiado.
- "Reiniciar demonstração" volta ao tema Padrão, e o texto da confirmação diz isso. "Sair" mantém o tema.
- `demo-theme.css`:
  - `:root` e `[data-theme='default']` com os valores atuais e `color-scheme: light`. `[data-theme='night']` e `[data-theme='high-contrast']`, com as cores da referência e `color-scheme: dark`, vêm depois e prevalecem pela ordem.
  - Todos os valores de tema são literais: nenhuma variável de tema aponta para outra.
  - O Padrão mantém `--focus: #a86f00`. No Noturno e no Alto contraste, `--error` e `--error-bg` usam `--danger` e `--danger-bg` da referência.
  - Novas variáveis: `--primary-hover` (no Noturno, `#4347b8`, mais escuro que `--primary` e 7,4:1 com branco), `--marker` (marcador dos tópicos) e `--shadow` (sombra do cartão de trilha), com a aparência atual no Padrão. `--ok` entra para a prévia.
  - Cada prévia tem o próprio `data-theme` e define fundo e texto no próprio elemento.
  - Só no Alto contraste da página: bordas brancas na barra superior, no menu e no destaque de Trilhas; links sublinhados; hover sublinhado; item atual, etapa atual e opção marcada com anel interno e sublinhado; desabilitado com borda tracejada; traço mais grosso na etapa atual da trilha. A correção da T-15 no hover da etapa atual foi mantida.
  - A marca, a ilustração e o fundo das trilhas mantêm cores próprias. As ilustrações dos desafios já usam variáveis e não foram alteradas.

## Decisões do plano (aprovado em 29/11/2026)
1. `--primary-hover`, `--marker` e `--shadow` como novas variáveis; no Padrão, aparência atual; no Noturno, `--primary-hover` com pelo menos 4,5:1 com o texto branco e mais escuro que `--primary`.
2. Bordas brancas e links sublinhados no Alto contraste, sem afetar os outros temas.
3. Rodapé da tela Tema com a frase acima, sem citar o avatar.
4. "Perfil" continua fora de "Configurações".

## Fora do escopo
- Editor de avatar (T-18) e a pendência sobre temas no piloto (docs/open-items.md).
- Textos de desafio, `content/ilustracoes/`, fontes, dependências, contrato, migrações, compose.yaml, docker/, scripts/, Makefile, .github/ e AGENTS.md.

## Critérios de aceite
1. Troca de tema na tela e aplicação em `<html>`, em todas as telas, inclusive a entrada.
2. Reiniciar volta ao Padrão; "Sair" mantém o tema; `/tema` exige entrada.
3. Menu com o grupo "Configurações", por teclado e no celular, aberto quando a tela atual está nele.
4. Nada gravado no navegador nem pedido de rede.
5. O Padrão fica com a aparência atual.
6. Contraste conferido por cálculo nos três temas, com o que ficou abaixo informado.
7. O make verify passa.

## Verificação
- make verify.
- Manual: os três temas em computador e celular, teclado no menu e na tela Tema, leitor de tela no anúncio "Tema em uso".

## Revisão
Normal. Plano aprovado pela pessoa responsável em 29/11/2026, com as respostas acima.

## Pare e pergunte se
- For preciso alterar `content/`, dependências, angular.json, arquivos protegidos ou outro documento de docs/.
