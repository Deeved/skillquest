// Respostas da supervisão (T-07): campos recusados, lista exata de campos em cada resposta,
// campos obrigatórios em toda variação, campos exigidos ao participante e tamanhos máximos.
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LIMITS,
  LIMIT_USES,
  REQUIRED_FIELDS,
  SUPERVISION_FIELDS,
  SUPERVISION_FORBIDDEN_EXCEPTIONS,
  SUPERVISION_REQUIRED_EVERY_VARIANT,
  checkLimits,
  checkRequiredFields,
  checkSupervision,
  resolvePointer,
} from './check.mjs';
import { base, checkReal, expectClean, expectProblem, real } from './helpers.mjs';

const sup = (d) => checkSupervision(d, { exact: true });
const schemas = (d) => d.components.schemas;
const APPEAL = 'getSupervisionAppeal 200';
const FAILURE = 'getSupervisionFailure 200';
const FIRST = 'getSupervisionFirstApproval 200';

test('contrato real passa na conferência da supervisão, com listas exatas', () => {
  expectClean(sup(real()));
});

test('contrato-base passa na conferência da supervisão sem listas exatas', () => {
  expectClean(checkSupervision(base()));
});

// ---- campos recusados ----

test('relato de uso de IA na resposta da pessoa falha com supervision_forbidden_field', () => {
  const d = real();
  schemas(d).SupervisionReassessment.oneOf[0].properties.aiUsage = {
    $ref: '#/components/schemas/AiUsageText',
  };
  const ps = sup(d);
  expectProblem(ps, 'supervision_forbidden_field', `${APPEAL} $.response.reassessment.aiUsage`);
  expectProblem(ps, 'supervision_fields', `${APPEAL} $.response.reassessment.aiUsage?`);
});

test('relato de uso de IA com outro nome (usage) também falha', () => {
  const d = real();
  schemas(d).ParticipantResponse.properties.toolUsage = { type: 'string' };
  expectProblem(sup(d), 'supervision_forbidden_field', `${FAILURE} $.response.toolUsage`);
});

test('perguntas ao assistente no caso falham com supervision_forbidden_field', () => {
  const d = real();
  schemas(d).SupervisionAppeal.oneOf[0].properties.assistantQuestions = {
    type: 'array',
    items: { type: 'string' },
  };
  expectProblem(sup(d), 'supervision_forbidden_field', `${APPEAL} $.assistantQuestions`);
});

test('texto do critério na avaliação falha com supervision_forbidden_field', () => {
  const d = real();
  schemas(d).CriterionAssessment.properties.criterionText = { type: 'string' };
  const ps = sup(d);
  expectProblem(ps, 'supervision_forbidden_field', `${FIRST} $.criteria[].criterionText`);
  expectProblem(ps, 'supervision_fields', `${FIRST} $.criteria[].criterionText?`);
});

test('gabarito no material falha com supervision_forbidden_field', () => {
  const d = real();
  schemas(d).ChallengeVersionMaterial.properties.expectedChoice = { type: 'string' };
  expectProblem(sup(d), 'supervision_forbidden_field', `${FAILURE} $.material.expectedChoice`);
});

test('e-mail ou nome do participante na fila falham com supervision_forbidden_field', () => {
  const d = real();
  const branch = schemas(d).SupervisionQueue.properties.cases.items.oneOf[0];
  branch.properties.participantEmail = { type: 'string' };
  branch.properties.displayName = { type: 'string' };
  const ps = sup(d);
  expectProblem(ps, 'supervision_forbidden_field', 'getSupervisionQueue 200 $.cases[].participantEmail');
  expectProblem(ps, 'supervision_forbidden_field', 'getSupervisionQueue 200 $.cases[].displayName');
});

test('as exceções da supervisão são exatas e só para corrections e correctedFeedback', () => {
  assert.deepEqual([...SUPERVISION_FORBIDDEN_EXCEPTIONS.keys()].sort(), [
    'getSupervisionFirstApproval 200 $.check.correctedFeedback',
    'getSupervisionFirstApproval 200 $.check.corrections',
  ]);
});

test('correctedFeedback fora da conferência falha (exceção não vale em outro caminho)', () => {
  const d = real();
  schemas(d).SupervisionDecisionRecord.properties.correctedFeedback = { type: 'string' };
  expectProblem(sup(d), 'supervision_forbidden_field', `${APPEAL} $.decision.correctedFeedback`);
});

test('campo recusado em resposta de erro da supervisão também falha', () => {
  const d = real();
  schemas(d).ErrorCaseNotOpen.properties.hiddenNotes = { type: 'string' };
  expectProblem(sup(d), 'supervision_forbidden_field', 'decideFailure 409 $.hiddenNotes');
});

// ---- lista exata de campos ----

test('campo novo de nome neutro numa resposta de sucesso falha com supervision_fields', () => {
  const d = real();
  schemas(d).ChallengeVersionMaterial.properties.extra = { type: 'string' };
  expectProblem(sup(d), 'supervision_fields', `${FAILURE} $.material.extra?`);
});

test('campo novo de nome neutro numa resposta de erro falha com supervision_fields', () => {
  const d = real();
  schemas(d).ErrorCaseNotOpen.properties.detail = { type: 'string' };
  expectProblem(sup(d), 'supervision_fields', 'decideFailure 409 $.detail?');
});

test('campo novo de nome neutro no erro 422 ou no default da supervisão também falha', () => {
  const d = real();
  schemas(d).ErrorInternal.properties.detail = { type: 'string' };
  schemas(d).ErrorValidationFailed.properties.detail = { type: 'string' };
  const ps = sup(d);
  expectProblem(ps, 'supervision_fields', 'decideAppeal default $.detail?');
  expectProblem(ps, 'supervision_fields', 'decideAppeal 422 $.detail?');
});

test('campo que deixa de ser obrigatório muda a entrada da lista e falha', () => {
  const d = real();
  const m = schemas(d).ChallengeVersionMaterial;
  m.required = m.required.filter((n) => n !== 'challengeVersion');
  const ps = sup(d);
  expectProblem(ps, 'supervision_fields', `${FAILURE} $.material.challengeVersion?`);
  expectProblem(ps, 'field_missing', `${FAILURE} $.material.challengeVersion`);
});

// Cada campo novo da supervisão, apagado do contrato, precisa falhar com field_missing.
const REMOVALS = [
  ['ChallengeVersionMaterial', 'challengeId', FAILURE, '$.material.challengeId'],
  ['ChallengeVersionMaterial', 'challengeVersion', FAILURE, '$.material.challengeVersion'],
  ['ChallengeVersionMaterial', 'title', APPEAL, '$.material.title'],
  ['ChallengeVersionMaterial', 'request', APPEAL, '$.material.request'],
  ['ChallengeVersionMaterial', 'scenario', APPEAL, '$.material.scenario'],
  ['ChallengeVersionMaterial', 'aiSolution', APPEAL, '$.material.aiSolution'],
  ['ChallengeVersionMaterial', 'evidence', APPEAL, '$.material.evidence'],
  ['ChallengeVersionMaterial', 'items', APPEAL, '$.material.items'],
  ['ChallengeVersionMaterial', 'newInformation', FIRST, '$.material.newInformation'],
  ['ParticipantResponse', 'decision', APPEAL, '$.response.decision'],
  ['ParticipantResponse', 'reassessment', APPEAL, '$.response.reassessment'],
  ['CriterionAssessment', 'criterionId', APPEAL, '$.criteria[].criterionId'],
  ['CriterionAssessment', 'assessment', FIRST, '$.criteria[].assessment'],
  ['CriterionAssessment', 'excerpt', FIRST, '$.criteria[].excerpt'],
  ['SupervisionDecisionRecord', 'justification', APPEAL, '$.decision.justification'],
  ['SupervisionDecisionRecord', 'feedback', FAILURE, '$.decision.feedback'],
  ['InvitationLink', 'expiresAt', 'createInvitation 201', '$.expiresAt'],
];
for (const [schema, prop, ctx, path] of REMOVALS) {
  test(`campo ${schema}.${prop} apagado falha com field_missing`, () => {
    const d = real();
    const s = schemas(d)[schema];
    delete s.properties[prop];
    s.required = s.required.filter((n) => n !== prop);
    expectProblem(sup(d), 'field_missing', `${ctx} ${path}`);
  });
}

test('manipulationFlagged e appealedResult apagados da contestação falham', () => {
  const d = real();
  for (const b of schemas(d).SupervisionAppeal.oneOf) {
    delete b.properties.manipulationFlagged;
    delete b.properties.appealedResult;
    b.required = b.required.filter((n) => !['manipulationFlagged', 'appealedResult'].includes(n));
  }
  const ps = sup(d);
  expectProblem(ps, 'field_missing', `${APPEAL} $.manipulationFlagged`);
  expectProblem(ps, 'field_missing', `${APPEAL} $.appealedResult`);
});

test('resposta de sucesso da supervisão sem lista exata falha', () => {
  const d = real();
  d.paths['/api/supervision/extra'] = {
    get: {
      ...structuredClone(d.paths['/api/supervision/queue'].get),
      operationId: 'getSupervisionExtra',
    },
  };
  expectProblem(sup(d), 'supervision_fields', 'getSupervisionExtra 200');
});

test('rota da lista que some do contrato falha com field_missing', () => {
  const d = real();
  delete d.paths['/api/supervision/first-approvals/{checkId}/check'];
  expectProblem(sup(d), 'field_missing', 'checkFirstApproval 201');
});

test('a lista exata cobre todas as respostas de sucesso da supervisão', () => {
  assert.deepEqual(Object.keys(SUPERVISION_FIELDS).sort(), [
    'checkFirstApproval 201',
    'createInvitation 201',
    'decideAppeal 201',
    'decideFailure 201',
    'getSupervisionAppeal 200',
    'getSupervisionFailure 200',
    'getSupervisionFirstApproval 200',
    'getSupervisionQueue 200',
  ]);
});

test('esquema aberto numa resposta da supervisão falha com supervision_unsupported', () => {
  const d = real();
  delete schemas(d).ChallengeVersionMaterial.additionalProperties;
  expectProblem(sup(d), 'supervision_unsupported', `${FAILURE} $.material`);
});

// ---- obrigatório em toda variação ----

for (const name of ['criteria', 'manipulationFlagged']) {
  for (const i of [0, 1]) {
    test(`${name} opcional na variação ${i} da contestação falha com field_not_required`, () => {
      const d = real();
      const b = schemas(d).SupervisionAppeal.oneOf[i];
      b.required = b.required.filter((n) => n !== name);
      expectProblem(sup(d), 'field_not_required', `${APPEAL} variação ${i} ${name}`);
    });
  }
}

test('nova variação da contestação sem criteria nem manipulationFlagged falha', () => {
  const d = real();
  const extra = structuredClone(schemas(d).SupervisionAppeal.oneOf[0]);
  extra.properties.state = { type: 'string', const: 'withdrawn' };
  delete extra.properties.criteria;
  delete extra.properties.manipulationFlagged;
  extra.required = extra.required.filter((n) => !['criteria', 'manipulationFlagged'].includes(n));
  schemas(d).SupervisionAppeal.oneOf.push(extra);
  const ps = sup(d);
  expectProblem(ps, 'field_not_required', `${APPEAL} variação 2 criteria`);
  expectProblem(ps, 'field_not_required', `${APPEAL} variação 2 manipulationFlagged`);
});

// ---- campos exigidos ao participante ----

test('contrato real tem todos os campos exigidos ao participante', () => {
  expectClean(checkRequiredFields(real()));
});

const PARTICIPANT_REMOVALS = [
  [(d) => delete schemas(d).Challenge.properties.challengeVersion, 'getChallenge 200 $.challengeVersion'],
  [(d) => delete schemas(d).AttemptCreated.properties.challengeVersion, 'startAttempt 201 $.challengeVersion'],
  [(d) => delete schemas(d).Attempt.properties.decision, 'getAttempt 200 $.decision?'],
  [(d) => delete schemas(d).Attempt.properties.reassessment, 'getAttempt 200 $.reassessment?'],
  [(d) => delete schemas(d).ParticipantSubmission.oneOf[1].properties.appeal, 'getSubmission 200 $.appeal?'],
  [
    (d) => delete schemas(d).ParticipantAppeal.oneOf[1].properties.appealedResult,
    'getSubmission 200 $.appeal.appealedResult',
  ],
  [(d) => delete schemas(d).AppealCreated.properties.state, 'createAppeal 201 $.state'],
  [
    (d) =>
      delete schemas(d).Dashboard.properties.tracks.items.properties.currentChallenge.properties
        .available,
    'getDashboard 200 $.tracks[].currentChallenge.available',
  ],
];
for (const [mutate, where] of PARTICIPANT_REMOVALS) {
  test(`campo exigido ao participante apagado falha: ${where}`, () => {
    const d = real();
    mutate(d);
    expectProblem(checkRequiredFields(d), 'field_missing', where);
  });
}

test('a tabela de campos exigidos ao participante cobre as respostas novas', () => {
  assert.deepEqual(Object.keys(REQUIRED_FIELDS).sort(), [
    'createAppeal 201',
    'getAttempt 200',
    'getChallenge 200',
    'getDashboard 200',
    'getSubmission 200',
    'startAttempt 201',
  ]);
});

// ---- tamanhos máximos ----

test('contrato real tem os tamanhos máximos decididos', () => {
  expectClean(checkLimits(real()));
});

for (const [name, want] of Object.entries(LIMITS)) {
  const key = want.maxLength !== undefined ? 'maxLength' : 'maxItems';
  test(`${name}.${key} diferente do decidido falha com limit_mismatch`, () => {
    const d = real();
    schemas(d)[name][key] += 1;
    expectProblem(checkLimits(d), 'limit_mismatch', `/components/schemas/${name}`);
  });
}

test('campo obrigatório sem a regra de não vazio falha com limit_mismatch', () => {
  for (const name of ['AnswerText', 'AppealReasonText', 'AssistantQuestionText', 'SupervisionText']) {
    const d = real();
    delete schemas(d)[name].pattern;
    expectProblem(checkLimits(d), 'limit_mismatch', `/components/schemas/${name}`);
  }
});

test('mínimo da senha diferente de 15 falha com limit_mismatch', () => {
  const d = real();
  schemas(d).NewPassword.minLength = 8;
  expectProblem(checkLimits(d), 'limit_mismatch', '/components/schemas/NewPassword');
});

test('campo que deixa de usar o esquema com limite falha com limit_mismatch', () => {
  for (const [ptr] of LIMIT_USES) {
    const d = real();
    const node = resolvePointer(d, `#${ptr}`);
    assert.ok(node, `ponteiro ${ptr}`);
    delete node.$ref;
    node.type = 'string';
    expectProblem(checkLimits(d), 'limit_mismatch', ptr);
  }
});

test('conferência completa do contrato real inclui supervisão, campos e limites', () => {
  const d = real();
  delete schemas(d).ChallengeVersionMaterial.properties.newInformation;
  schemas(d).ChallengeVersionMaterial.required = schemas(d).ChallengeVersionMaterial.required.filter(
    (n) => n !== 'newInformation',
  );
  schemas(d).AppealReasonText.maxLength = 5000;
  const ps = checkReal(d);
  expectProblem(ps, 'field_missing', `${APPEAL} $.material.newInformation`);
  expectProblem(ps, 'limit_mismatch', '/components/schemas/AppealReasonText');
});

// ---- formato de conteúdo ----

test('outro formato de conteúdo numa resposta de sucesso da supervisão falha', () => {
  const d = real();
  d.paths['/api/supervision/appeals/{appealId}'].get.responses['200'].content['text/html'] = {
    schema: { type: 'string' },
  };
  expectProblem(sup(d), 'supervision_unsupported', `${APPEAL} text/html`);
});

test('outro formato de conteúdo numa resposta de erro da supervisão falha', () => {
  const d = real();
  d.components.responses.CaseNotOpen.content['text/plain'] = { schema: { type: 'string' } };
  expectProblem(sup(d), 'supervision_unsupported', 'decideFailure 409 text/plain');
});

test('resposta da supervisão só com outro formato também falha', () => {
  const d = real();
  const r = d.paths['/api/supervision/queue'].get.responses['200'];
  r.content = { 'application/xml': { schema: { type: 'string' } } };
  const ps = checkSupervision(d);
  expectProblem(ps, 'supervision_unsupported', 'getSupervisionQueue 200 application/xml');
});

// ---- obrigatórios em todo ramo, para cada caso ----

const EVERY_VARIANT = {
  [FAILURE]: [
    'SupervisionFailure',
    ['id', 'state', 'cause', 'submissionId', 'createdAt', 'material', 'response'],
  ],
  [FIRST]: [
    'SupervisionFirstApproval',
    [
      'id',
      'state',
      'submissionId',
      'createdAt',
      'material',
      'response',
      'criteria',
      'result',
      'feedback',
    ],
  ],
  [APPEAL]: [
    'SupervisionAppeal',
    [
      'id',
      'state',
      'submissionId',
      'reason',
      'createdAt',
      'appealedResult',
      'appealedFeedback',
      'material',
      'response',
      'criteria',
      'manipulationFlagged',
    ],
  ],
};

test('a tabela de obrigatórios em todo ramo é a decidida', () => {
  assert.deepEqual(
    SUPERVISION_REQUIRED_EVERY_VARIANT,
    Object.fromEntries(Object.entries(EVERY_VARIANT).map(([ctx, [, names]]) => [ctx, names])),
  );
});

for (const [ctx, [schema, names]] of Object.entries(EVERY_VARIANT)) {
  for (const name of names) {
    for (const i of [0, 1]) {
      test(`${ctx}: ${name} opcional na variação ${i} falha com field_not_required`, () => {
        const d = real();
        const b = schemas(d)[schema].oneOf[i];
        b.required = b.required.filter((n) => n !== name);
        expectProblem(sup(d), 'field_not_required', `${ctx} variação ${i} ${name}`);
      });
    }
  }
}

// ---- limite de riscos no rascunho (testes explícitos, fora das tabelas) ----

test('DraftConcerns está em LIMITS com no máximo 5 e é usado por DraftSteps.concerns', () => {
  assert.deepEqual(LIMITS.DraftConcerns, { type: 'array', maxItems: 5 });
  assert.ok(
    LIMIT_USES.some(
      ([ptr, name]) =>
        ptr === '/components/schemas/DraftSteps/properties/concerns' && name === 'DraftConcerns',
    ),
  );
});

test('DraftConcerns com mais de 5 riscos falha com limit_mismatch', () => {
  const d = real();
  schemas(d).DraftConcerns.maxItems = 6;
  expectProblem(checkLimits(d), 'limit_mismatch', '/components/schemas/DraftConcerns');
});

test('DraftSteps.concerns sem o esquema com limite falha com limit_mismatch', () => {
  const d = real();
  schemas(d).DraftSteps.properties.concerns = {
    type: 'array',
    items: { $ref: '#/components/schemas/DraftConcern' },
  };
  expectProblem(checkLimits(d), 'limit_mismatch', '/components/schemas/DraftSteps/properties/concerns');
});
