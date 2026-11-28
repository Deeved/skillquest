// Validação do arquivo real contracts/openapi.yaml, com todas as conferências,
// e respostas fictícias conferidas contra os esquemas do contrato real.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { CONTRACT_PATH, REPO, checkContractFile, formatProblems, listMarks } from './check.mjs';

const result = checkContractFile(CONTRACT_PATH);

test('contracts/openapi.yaml passa em todas as conferências', () => {
  // Primeiro a lista de problemas, para que o motivo (por exemplo, contract_missing) apareça na saída.
  assert.equal(formatProblems(result.problems), '');
  assert.notEqual(result.doc, null, 'o contrato precisa ser lido');
});

const validator = (name) => {
  const v = result.validators.get(`/components/schemas/${name}`);
  assert.ok(v, `validador de ${name}`);
  return v;
};

const accepts = (name, value) => {
  const v = validator(name);
  assert.equal(
    v(value),
    true,
    `${name} deveria aceitar ${JSON.stringify(value)}: ${JSON.stringify(v.errors)}`,
  );
};
const rejects = (name, value) => {
  assert.equal(validator(name)(value), false, `${name} deveria recusar ${JSON.stringify(value)}`);
};

const at = '2026-11-28T12:00:00Z';

test('entrega pendente sem resultado nem retorno é aceita', () => {
  for (const state of ['received', 'evaluating', 'awaiting_human']) {
    accepts('ParticipantSubmission', { id: 's1', state, updatedAt: at });
  }
});

test('entrega concluída com resultado final e retorno é aceita', () => {
  for (const r of ['approved', 'changes_requested']) {
    accepts('ParticipantSubmission', {
      id: 's1',
      state: 'completed',
      updatedAt: at,
      result: r,
      feedback: 'Exemplo.',
    });
  }
});

test('retorno ou resultado antes da conclusão é recusado', () => {
  rejects('ParticipantSubmission', { id: 's1', state: 'evaluating', updatedAt: at, feedback: 'x' });
  rejects('ParticipantSubmission', {
    id: 's1',
    state: 'received',
    updatedAt: at,
    result: 'approved',
  });
  rejects('ParticipantSubmission', {
    id: 's1',
    state: 'awaiting_human',
    updatedAt: at,
    result: 'changes_requested',
    feedback: 'x',
  });
});

test('entrega concluída sem retorno ou com human_review é recusada', () => {
  rejects('ParticipantSubmission', {
    id: 's1',
    state: 'completed',
    updatedAt: at,
    result: 'approved',
  });
  rejects('ParticipantSubmission', {
    id: 's1',
    state: 'completed',
    updatedAt: at,
    result: 'human_review',
    feedback: 'x',
  });
});

test('decisão humana exige result final, justification e feedback', () => {
  accepts('SupervisionDecision', { result: 'approved', justification: 'x', feedback: 'y' });
  accepts('SupervisionDecision', {
    result: 'changes_requested',
    justification: 'x',
    feedback: 'y',
  });
  rejects('SupervisionDecision', { result: 'human_review', justification: 'x', feedback: 'y' });
  rejects('SupervisionDecision', { result: 'approved', justification: 'x' });
  rejects('SupervisionDecision', { result: 'approved', feedback: 'y' });
});

test('reavaliação: manter ou mudar, com relato de uso de IA em texto livre', () => {
  accepts('Reassessment', {
    outcome: 'keep',
    justification: 'x',
    aiUsage: 'Usei um assistente externo.',
  });
  accepts('Reassessment', {
    outcome: 'change',
    choice: 'reject',
    justification: 'x',
    aiUsage: 'Não usei.',
  });
  rejects('Reassessment', { outcome: 'change', justification: 'x', aiUsage: 'x' });
  rejects('Reassessment', {
    outcome: 'keep',
    justification: 'x',
    aiUsage: 'x',
    aiUsageCategory: 'a',
  });
});

test('a mensagem de assistente indisponível é a de docs/spend-limit.md', () => {
  const msg = result.doc.components.schemas.ErrorAssistantUnavailable.properties.message.const;
  assert.ok(readFileSync(resolve(REPO, 'docs/spend-limit.md'), 'utf8').includes(msg));
});

test('a etapa 5 em tentativas posteriores aparece só com a redação neutra aprovada', () => {
  const neutral = 'Etapa 5 em tentativas posteriores: como a avaliação a considera.';
  const marks = listMarks(result.doc).filter((m) => m.text === neutral);
  assert.deepEqual(marks.map((m) => m.ptr).sort(), [
    '/paths/~1api~1attempts~1{attemptId}~1new-information/get',
    '/paths/~1api~1challenges~1{challengeId}~1attempts/post',
  ]);
  const text = readFileSync(CONTRACT_PATH, 'utf8');
  assert.equal(text.split('tentativas posteriores').length - 1, 2);
});

test('a decisão sobre contestação fica fora do contrato', () => {
  const paths = Object.keys(result.doc.paths);
  assert.equal(
    paths.some((p) => p.startsWith('/api/supervision/appeals/') && p.endsWith('/decision')),
    false,
  );
  assert.deepEqual(Object.keys(result.doc.paths['/api/supervision/appeals/{appealId}']).sort(), [
    'get',
    'parameters',
  ]);
});
