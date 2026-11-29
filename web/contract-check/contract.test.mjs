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

// T-07: a pendência "Etapa 5 em tentativas posteriores" foi resolvida; o teste da redação
// neutra passou a exigir que a marca não exista mais e que a regra decidida esteja na rota.
test('a etapa 5 em tentativas posteriores aparece só como regra decidida, sem x-pending', () => {
  const resolved = 'Etapa 5 em tentativas posteriores: como a avaliação a considera.';
  assert.deepEqual(
    listMarks(result.doc).filter((m) => m.text === resolved),
    [],
  );
  const start = result.doc.paths['/api/challenges/{challengeId}/attempts'].post.description;
  assert.match(start, /na etapa 5, avalia-se se a decisão final considera a informação\s+nova/);
  assert.match(start, /sem exigir mudança/);
});

test('pendências resolvidas na T-07 não aparecem mais como x-pending', () => {
  const resolved = [
    'Relato de uso de IA',
    'Tentativas abertas ao mesmo tempo',
    'Critérios para o participante',
    'Critérios privados na supervisão',
    'Tamanhos máximos',
    'Limite de tentativas de entrada',
    'Efeito da contestação',
    'Contestações repetidas',
    'Justificativa da decisão humana',
    'Papéis',
    'Material do desafio na revisão da supervisão',
    'Resposta da pessoa na contestação',
    'Link para nova senha gerado pela supervisão',
    'Tamanho mínimo da senha',
    'Acesso aos dados',
  ];
  const hits = listMarks(result.doc).filter((m) => resolved.some((r) => m.text?.startsWith(r)));
  assert.deepEqual(hits, []);
});

// T-07: a decisão sobre contestação deixou de estar pendente; o teste que exigia a ausência da
// rota passou a exigir a rota de decisão com os erros decididos.
test('a decisão sobre contestação tem rota própria, sem retirar aprovação', () => {
  const item = result.doc.paths['/api/supervision/appeals/{appealId}/decision'];
  assert.deepEqual(Object.keys(item).sort(), ['parameters', 'post']);
  assert.equal(item.post.operationId, 'decideAppeal');
  const conflict = result.doc.components.schemas.ErrorAppealDecisionConflict;
  assert.deepEqual(conflict.properties.reason.enum, ['case_not_open', 'approval_not_removable']);
  assert.equal(result.doc.paths['/api/supervision/reviews/{reviewId}/decision'], undefined);
});

// ---- T-07: validação dos esquemas com dados fictícios ----

const decision = {
  investigate: { notes: 'Exemplo.' },
  concerns: [{ itemIds: ['i1'], risk: 'Risco.', consequence: 'Consequência.' }],
  decision: { choice: 'reject', justification: 'Motivo.' },
  verification: { itemIds: ['i1'], notes: 'Conferir.' },
  savedAt: at,
};
const material = {
  challengeId: 'c1',
  challengeVersion: 2,
  title: 'Desafio fictício',
  request: 'Pedido.',
  scenario: 'Cenário.',
  aiSolution: 'Solução.',
  evidence: [{ id: 'e1', title: 'Log', content: 'Conteúdo.' }],
  items: [{ id: 'i1', text: 'Item.' }],
  newInformation: 'Informação nova.',
};
const response = { decision, reassessment: { outcome: 'keep', justification: 'Mantenho.' } };

test('reavaliação sem relato de uso de IA, ou com relato vazio, é aceita', () => {
  accepts('Reassessment', { outcome: 'keep', justification: 'x' });
  accepts('Reassessment', { outcome: 'change', choice: 'adopt', justification: 'x' });
  accepts('Reassessment', { outcome: 'keep', justification: 'x', aiUsage: '' });
  rejects('Reassessment', { outcome: 'keep', justification: '   ' });
  rejects('Reassessment', { outcome: 'keep', justification: 'x', aiUsage: 'a'.repeat(2001) });
});

test('campos obrigatórios recusam texto vazio ou só com espaços', () => {
  for (const name of ['AnswerText', 'AppealReasonText', 'AssistantQuestionText', 'SupervisionText']) {
    rejects(name, '');
    rejects(name, ' \n\t ');
    accepts(name, ' x ');
  }
  rejects('SupervisionDecision', { result: 'approved', justification: ' ', feedback: 'y' });
  rejects('SupervisionDecision', { result: 'approved', justification: 'x', feedback: '' });
});

test('rascunho aceita textos vazios', () => {
  accepts('DraftSteps', {
    investigate: { notes: '' },
    concerns: [{ itemIds: [], risk: '', consequence: '' }],
    decision: { choice: 'adopt', justification: '' },
    verification: { itemIds: [], notes: '' },
  });
});

test('tamanhos máximos são contados em pontos de código', () => {
  accepts('AssistantQuestionText', 'a'.repeat(500));
  rejects('AssistantQuestionText', 'a'.repeat(501));
  // 500 emojis são 500 pontos de código e 1.000 unidades UTF-16.
  accepts('AssistantQuestionText', '😀'.repeat(500));
  rejects('AssistantQuestionText', '😀'.repeat(501));
  accepts('AnswerText', 'a'.repeat(2000));
  rejects('AnswerText', 'a'.repeat(2001));
  accepts('AppealReasonText', 'a'.repeat(1000));
  rejects('AppealReasonText', 'a'.repeat(1001));
  rejects('SupervisionText', 'a'.repeat(2001));
  rejects('AssistantAnswerText', 'a'.repeat(1501));
  rejects('NameText', 'a'.repeat(121));
});

test('até 5 riscos por resposta', () => {
  const concern = decision.concerns[0];
  accepts('SavedDecision', { ...decision, concerns: Array(5).fill(concern) });
  rejects('SavedDecision', { ...decision, concerns: Array(6).fill(concern) });
});

test('senha nova: mínimo 15 e máximo 128', () => {
  rejects('NewPassword', 'a'.repeat(14));
  accepts('NewPassword', 'a'.repeat(15));
  accepts('NewPassword', 'uma frase longa de senha com espaços e acentuação');
  accepts('NewPassword', 'a'.repeat(64));
  accepts('NewPassword', 'a'.repeat(128));
  rejects('NewPassword', 'a'.repeat(129));
});

test('conta tem um único papel no piloto', () => {
  accepts('Account', { id: 'a1', displayName: 'Pessoa fictícia', roles: ['participant'] });
  rejects('Account', { id: 'a1', displayName: 'x', roles: ['participant', 'supervisor'] });
});

test('contestação na entrega do participante: aberta e decidida, sem justificativa interna', () => {
  const done = { id: 's1', state: 'completed', updatedAt: at, result: 'approved', feedback: 'x' };
  accepts('ParticipantSubmission', { ...done, appeal: { id: 'a1', state: 'open', createdAt: at } });
  accepts('ParticipantSubmission', {
    ...done,
    appeal: { id: 'a1', state: 'decided', createdAt: at, decidedAt: at, appealedResult: 'changes_requested' },
  });
  rejects('ParticipantSubmission', {
    ...done,
    appeal: { id: 'a1', state: 'decided', createdAt: at, decidedAt: at },
  });
  rejects('ParticipantSubmission', {
    ...done,
    appeal: {
      id: 'a1',
      state: 'decided',
      createdAt: at,
      decidedAt: at,
      appealedResult: 'changes_requested',
      justification: 'interna',
    },
  });
  rejects('ParticipantSubmission', {
    id: 's1',
    state: 'evaluating',
    updatedAt: at,
    appeal: { id: 'a1', state: 'open', createdAt: at },
  });
});

test('conferência confirmed: sem correções, justificativa opcional', () => {
  accepts('FirstApprovalCheck', { outcome: 'confirmed' });
  accepts('FirstApprovalCheck', { outcome: 'confirmed', justification: 'Conferido.' });
  rejects('FirstApprovalCheck', { outcome: 'confirmed', corrections: ['evaluator'] });
  rejects('FirstApprovalCheck', { outcome: 'confirmed', correctedFeedback: 'x' });
});

test('conferência correction_needed: correções não vazias e justificativa', () => {
  accepts('FirstApprovalCheck', {
    outcome: 'correction_needed',
    corrections: ['evaluator', 'material'],
    justification: 'Ajustar o avaliador.',
  });
  rejects('FirstApprovalCheck', { outcome: 'correction_needed', corrections: [], justification: 'x' });
  rejects('FirstApprovalCheck', { outcome: 'correction_needed', justification: 'x' });
  rejects('FirstApprovalCheck', { outcome: 'correction_needed', corrections: ['evaluator'] });
  rejects('FirstApprovalCheck', {
    outcome: 'correction_needed',
    corrections: ['evaluator', 'evaluator'],
    justification: 'x',
  });
});

test('correctedFeedback é obrigatório com feedback nas correções e proibido sem ele', () => {
  accepts('FirstApprovalCheck', {
    outcome: 'correction_needed',
    corrections: ['feedback'],
    correctedFeedback: 'Retorno corrigido.',
    justification: 'x',
  });
  accepts('FirstApprovalCheck', {
    outcome: 'correction_needed',
    corrections: ['material', 'feedback'],
    correctedFeedback: 'Retorno corrigido.',
    justification: 'x',
  });
  rejects('FirstApprovalCheck', {
    outcome: 'correction_needed',
    corrections: ['feedback'],
    justification: 'x',
  });
  rejects('FirstApprovalCheck', {
    outcome: 'correction_needed',
    corrections: ['evaluator'],
    correctedFeedback: 'x',
    justification: 'x',
  });
});

test('contestação na supervisão exige criteria (vazio sem avaliação automática) e manipulationFlagged', () => {
  const open = {
    id: 'ap1',
    state: 'open',
    submissionId: 's1',
    reason: 'Motivo.',
    createdAt: at,
    appealedResult: 'changes_requested',
    appealedFeedback: 'x',
    material,
    response,
    criteria: [],
    manipulationFlagged: false,
  };
  accepts('SupervisionAppeal', open);
  accepts('SupervisionAppeal', {
    ...open,
    criteria: [{ criterionId: 'C1', assessment: 'x', excerpt: 'y' }],
  });
  const { criteria: _c, ...noCriteria } = open;
  const { manipulationFlagged: _m, ...noFlag } = open;
  rejects('SupervisionAppeal', noCriteria);
  rejects('SupervisionAppeal', noFlag);
  rejects('SupervisionAppeal', {
    ...open,
    criteria: [{ criterionId: 'C1', assessment: 'x', excerpt: 'y', text: 'texto do critério' }],
  });
});

test('resposta da pessoa na supervisão recusa o relato de uso de IA', () => {
  accepts('ParticipantResponse', response);
  rejects('ParticipantResponse', {
    decision,
    reassessment: { outcome: 'keep', justification: 'x', aiUsage: 'Usei IA.' },
  });
});

test('material da supervisão exige versão e informação da etapa 5', () => {
  accepts('ChallengeVersionMaterial', material);
  const { challengeVersion: _v, ...noVersion } = material;
  const { newInformation: _n, ...noInfo } = material;
  rejects('ChallengeVersionMaterial', noVersion);
  rejects('ChallengeVersionMaterial', noInfo);
  rejects('ChallengeVersionMaterial', { ...material, challengeVersion: 0 });
});

test('rascunho aceita até 5 riscos, com textos vazios, e recusa 6', () => {
  const concern = { itemIds: [], risk: '', consequence: '' };
  accepts('DraftSteps', { concerns: Array(5).fill(concern) });
  rejects('DraftSteps', { concerns: Array(6).fill(concern) });
});
