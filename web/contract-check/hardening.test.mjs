// Casos que passavam sem erro na revisão da T-05 e agora precisam falhar, com código e local.
import assert from 'node:assert/strict';
import test from 'node:test';
import { checkMarks, checkRequiredOperations, checkSecurity, readDocs } from './check.mjs';
import { base, check, checkReal, expectClean, expectProblem, real } from './helpers.mjs';

const CHALLENGE_PTR = '/paths/~1api~1challenges~1{challengeId}/get';

// ---- 6. x-used-by fixado por operação ----

test('contrato real: cada operação tem o x-used-by esperado', () => {
  expectClean(checkRequiredOperations(real()));
});

test('getChallenge trocado para [Supervisão] falha com route_used_by', () => {
  const d = real();
  d.paths['/api/challenges/{challengeId}'].get['x-used-by'] = ['Supervisão'];
  expectProblem(checkReal(d), 'route_used_by', CHALLENGE_PTR);
});

test('getChallenge trocado para [Supervisão] com answerKey em Challenge falha', () => {
  const d = real();
  d.paths['/api/challenges/{challengeId}'].get['x-used-by'] = ['Supervisão'];
  d.components.schemas.Challenge.properties.answerKey = { type: 'string' };
  const ps = checkReal(d);
  expectProblem(ps, 'route_used_by', CHALLENGE_PTR);
});

test('getSubmission com a supervisão em x-used-by falha com route_used_by', () => {
  const d = real();
  d.paths['/api/submissions/{submissionId}'].get['x-used-by'] = ['Participante', 'Supervisão'];
  expectProblem(checkReal(d), 'route_used_by', '/paths/~1api~1submissions~1{submissionId}/get');
});

// ---- 7. $ref em path item e components.pathItems ----

test('path com $ref para components.pathItems falha com oas_unsupported', () => {
  const d = base();
  d.components.pathItems = {
    Oculto: {
      get: {
        operationId: 'oculto',
        responses: {
          200: {
            description: 'x',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  additionalProperties: false,
                  properties: { answerKey: { type: 'string' } },
                },
              },
            },
          },
        },
      },
    },
  };
  d.paths['/api/oculto'] = { $ref: '#/components/pathItems/Oculto' };
  const ps = check(d);
  expectProblem(ps, 'oas_unsupported', '/components/pathItems');
  expectProblem(ps, 'oas_unsupported', '/paths/~1api~1oculto');
});

// ---- 8. encoding ----

test('encoding com cabeçalho de schema type: strin falha com oas_unsupported', () => {
  const d = base();
  const mt = d.paths['/api/session'].post.requestBody.content['application/json'];
  mt.encoding = { email: { headers: { 'X-A': { schema: { type: 'strin' } } } } };
  expectProblem(
    check(d),
    'oas_unsupported',
    '/paths/~1api~1session/post/requestBody/content/application~1json/encoding',
  );
});

// ---- 9. security ----

test('security [{}] em operação falha com security_invalid', () => {
  const d = base();
  d.paths['/api/challenges/{challengeId}'].get.security = [{}];
  expectProblem(checkSecurity(d), 'security_invalid', `${CHALLENGE_PTR}/security`);
});

test('security com esquema inexistente em operação falha com security_invalid', () => {
  const d = base();
  d.paths['/api/challenges/{challengeId}'].get.security = [{ inexistente: [] }];
  expectProblem(checkSecurity(d), 'security_invalid', `${CHALLENGE_PTR}/security`);
});

test('security [{ session: [] }] repetido na operação também falha (só ausente ou [])', () => {
  const d = base();
  d.paths['/api/challenges/{challengeId}'].get.security = [{ session: [] }];
  expectProblem(checkSecurity(d), 'security_invalid', `${CHALLENGE_PTR}/security`);
});

test('security global diferente de [{ session: [] }] falha com security_invalid', () => {
  for (const sec of [[{}], [{ session: [] }, {}], [{ outro: [] }], undefined]) {
    const d = base();
    if (sec === undefined) delete d.security;
    else d.security = sec;
    expectProblem(checkSecurity(d), 'security_invalid', '/security');
  }
});

test('securitySchemes.session ausente falha com security_invalid', () => {
  const d = base();
  delete d.components.securitySchemes.session;
  d.components.securitySchemes.outro = { type: 'apiKey', in: 'cookie', name: 'x' };
  expectProblem(checkSecurity(d), 'security_invalid', '/components/securitySchemes/session');
});

test('conferência completa: security [{}] em rota do participante falha com security_invalid', () => {
  const d = real();
  d.paths['/api/challenges/{challengeId}'].get.security = [{}];
  expectProblem(checkReal(d), 'security_invalid', `${CHALLENGE_PTR}/security`);
});

test('contrato real e base passam na conferência de security', () => {
  expectClean(checkSecurity(real()));
  expectClean(checkSecurity(base()));
});

// ---- 10. example e examples em parâmetros e cabeçalhos ----

test('example em parâmetro de components falha com oas_unsupported', () => {
  const d = base();
  d.components.parameters.ChallengeId.example = 1;
  expectProblem(check(d), 'oas_unsupported', '/components/parameters/ChallengeId/example');
});

test('examples em parâmetro inline falha com oas_unsupported', () => {
  const d = base();
  d.paths['/api/challenges/{challengeId}'].get.parameters = [
    { name: 'q', in: 'query', schema: { type: 'string' }, examples: { a: { value: 1 } } },
  ];
  expectProblem(check(d), 'oas_unsupported', `${CHALLENGE_PTR}/parameters/0/examples`);
});

test('example em cabeçalho de resposta falha com oas_unsupported', () => {
  const d = base();
  d.components.responses.E404.headers = { 'X-A': { schema: { type: 'string' }, example: 1 } };
  expectProblem(check(d), 'oas_unsupported', '/components/responses/E404/headers/X-A/example');
});

test('examples em cabeçalho de components falha com oas_unsupported', () => {
  const d = base();
  d.components.headers = { 'X-A': { schema: { type: 'string' }, examples: { a: { value: 1 } } } };
  expectProblem(check(d), 'oas_unsupported', '/components/headers/X-A/examples');
});

// ---- 3. x-pending não casa com "Divergências do repositório" ----

const marks = (d) => {
  const { openItemsText, proposalsText } = readDocs();
  return checkMarks(d, openItemsText, proposalsText);
};

test('x-pending apontando para item de Divergências do repositório falha com pending_ref', () => {
  const d = base();
  d.components.schemas.FinalResult['x-pending'] = [
    { text: '`reviewer/internal/verdict/verdict.go`', ref: 'docs/open-items.md' },
  ];
  expectProblem(marks(d), 'pending_ref', '/components/schemas/FinalResult/x-pending/0');
});

test('x-pending com o item inteiro de Divergências do repositório também falha', () => {
  const d = base();
  d['x-pending'] = [
    {
      text: '`compose.yaml`: `EXECUTOR: fake` é resto do módulo de código arquivado.',
      ref: 'docs/open-items.md',
    },
  ];
  expectProblem(marks(d), 'pending_ref', '/x-pending/0');
});

test('x-pending de outras seções (Diferenças registradas) continua válido', () => {
  const d = base();
  d['x-pending'] = [{ text: 'Falha na chamada do assistente.', ref: 'docs/open-items.md' }];
  expectClean(marks(d));
});

// ---- 1. retomada da tentativa (contrato real) ----

test('getChallenge do contrato real traz a lista de tentativas da pessoa', () => {
  const d = real();
  const ch = d.components.schemas.Challenge;
  assert.ok(ch.required.includes('attempts'));
  assert.deepEqual(Object.keys(ch.properties.attempts.items.properties).sort(), [
    'id',
    'state',
    'submissionId',
  ]);
  assert.deepEqual(ch.properties.attempts.items.required, ['id', 'state']);
});
