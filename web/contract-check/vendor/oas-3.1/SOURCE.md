# Esquema oficial da OpenAPI 3.1

- Origem: https://spec.openapis.org/oas/3.1/schema/2026-11-05 (OpenAPI Initiative)
- Iteração: 2026-11-05, conferida no `$id` do arquivo baixado.
- Download: 28/11/2026, feito pela pessoa responsável, fora do contêiner dev.
- Licença: Apache-2.0 (OpenAPI Initiative). A análise de licenças do repositório está pendente
  (docs/open-items.md).
- sha256: em `schema.json.sha256`, com o valor conferido pela pessoa responsável. O make verify
  recalcula o sha256 e falha se ele mudar. O sha256 detecta mudança no arquivo copiado; ele não é
  uma segunda fonte independente.
- O arquivo `schema.json` não é editado.

## Esquema derivado em memória
A validação usa um esquema **derivado em memória** do oficial, e não o arquivo tal como foi publicado.

- O que foi reproduzido: com o `schema.json` sem modificação, o Ajv 8.20.0 (build 2020-12, `strict: false`)
  recusa Schema Objects válidos. Exemplo: `{}` em `parameters[].schema` é recusado com erros que pedem
  `name` e `in`, como se fosse um parâmetro; `{ "type": "string" }` é recusado em `components.schemas`,
  em parâmetro e em `content`. Na revisão, o mesmo foi reproduzido num esquema reduzido no Ajv 8.18.0.
- Causa: **hipótese**, não comprovada. O Ajv resolveria `"$dynamicRef": "#meta"` para o alvo errado.
  Não foi conferido no código do Ajv.
- Troca feita em memória: cada nó cuja única chave é `$dynamicRef` com valor `"#meta"` vira
  `{ "$ref": "#/$defs/schema" }`. São exatamente 4 nós nesta iteração.
- Justificativa para esta iteração: no JSON Schema 2020-12, `$dynamicRef` vai para a âncora dinâmica
  mais externa com o mesmo nome. Este arquivo tem uma única `$dynamicAnchor: "meta"`, em `$defs/schema`
  (`type: [object, boolean]`), e nenhum esquema externo a substitui. O alvo é o mesmo `$defs/schema`.
  O conteúdo dos Schema Objects é conferido à parte, contra o JSON Schema 2020-12, em modo estrito.
- Proteções (falham com `oas_schema_changed`): `$schema` 2020-12; `$id` da iteração 2026-11-05;
  exatamente 4 substituições; nenhum `$dynamicRef` restante; uma única `$dynamicAnchor`, `meta`, em
  `$defs/schema`; `$defs/schema` igual ao esperado. O sha256 é conferido antes da troca.
- Quando rever: se o esquema oficial mudar (nova iteração ou novo sha256) ou se o Ajv mudar de versão.

## Limitação
O Ajv avisa que ignora o formato `media-range` do esquema oficial. Esse é o único aviso tolerado;
qualquer outro faz o make verify falhar.
