// Estrutura OpenAPI 3.1, esquema oficial derivado, Schema Objects, $ref e exemplos.
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  OFFICIAL_SCHEMA_PATH,
  OFFICIAL_SHA_PATH,
  checkOasStructure,
  checkRefs,
  checkSchemas,
  checkVendorHash,
  compileOfficial,
  deriveOfficialSchema,
  loadContract,
  warningProblems,
} from './check.mjs';
import { base, check, expectClean, expectProblem, officialValidator } from './helpers.mjs';

const official = () => JSON.parse(readFileSync(OFFICIAL_SCHEMA_PATH, 'utf8'));

test('sha256 do esquema oficial confere com o valor registrado', () => {
  expectClean(checkVendorHash());
});

test('esquema oficial com um byte alterado falha com vendor_hash', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sq-vendor-'));
  try {
    const copy = join(dir, 'schema.json');
    copyFileSync(OFFICIAL_SCHEMA_PATH, copy);
    const bytes = readFileSync(copy);
    bytes[10] = bytes[10] === 0x20 ? 0x09 : 0x20;
    writeFileSync(copy, bytes);
    expectProblem(checkVendorHash(copy, OFFICIAL_SHA_PATH), 'vendor_hash', copy);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('derivação em memória faz exatamente 4 substituições e não altera o original', () => {
  const original = official();
  const before = JSON.stringify(original);
  const { schema, problems } = deriveOfficialSchema(original);
  expectClean(problems);
  assert.equal(JSON.stringify(original), before);
  const text = JSON.stringify(schema);
  assert.equal(text.match(/"\$ref":"#\/\$defs\/schema"/g).length, 4);
  assert.equal(text.includes('$dynamicRef'), false);
});

const guards = {
  'um $dynamicRef #meta a mais (5)': (s) => {
    s.$defs.info.properties.extra = { $dynamicRef: '#meta' };
  },
  'um $dynamicRef #meta a menos (3)': (s) => {
    s.$defs['media-type'].properties.schema = { $ref: '#/$defs/schema' };
  },
  '$dynamicRef com outro valor': (s) => {
    s.$defs.info.properties.extra = { $dynamicRef: '#outro' };
  },
  '$dynamicRef com chave a mais (não substituído)': (s) => {
    s.$defs['media-type'].properties.schema = { $dynamicRef: '#meta', description: 'x' };
  },
  'segunda $dynamicAnchor': (s) => {
    s.$defs.info.$dynamicAnchor = 'meta';
  },
  '$defs/schema diferente': (s) => {
    s.$defs.schema.type = ['object'];
  },
  '$id de outra iteração': (s) => {
    s.$id = 'https://spec.openapis.org/oas/3.1/schema/2022-10-07';
  },
  '$schema diferente': (s) => {
    s.$schema = 'https://json-schema.org/draft/2019-09/schema';
  },
};
for (const [name, alter] of Object.entries(guards)) {
  test(`proteção da derivação: ${name} falha com oas_schema_changed`, () => {
    const s = official();
    alter(s);
    const r = deriveOfficialSchema(s);
    assert.equal(r.schema, null);
    expectProblem(r.problems, 'oas_schema_changed', 'schema.json');
    expectProblem(compileOfficial(s).problems, 'oas_schema_changed', 'schema.json');
  });
}

test('aviso do Ajv: só media-range é tolerado no esquema oficial', () => {
  const tolerated = 'unknown format "media-range" ignored in schema at path "#/propertyNames"';
  assert.deepEqual(warningProblems([tolerated], true), []);
  expectProblem(warningProblems([tolerated], false), 'ajv_warning', 'ajv');
  expectProblem(warningProblems(['outro aviso'], true), 'ajv_warning', 'ajv');
  assert.deepEqual(compileOfficial(official()).problems, []);
});

// ---- estrutura OpenAPI (esquema oficial derivado) ----

const minimal = () => ({ openapi: '3.1.1', info: { title: 't', version: '1' }, paths: {} });
const at = (schema) => ({
  components: [{ ...minimal(), components: { schemas: { A: schema } } }, '/components/schemas/A'],
  parâmetro: [
    {
      ...minimal(),
      paths: {
        '/a': {
          get: {
            parameters: [{ name: 'q', in: 'query', schema }],
            responses: { 200: { description: 'x' } },
          },
        },
      },
    },
    '/paths/~1a/get/parameters/0/schema',
  ],
  content: [
    {
      ...minimal(),
      paths: {
        '/a': {
          get: {
            responses: { 200: { description: 'x', content: { 'application/json': { schema } } } },
          },
        },
      },
    },
    '/paths/~1a/get/responses/200/content/application~1json/schema',
  ],
  requestBody: [
    {
      ...minimal(),
      paths: {
        '/a': {
          post: {
            requestBody: { content: { 'application/json': { schema } } },
            responses: { 200: { description: 'x' } },
          },
        },
      },
    },
    '/paths/~1a/post/requestBody/content/application~1json/schema',
  ],
  cabeçalho: [
    {
      ...minimal(),
      paths: {
        '/a': { get: { responses: { 200: { description: 'x', headers: { 'X-A': { schema } } } } } },
      },
    },
    '/paths/~1a/get/responses/200/headers/X-A/schema',
  ],
});

test('estrutura: documento mínimo e Schema Objects válidos são aceitos', () => {
  const v = officialValidator();
  assert.equal(v(minimal()), true);
  for (const schema of [{ type: 'string' }, {}, true]) {
    for (const [where, [doc]] of Object.entries(at(schema))) {
      assert.equal(
        v(doc),
        true,
        `${JSON.stringify(schema)} em ${where}: ${JSON.stringify(v.errors)}`,
      );
    }
  }
  const paramContent = {
    ...minimal(),
    paths: {
      '/a': {
        get: {
          parameters: [
            { name: 'q', in: 'query', content: { 'text/plain': { schema: { type: 'string' } } } },
          ],
          responses: { 200: { description: 'x' } },
        },
      },
    },
  };
  assert.equal(v(paramContent), true, JSON.stringify(v.errors));
  // Regra do projeto (plano da T-05): content em parâmetro não é suportado pelo conferidor.
  expectClean(checkRefs(paramContent));
  const ps = checkSchemas(paramContent).problems;
  expectProblem(ps, 'oas_unsupported', '/paths/~1a/get/parameters/0');
  assert.equal(ps.filter((p) => p.code !== 'oas_unsupported').length, 0);
});

test('estrutura: os casos válidos passam também nas conferências de $ref e de Schema Objects', () => {
  for (const schema of [{ type: 'string' }, {}, true]) {
    for (const [where, [doc]] of Object.entries(at(schema))) {
      const label = `${JSON.stringify(schema)} em ${where}`;
      assert.deepEqual(checkOasStructure(doc, officialValidator()), [], label);
      assert.deepEqual(checkRefs(doc), [], label);
      assert.deepEqual(checkSchemas(doc).problems, [], label);
    }
  }
});

const invalidStructures = {
  'info sem title': [{ ...minimal(), info: { version: '1' } }, '/info'],
  'campo extra na raiz': [{ ...minimal(), campoExtra: 1 }, '/'],
  'resposta sem description': [
    { ...minimal(), paths: { '/a': { get: { responses: { 200: {} } } } } },
    '/paths/~1a/get/responses/200',
  ],
  'parâmetro sem in': [
    {
      ...minimal(),
      paths: {
        '/a': {
          get: {
            parameters: [{ name: 'q', schema: {} }],
            responses: { 200: { description: 'x' } },
          },
        },
      },
    },
    '/paths/~1a/get/parameters/0',
  ],
  'parâmetro com schema e content': [
    {
      ...minimal(),
      paths: {
        '/a': {
          get: {
            parameters: [{ name: 'q', in: 'query', schema: {}, content: { 'text/plain': {} } }],
            responses: { 200: { description: 'x' } },
          },
        },
      },
    },
    '/paths/~1a/get/parameters/0',
  ],
  'caminho sem / no início': [{ ...minimal(), paths: { a: {} } }, '/paths'],
  'openapi 3.0.3': [{ ...minimal(), openapi: '3.0.3' }, '/openapi'],
  'respones no lugar de responses': [
    { ...minimal(), paths: { '/a': { get: { respones: { 200: { description: 'x' } } } } } },
    '/paths/~1a/get',
  ],
};
for (const kind of [1, 'texto']) {
  for (const [where, [doc, ptr]] of Object.entries(at(kind)).slice(0, 3)) {
    invalidStructures[`${JSON.stringify(kind)} no lugar de Schema Object em ${where}`] = [doc, ptr];
  }
}
for (const [name, [doc, ptr]] of Object.entries(invalidStructures)) {
  test(`estrutura inválida: ${name} falha com oas_structure no ponto alterado`, () => {
    const problems = checkOasStructure(doc, officialValidator());
    expectProblem(problems, 'oas_structure', ptr);
  });
}

// ---- contrato-base fictício e Schema Objects ----

test('contrato-base fictício passa em todas as conferências', () => {
  expectClean(check(base()));
});

test('type: strin falha com schema_meta', () => {
  const d = base();
  d.components.schemas.Challenge.properties.id.type = 'strin';
  expectProblem(check(d), 'schema_meta', '/components/schemas/Challenge/properties/id');
});

test('requird no lugar de required falha com schema_strict', () => {
  const d = base();
  const s = d.components.schemas.DecisionStep;
  s.requird = s.required;
  delete s.required;
  expectProblem(check(d), 'schema_strict', '/components/schemas/DecisionStep');
});

test('additionalProperty no lugar de additionalProperties falha com schema_strict', () => {
  const d = base();
  const s = d.components.schemas.DecisionBody;
  s.additionalProperty = false;
  delete s.additionalProperties;
  expectProblem(check(d), 'schema_strict', '/components/schemas/DecisionBody');
});

test('$ref quebrado falha com ref_unresolved', () => {
  const d = base();
  d.components.schemas.SavedDecision.properties.decision.$ref = '#/components/schemas/Inexistente';
  expectProblem(
    check(d),
    'ref_unresolved',
    '/components/schemas/SavedDecision/properties/decision',
  );
});

test('$ref externo falha com ref_unresolved, sem buscar na rede', () => {
  const d = base();
  d.components.schemas.SavedDecision.properties.decision.$ref = 'https://exemplo.invalid/s.json';
  expectProblem(
    check(d),
    'ref_unresolved',
    '/components/schemas/SavedDecision/properties/decision',
  );
});

test('ramo de oneOf com required e sem properties próprias falha com schema_strict', () => {
  const d = base();
  delete d.components.schemas.ParticipantSubmission.oneOf[0].properties;
  expectProblem(check(d), 'schema_strict', '/components/schemas/ParticipantSubmission');
});

test('palavra x- desconhecida em Schema Object falha com schema_strict', () => {
  const d = base();
  d.components.schemas.Challenge['x-outra'] = 1;
  expectProblem(check(d), 'schema_strict', '/components/schemas/Challenge');
});

test('formato desconhecido falha com schema_strict', () => {
  const d = base();
  d.components.schemas.Challenge.properties.id.format = 'formato-inexistente';
  expectProblem(check(d), 'schema_strict', '/components/schemas/Challenge');
});

test('Schema Object inline (corpo do pedido) também é conferido', () => {
  const d = base();
  d.paths['/api/session'].post.requestBody.content[
    'application/json'
  ].schema.properties.email.type = 'strin';
  expectProblem(check(d), 'schema_meta', '/paths/~1api~1session/post/requestBody');
});

test('webhooks não é suportado e falha com oas_unsupported', () => {
  const d = base();
  d.webhooks = {};
  expectProblem(check(d), 'oas_unsupported', '/webhooks');
});

test('exemplo que não segue o esquema falha com example_invalid', () => {
  const d = base();
  const ex =
    d.paths['/api/submissions/{submissionId}'].get.responses['200'].content['application/json']
      .examples;
  ex.pendente.value.feedback = 'retorno antes da conclusão';
  expectProblem(check(d), 'example_invalid', '/examples/pendente');
});

test('contrato ausente falha com contract_missing', () => {
  const r = loadContract('/caminho/que/nao/existe/openapi.yaml');
  assert.equal(r.doc, null);
  expectProblem(r.problems, 'contract_missing', '/caminho/que/nao/existe');
});
