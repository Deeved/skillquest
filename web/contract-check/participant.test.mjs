// Respostas que o participante (ou quem não tem sessão) pode receber: esquemas fechados,
// campos recusados, etapa 5 e retorno antes da conclusão.
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FORBIDDEN_FIELD_EXCEPTIONS,
  PARTICIPANT_BRANCH_PROPERTIES,
  checkParticipant,
  checkParticipantBranches,
} from './check.mjs';
import { base, check, expectClean, expectProblem, real } from './helpers.mjs';

const challenge = (d) => d.components.schemas.Challenge;

test('objeto interno sem additionalProperties falha com participant_open_schema', () => {
  const d = base();
  delete challenge(d).properties.evidence.additionalProperties;
  expectProblem(checkParticipant(d), 'participant_open_schema', 'getChallenge 200 $.evidence');
});

test('additionalProperties: true falha com participant_open_schema', () => {
  const d = base();
  challenge(d).properties.evidence.additionalProperties = true;
  expectProblem(checkParticipant(d), 'participant_open_schema', 'getChallenge 200 $.evidence');
});

test('mapa livre (additionalProperties com esquema) falha', () => {
  const d = base();
  challenge(d).properties.evidence.additionalProperties = { type: 'string' };
  expectProblem(checkParticipant(d), 'participant_open_schema', 'getChallenge 200 $.evidence');
});

test('campo recusado dentro de item de lista falha', () => {
  const d = base();
  challenge(d).properties.items.items.properties.isCorrect = { type: 'boolean' };
  expectProblem(
    checkParticipant(d),
    'participant_forbidden_field',
    'getChallenge 200 $.items[].isCorrect',
  );
});

test('rota do participante com esquema sem o prefixo Participant e campo recusado falha', () => {
  const d = base();
  d.components.schemas.Foo = {
    type: 'object',
    additionalProperties: false,
    properties: { answerKey: { type: 'string' } },
  };
  d.paths['/api/challenges/{challengeId}'].get.responses['200'].content['application/json'].schema =
    {
      $ref: '#/components/schemas/Foo',
    };
  expectProblem(checkParticipant(d), 'participant_forbidden_field', 'getChallenge 200 $.answerKey');
});

test('nome liberado numa rota (csrfToken) usado em outro lugar falha', () => {
  const d = base();
  challenge(d).properties.csrfToken = { type: 'string' };
  expectProblem(checkParticipant(d), 'participant_forbidden_field', 'getChallenge 200 $.csrfToken');
});

test('nome liberado numa rota (justification) usado em outro lugar falha', () => {
  const d = base();
  challenge(d).properties.justification = { type: 'string' };
  expectProblem(
    checkParticipant(d),
    'participant_forbidden_field',
    'getChallenge 200 $.justification',
  );
});

test('as exceções são exatas por operação, status e caminho', () => {
  for (const key of FORBIDDEN_FIELD_EXCEPTIONS.keys()) {
    assert.match(key, /^[a-zA-Z]+ \d{3} \$\.[\w.[\]]+$/);
  }
  expectClean(checkParticipant(base()));
});

test('campo recusado em resposta de erro também falha', () => {
  const d = base();
  d.components.schemas.Err404.properties.hiddenHint = { type: 'string' };
  expectProblem(
    checkParticipant(d),
    'participant_forbidden_field',
    'getChallenge 404 $.hiddenHint',
  );
});

test('campo recusado em rota sem sessão falha', () => {
  const d = base();
  d.components.schemas.Session.properties.score = { type: 'integer' };
  expectProblem(checkParticipant(d), 'participant_forbidden_field', 'createSession 201 $.score');
});

test('rota usada pelo participante e pela supervisão é percorrida', () => {
  const d = base();
  d.components.schemas.ParticipantSubmission.oneOf[1].properties.criteriaPassed = {
    type: 'integer',
  };
  expectProblem(
    checkParticipant(d),
    'participant_forbidden_field',
    'getSubmission 200 $.criteriaPassed',
  );
});

test('rota só da supervisão não entra no percurso do participante', () => {
  const d = base();
  const s =
    d.paths['/api/supervision/failures/{failureId}/decision'].post.responses['201'].content[
      'application/json'
    ].schema;
  s.properties.proposedFeedback = { type: 'string' };
  expectClean(checkParticipant(d));
});

test('array sem items falha com participant_unsupported', () => {
  const d = base();
  delete challenge(d).properties.items.items;
  expectProblem(checkParticipant(d), 'participant_unsupported', 'getChallenge 200 $.items');
});

test('resposta com content sem schema falha com participant_unsupported', () => {
  const d = base();
  delete d.paths['/api/challenges/{challengeId}'].get.responses['200'].content['application/json']
    .schema;
  expectProblem(
    checkParticipant(d),
    'participant_unsupported',
    'getChallenge 200 application/json',
  );
});

test('esquema sem type falha com participant_unsupported', () => {
  const d = base();
  delete challenge(d).properties.id.type;
  expectProblem(checkParticipant(d), 'participant_unsupported', 'getChallenge 200 $.id');
});

test('forma fora da lista (patternProperties) falha com participant_unsupported', () => {
  const d = base();
  challenge(d).properties.evidence.patternProperties = { '^x': { type: 'string' } };
  expectProblem(checkParticipant(d), 'participant_unsupported', 'getChallenge 200 $.evidence');
});

test('ciclo de $ref falha com participant_unsupported', () => {
  const d = base();
  challenge(d).properties.evidence.properties.self = { $ref: '#/components/schemas/Challenge' };
  expectProblem(checkParticipant(d), 'participant_unsupported', 'getChallenge 200 $.evidence.self');
});

// ---- etapa 5 ----

test('informação da etapa 5 em outra resposta falha com step5_leak', () => {
  const d = base();
  challenge(d).properties.newInformation = { type: 'string' };
  expectProblem(checkParticipant(d), 'step5_leak', 'getChallenge 200 $.newInformation');
});

test('informação da etapa 5 em resposta de erro falha com step5_leak', () => {
  const d = base();
  d.components.schemas.Err409NotSaved.properties.newInformation = { type: 'string' };
  expectProblem(checkParticipant(d), 'step5_leak', 'getNewInformation 409 $.newInformation');
});

test('rota da etapa 5 sem 409 decision_not_saved falha com step5_gate', () => {
  const d = base();
  delete d.paths['/api/attempts/{attemptId}/new-information'].get.responses['409'];
  expectProblem(checkParticipant(d), 'step5_gate', 'new-information/get');
});

// ---- retorno antes da conclusão ----

test('ramo pendente com feedback falha com pending_exposes_result', () => {
  const d = base();
  d.components.schemas.ParticipantSubmission.oneOf[0].properties.feedback = { type: 'string' };
  expectProblem(check(d), 'pending_exposes_result', 'getSubmission 200');
});

test('ramo pendente com result falha com pending_exposes_result', () => {
  const d = base();
  d.components.schemas.ParticipantSubmission.oneOf[0].properties.result = {
    $ref: '#/components/schemas/FinalResult',
  };
  expectProblem(check(d), 'pending_exposes_result', 'getSubmission 200');
});

// ---- T-07 ----

test('sinalização de manipulação na resposta ao participante falha', () => {
  const d = base();
  d.components.schemas.ParticipantSubmission.oneOf[1].properties.manipulationFlagged = {
    type: 'boolean',
  };
  expectProblem(
    checkParticipant(d),
    'participant_forbidden_field',
    'getSubmission 200 $.manipulationFlagged',
  );
});

test('justificativa interna da supervisão na contestação do participante falha', () => {
  const d = real();
  d.components.schemas.ParticipantAppeal.oneOf[1].properties.justification = { type: 'string' };
  expectProblem(
    checkParticipant(d),
    'participant_forbidden_field',
    'getSubmission 200 $.appeal.justification',
  );
});

test('cause e failureCause na entrega do participante falham pelo nome', () => {
  for (const name of ['cause', 'failureCause']) {
    for (const i of [0, 1]) {
      const d = real();
      d.components.schemas.ParticipantSubmission.oneOf[i].properties[name] = {
        $ref: '#/components/schemas/FailureCause',
      };
      expectProblem(
        checkParticipant(d),
        'participant_forbidden_field',
        `getSubmission 200 $.${name}`,
      );
    }
  }
});

test('as exceções de campo recusado são exatamente as listadas', () => {
  assert.deepEqual([...FORBIDDEN_FIELD_EXCEPTIONS.keys()].sort(), [
    'askAssistant 201 $.answer',
    'createSession 201 $.csrfToken',
    'getAttempt 200 $.decision.decision.justification',
    'getAttempt 200 $.draft.decision.justification',
    'getAttempt 200 $.reassessment.justification',
    'getSession 200 $.csrfToken',
    'listAssistantQuestions 200 $.questions[].answer',
    'saveDecision 201 $.decision.justification',
    'saveDraft 200 $.decision.decision.justification',
    'saveDraft 200 $.draft.decision.justification',
    'saveDraft 200 $.reassessment.justification',
  ]);
});

test('contrato real passa no percurso do participante', () => {
  expectClean(checkParticipant(real()));
});

// ---- propriedades exatas da entrega e da contestação (D3) ----

test('a lista exata dos ramos da entrega e da contestação é a decidida', () => {
  assert.deepEqual(PARTICIPANT_BRANCH_PROPERTIES, {
    ParticipantSubmission: [
      ['id', 'state', 'updatedAt'],
      ['id', 'state', 'updatedAt', 'result', 'feedback', 'appeal'],
    ],
    ParticipantAppeal: [
      ['id', 'state', 'createdAt'],
      ['id', 'state', 'createdAt', 'decidedAt', 'appealedResult'],
    ],
  });
  expectClean(checkParticipantBranches(real()));
});

for (const [name, n] of [
  ['ParticipantSubmission', 2],
  ['ParticipantAppeal', 2],
]) {
  for (let i = 0; i < n; i++) {
    test(`failureReason no ramo ${i} de ${name} falha com participant_branch`, () => {
      const d = real();
      d.components.schemas[name].oneOf[i].properties.failureReason = { type: 'string' };
      expectProblem(
        checkParticipantBranches(d),
        'participant_branch',
        `/components/schemas/${name}/oneOf/${i}/properties/failureReason`,
      );
    });
  }
}

test('propriedade de nome neutro a mais na entrega pendente também falha', () => {
  const d = real();
  d.components.schemas.ParticipantSubmission.oneOf[0].properties.detail = { type: 'string' };
  expectProblem(
    checkParticipantBranches(d),
    'participant_branch',
    '/components/schemas/ParticipantSubmission/oneOf/0/properties/detail',
  );
});

test('propriedade que some de um ramo falha com participant_branch', () => {
  const d = real();
  delete d.components.schemas.ParticipantAppeal.oneOf[1].properties.appealedResult;
  expectProblem(
    checkParticipantBranches(d),
    'participant_branch',
    '/components/schemas/ParticipantAppeal/oneOf/1/properties/appealedResult',
  );
});

test('ramo a mais na entrega falha com participant_branch', () => {
  const d = real();
  d.components.schemas.ParticipantSubmission.oneOf.push(
    structuredClone(d.components.schemas.ParticipantSubmission.oneOf[0]),
  );
  expectProblem(
    checkParticipantBranches(d),
    'participant_branch',
    '/components/schemas/ParticipantSubmission',
  );
});
