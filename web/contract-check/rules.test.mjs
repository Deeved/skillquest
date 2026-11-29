// Regras de rota (quem usa e quais erros), CSRF, marcas x-pending/x-proposal e resultado final.
import test from 'node:test';
import {
  checkFinalResult,
  checkMarks,
  checkRequiredOperations,
  checkRoutes,
  readDocs,
} from './check.mjs';
import { base, expectClean, expectProblem, real } from './helpers.mjs';

const ptr = (path, method) => `/paths/${path.replace(/\//g, '~1')}/${method}`;
const CHALLENGE = '/api/challenges/{challengeId}';
const DECISION = '/api/attempts/{attemptId}/decision';
const SESSION = '/api/session';

test('contrato-base passa nas regras de rota', () => {
  expectClean(checkRoutes(base()));
});

test('operação sem x-used-by falha com route_contract', () => {
  const d = base();
  delete d.paths[CHALLENGE].get['x-used-by'];
  expectProblem(checkRoutes(d), 'route_contract', ptr(CHALLENGE, 'get'));
});

test('x-used-by com valor fora da lista falha', () => {
  const d = base();
  d.paths[CHALLENGE].get['x-used-by'] = ['Qualquer um'];
  expectProblem(checkRoutes(d), 'route_contract', ptr(CHALLENGE, 'get'));
});

test('"Sem sessão" em operação com sessão falha', () => {
  const d = base();
  d.paths[CHALLENGE].get['x-used-by'] = ['Sem sessão'];
  expectProblem(checkRoutes(d), 'route_contract', ptr(CHALLENGE, 'get'));
});

test('operação com sessão sem 401 falha', () => {
  const d = base();
  delete d.paths[CHALLENGE].get.responses['401'];
  expectProblem(checkRoutes(d), 'route_contract', ptr(CHALLENGE, 'get'));
});

test('operação restrita a um papel sem 403 forbidden falha', () => {
  const d = base();
  delete d.paths[CHALLENGE].get.responses['403'];
  expectProblem(checkRoutes(d), 'route_contract', ptr(CHALLENGE, 'get'));
});

test('403 forbidden em operação que qualquer papel usa falha (erro que não pode ocorrer)', () => {
  const d = base();
  d.paths[SESSION].delete.responses['403'] = { $ref: '#/components/responses/E403OrCsrf' };
  expectProblem(checkRoutes(d), 'route_contract', ptr(SESSION, 'delete'));
});

test('código específico da tabela ausente falha', () => {
  const d = base();
  delete d.paths[DECISION].post.responses['409'];
  expectProblem(checkRoutes(d), 'route_contract', ptr(DECISION, 'post'));
});

test('código a mais, que a operação não pode retornar, falha', () => {
  const d = base();
  d.paths[CHALLENGE].get.responses['409'] = { $ref: '#/components/responses/E409Saved' };
  expectProblem(checkRoutes(d), 'route_contract', ptr(CHALLENGE, 'get'));
});

test('rota com corpo sem 422 validation_failed falha', () => {
  const d = base();
  delete d.paths[DECISION].post.responses['422'];
  expectProblem(checkRoutes(d), 'route_contract', ptr(DECISION, 'post'));
});

test('rota sem sessão que altera dados sem 403 origin_rejected falha', () => {
  const d = base();
  delete d.paths[SESSION].post.responses['403'];
  expectProblem(checkRoutes(d), 'route_contract', ptr(SESSION, 'post'));
});

test('operação sem default internal falha', () => {
  const d = base();
  delete d.paths[CHALLENGE].get.responses.default;
  expectProblem(checkRoutes(d), 'route_contract', ptr(CHALLENGE, 'get'));
});

test('erro sem reason em enum ou const falha', () => {
  const d = base();
  d.components.schemas.Err404.properties.reason = { type: 'string' };
  expectProblem(checkRoutes(d), 'route_contract', ptr(CHALLENGE, 'get'));
});

// ---- CSRF ----

test('POST com sessão sem X-CSRF-Token falha com csrf_missing', () => {
  const d = base();
  delete d.paths[DECISION].post.parameters;
  expectProblem(checkRoutes(d), 'csrf_missing', ptr(DECISION, 'post'));
});

test('DELETE com sessão sem X-CSRF-Token falha com csrf_missing', () => {
  const d = base();
  delete d.paths[SESSION].delete.parameters;
  expectProblem(checkRoutes(d), 'csrf_missing', ptr(SESSION, 'delete'));
});

test('PATCH com sessão sem X-CSRF-Token falha com csrf_missing', () => {
  const d = base();
  d.paths[CHALLENGE].patch = {
    ...structuredClone(d.paths[CHALLENGE].get),
    operationId: 'patchChallenge',
  };
  expectProblem(checkRoutes(d), 'csrf_missing', ptr(CHALLENGE, 'patch'));
});

test('X-CSRF-Token em GET falha com route_contract', () => {
  const d = base();
  d.paths[CHALLENGE].get.parameters = [{ $ref: '#/components/parameters/CsrfToken' }];
  expectProblem(checkRoutes(d), 'route_contract', ptr(CHALLENGE, 'get'));
});

// ---- x-pending e x-proposal ----

const marks = (d) => {
  const { openItemsText, proposalsText } = readDocs();
  return checkMarks(d, openItemsText, proposalsText);
};

test('x-pending com texto que está em open-items.md passa', () => {
  expectClean(marks(base()));
});

test('x-pending com texto fora de open-items.md falha com pending_ref', () => {
  const d = base();
  d['x-pending'][0].text = 'Assunto que não está nas pendências.';
  expectProblem(marks(d), 'pending_ref', '/x-pending/0');
});

test('x-pending com ref errada falha com pending_ref', () => {
  const d = base();
  d['x-pending'][0].ref = 'docs/proposals.md';
  expectProblem(marks(d), 'pending_ref', '/x-pending/0');
});

test('x-proposal que não aponta para proposals.md falha com pending_ref', () => {
  const d = base();
  d.paths[CHALLENGE].get['x-proposal'] = [{ text: 'Hospedagem.', ref: 'docs/open-items.md' }];
  expectProblem(marks(d), 'pending_ref', 'x-proposal/0');
});

test('x-pending com chave a mais ou lista vazia falha com pending_ref', () => {
  const d = base();
  d['x-pending'][0].extra = 1;
  d.components.schemas.Challenge['x-pending'] = [];
  const ps = marks(d);
  expectProblem(ps, 'pending_ref', '/x-pending/0');
  expectProblem(ps, 'pending_ref', '/components/schemas/Challenge/x-pending');
});

// ---- resultado final ----

test('human_review no resultado final falha com final_result_enum', () => {
  const d = base();
  d.components.schemas.FinalResult.enum.push('human_review');
  expectProblem(checkFinalResult(d), 'final_result_enum', '/components/schemas/FinalResult');
});

test('result que não aponta para FinalResult falha com final_result_enum', () => {
  const d = base();
  d.components.schemas.SupervisionDecision.properties.result = {
    type: 'string',
    enum: ['approved', 'changes_requested', 'human_review'],
  };
  const ps = checkFinalResult(d);
  expectProblem(
    ps,
    'final_result_enum',
    '/components/schemas/SupervisionDecision/properties/result',
  );
});

test('lista de operações obrigatórias detecta rota ausente', () => {
  expectProblem(checkRequiredOperations(base()), 'route_missing', 'askAssistant');
});

test('contrato real sem /api/health falha com route_missing getHealth', () => {
  const d = real();
  delete d.paths['/api/health'];
  expectProblem(checkRequiredOperations(d), 'route_missing', 'getHealth');
});

test('getHealth com x-used-by diferente de "Sem sessão" falha com route_used_by', () => {
  const d = real();
  d.paths['/api/health'].get['x-used-by'] = ['Participante'];
  expectProblem(checkRequiredOperations(d), 'route_used_by', ptr('/api/health', 'get'));
});
