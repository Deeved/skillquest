// Executa as conferências do contrato (npm run contract, chamado pelo make verify).
// 1. Autodemonstração: prova, com mini-suítes temporárias, que este executor falha com arquivo
//    ausente, arquivo vazio, teste pulado e teste com falha, e passa com suíte íntegra.
// 2. Roda as suítes reais da lista fixa abaixo. Nunca passa com zero testes.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { run } from 'node:test';
import { spec } from 'node:test/reporters';
import { fileURLToPath } from 'node:url';

const self = fileURLToPath(import.meta.url);
const here = dirname(self);
const CHILD_FLAG = '--child';
const CHILD_ENV = 'SKILLQUEST_CONTRACT_CHILD';

// Arquivos esperados e o número mínimo de testes reais de cada suíte.
const SUPPORT = ['check.mjs', 'helpers.mjs', 'fixtures/base.yaml', 'vendor/oas-3.1/schema.json'];
const SUITES = [
  ['structure.test.mjs', 41],
  ['participant.test.mjs', 35],
  ['rules.test.mjs', 25],
  ['contract.test.mjs', 26],
  ['hardening.test.mjs', 21],
  ['supervision.test.mjs', 130],
];

// Roda as suítes e devolve as mensagens de falha (lista vazia = passou).
async function runSuites(dir, suites) {
  const failures = [];
  for (const [file] of suites) {
    if (!existsSync(join(dir, file))) failures.push(`arquivo esperado ausente: ${file}`);
  }
  if (failures.length) return failures;
  const files = suites.map(([f]) => resolve(dir, f));
  const counts = new Map(files.map((f) => [f, 0]));
  const stream = run({ files, concurrency: 1 });
  const isFileEvent = (d) => d.name === d.file || resolve(String(d.name)) === d.file;
  stream.on('test:pass', (d) => {
    if (d.skip || d.todo) failures.push(`teste pulado ou todo: ${d.name} (${d.file})`);
    else if (d.details?.type === 'test' && !isFileEvent(d) && counts.has(d.file)) {
      counts.set(d.file, counts.get(d.file) + 1);
    }
  });
  stream.on('test:fail', (d) => {
    failures.push(
      d.todo
        ? `teste pulado ou todo: ${d.name} (${d.file})`
        : `teste falhou: ${d.name} (${d.file})`,
    );
  });
  const done = new Promise((ok, fail) => {
    const out = stream.compose(spec);
    out.on('error', fail);
    out.on('end', ok);
    out.pipe(process.stdout, { end: false });
  });
  await done;
  for (const [file, min] of suites) {
    const n = counts.get(resolve(dir, file));
    if (n === 0) failures.push(`zero testes em ${file}`);
    else if (n < min) failures.push(`${file}: ${n} testes, esperados ao menos ${min}`);
  }
  return failures;
}

// Ambiente dos processos filhos sem a herança do executor de testes do Node.
function childEnv() {
  const env = { ...process.env, [CHILD_ENV]: '1' };
  for (const k of Object.keys(env)) if (k.startsWith('NODE_TEST')) delete env[k];
  if (env.NODE_OPTIONS) {
    env.NODE_OPTIONS = env.NODE_OPTIONS.split(/\s+/)
      .filter((o) => o && !o.startsWith('--test'))
      .join(' ');
  }
  return env;
}

const SNIPPETS = {
  'ok.test.mjs': "import test from 'node:test';\ntest('passa', () => {});\n",
  'empty.test.mjs': '',
  'suite.test.mjs': "import { describe } from 'node:test';\ndescribe('vazia', () => {});\n",
  'skip.test.mjs': "import test from 'node:test';\ntest('pulado', { skip: true }, () => {});\n",
  'todo.test.mjs': "import test from 'node:test';\ntest('a fazer', { todo: true }, () => {});\n",
  'fail.test.mjs':
    "import test from 'node:test';\ntest('falha', () => { throw new Error('x'); });\n",
};

const DEMOS = [
  ['suíte íntegra', 'ok.test.mjs', 0, 'passou'],
  ['arquivo ausente', 'ausente.test.mjs', 1, 'arquivo esperado ausente'],
  ['arquivo vazio', 'empty.test.mjs', 1, 'zero testes'],
  ['suíte vazia', 'suite.test.mjs', 1, 'zero testes'],
  ['teste pulado', 'skip.test.mjs', 1, 'teste pulado ou todo'],
  ['teste todo', 'todo.test.mjs', 1, 'teste pulado ou todo'],
  ['teste com falha', 'fail.test.mjs', 1, 'teste falhou'],
];

function selfDemo() {
  const dir = mkdtempSync(join(tmpdir(), 'sq-contract-demo-'));
  const failures = [];
  try {
    for (const [name, body] of Object.entries(SNIPPETS)) writeFileSync(join(dir, name), body);
    for (const [label, file, status, message] of DEMOS) {
      const r = spawnSync(process.execPath, [self, CHILD_FLAG, dir, file], {
        env: childEnv(),
        encoding: 'utf8',
        timeout: 60_000,
      });
      const output = `${r.stdout}\n${r.stderr}`;
      const ok = r.status === status && output.includes(message);
      console.log(
        `autodemonstração: ${label}: saída ${r.status}, ${ok ? 'como esperado' : 'DIVERGIU'}`,
      );
      if (!ok)
        failures.push(
          `autodemonstração "${label}": esperada saída ${status} com "${message}"\n${output}`,
        );
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  return failures;
}

async function main() {
  const args = process.argv.slice(2);
  const major = Number(process.versions.node.split('.')[0]);
  if (major < 22) {
    console.error(`FALHOU: Node ${process.version}; é preciso 22 ou mais novo.`);
    return 1;
  }
  if (args[0] === CHILD_FLAG) {
    // Modo filho: só roda a suíte indicada; nunca roda a autodemonstração.
    const failures = await runSuites(args[1], [[args[2], 1]]);
    for (const f of failures) console.error(f);
    if (!failures.length) console.log('passou');
    return failures.length ? 1 : 0;
  }
  if (process.env[CHILD_ENV]) {
    console.error('FALHOU: chamada recursiva do executor fora do modo filho.');
    return 1;
  }
  const inherited = Object.keys(process.env).filter((k) => k.startsWith('NODE_TEST'));
  if (inherited.length) {
    // Com essa herança, os testes não rodam de fato; falha em vez de contar zero testes.
    console.error(
      `FALHOU: executor iniciado dentro de um teste do Node (${inherited.join(', ')}).`,
    );
    return 1;
  }
  console.log(`Conferidor do contrato, Node ${process.version}`);
  const missing = SUPPORT.filter((f) => !existsSync(join(here, f))).map(
    (f) => `arquivo esperado ausente: ${f}`,
  );
  const failures = [...missing];
  if (!missing.length) failures.push(...selfDemo());
  if (!failures.length) failures.push(...(await runSuites(here, SUITES)));
  if (failures.length) {
    console.error(`\nFALHOU:\n${failures.join('\n')}`);
    return 1;
  }
  const { checkContractFile, listMarks, listOperations } = await import('./check.mjs');
  const { doc } = checkContractFile();
  console.log('\nOperações (método, caminho, quem usa, erros):');
  for (const line of listOperations(doc)) console.log(`- ${line}`);
  console.log('\nPontos marcados no contrato:');
  for (const m of listMarks(doc)) console.log(`- ${m.kind} ${m.ptr}: ${m.text}`);
  console.log('\nContrato conferido.');
  return 0;
}

process.exitCode = 1;
main().then(
  (code) => process.exit(code),
  (err) => {
    console.error(err);
    process.exit(1);
  },
);
