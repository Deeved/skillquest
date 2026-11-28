// Apoio aos testes do conferidor. Nenhum teste busca nada na rede.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { CONTRACT_PATH, checkDocument, formatProblems, loadOfficial, readDocs } from './check.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const baseText = readFileSync(resolve(here, 'fixtures/base.yaml'), 'utf8');

let official = null;
export function officialValidator() {
  if (!official) {
    const r = loadOfficial();
    assert.equal(
      formatProblems(r.problems),
      '',
      'o esquema oficial precisa carregar sem problemas',
    );
    official = r.validate;
  }
  return official;
}

// Cópia íntegra e nova do contrato-base fictício.
export const base = () => parse(baseText);

// Cópia em memória do contrato real; o arquivo não é alterado.
export const real = () => parse(readFileSync(CONTRACT_PATH, 'utf8'));

// Todas as conferências do contrato real, inclusive as operações obrigatórias.
export const checkReal = (doc) =>
  checkDocument(doc, { official: officialValidator(), ...readDocs(), requireOperations: true })
    .problems;

export const check = (doc) =>
  checkDocument(doc, { official: officialValidator(), ...readDocs() }).problems;

// Exige ao menos um problema com o código e com o caminho indicado (texto contido no caminho).
export function expectProblem(problems, code, pathPart) {
  const hit = problems.some((p) => p.code === code && p.path.includes(pathPart));
  assert.ok(
    hit,
    `esperado ${code} em ${pathPart}; obtido:\n${formatProblems(problems) || '(nenhum)'}`,
  );
}

export const expectClean = (problems) => assert.equal(formatProblems(problems), '');
