// Conferências do contrato da API (T-05). Lê arquivos locais e não usa a rede.
// Cada falha é um problema { code, path, message }; nenhuma conferência é opcional.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const require = createRequire(import.meta.url);
const Ajv2020 = require('ajv/dist/2020').default;
const addFormats = require('ajv-formats').default;

const here = dirname(fileURLToPath(import.meta.url));
export const REPO = resolve(here, '../..');
export const CONTRACT_PATH = resolve(REPO, 'contracts/openapi.yaml');
export const OPEN_ITEMS_PATH = resolve(REPO, 'docs/open-items.md');
export const PROPOSALS_PATH = resolve(REPO, 'docs/proposals.md');
export const OFFICIAL_SCHEMA_PATH = resolve(here, 'vendor/oas-3.1/schema.json');
export const OFFICIAL_SHA_PATH = resolve(here, 'vendor/oas-3.1/schema.json.sha256');

const METHODS = ['get', 'put', 'post', 'delete', 'patch', 'head', 'options', 'trace'];
const UNSAFE = new Set(['post', 'put', 'patch', 'delete']);
const NO_SESSION = 'Sem sessão';
const ROLES = ['Participante', 'Supervisão'];
const PENDING_STATES = ['received', 'evaluating', 'awaiting_human'];
const FINAL_RESULTS = ['approved', 'changes_requested'];

export const problem = (code, path, message) => ({ code, path, message });

// ---------- leitura ----------

export function loadContract(path = CONTRACT_PATH) {
  if (!existsSync(path)) {
    return { doc: null, problems: [problem('contract_missing', path, 'contrato ausente')] };
  }
  try {
    const doc = parse(readFileSync(path, 'utf8'), { strict: true, uniqueKeys: true });
    return { doc, problems: [] };
  } catch (err) {
    return { doc: null, problems: [problem('yaml_invalid', path, String(err.message))] };
  }
}

// ---------- esquema oficial (derivado em memória; o arquivo não muda) ----------

export function checkVendorHash(schemaPath = OFFICIAL_SCHEMA_PATH, shaPath = OFFICIAL_SHA_PATH) {
  if (!existsSync(schemaPath) || !existsSync(shaPath)) {
    return [problem('vendor_hash', schemaPath, 'esquema oficial ou arquivo de sha256 ausente')];
  }
  const expected = readFileSync(shaPath, 'utf8').trim().split(/\s+/)[0];
  const actual = createHash('sha256').update(readFileSync(schemaPath)).digest('hex');
  return /^[0-9a-f]{64}$/.test(expected) && actual === expected
    ? []
    : [problem('vendor_hash', schemaPath, `sha256 ${actual} difere do registrado`)];
}

const EXPECTED_META = {
  $comment: 'https://spec.openapis.org/oas/v3.1#schema-object',
  $dynamicAnchor: 'meta',
  type: ['object', 'boolean'],
};

// Troca os nós {"$dynamicRef": "#meta"} por {"$ref": "#/$defs/schema"} numa cópia.
// Motivo e limites em vendor/oas-3.1/SOURCE.md.
export function deriveOfficialSchema(original) {
  const fail = (msg) => ({
    schema: null,
    problems: [problem('oas_schema_changed', 'vendor/oas-3.1/schema.json', msg)],
  });
  let replaced = 0;
  let otherDynamicRefs = 0;
  const anchors = [];
  const walk = (node, ptr) => {
    if (Array.isArray(node)) return node.map((v, i) => walk(v, `${ptr}/${i}`));
    if (!node || typeof node !== 'object') return node;
    const keys = Object.keys(node);
    if (keys.length === 1 && keys[0] === '$dynamicRef' && node.$dynamicRef === '#meta') {
      replaced++;
      return { $ref: '#/$defs/schema' };
    }
    const out = {};
    for (const k of keys) {
      if (k === '$dynamicRef') otherDynamicRefs++;
      if (k === '$dynamicAnchor') anchors.push({ ptr, value: node[k] });
      out[k] = walk(node[k], `${ptr}/${k}`);
    }
    return out;
  };
  const schema = walk(original, '');
  if (original?.$schema !== 'https://json-schema.org/draft/2020-12/schema') {
    return fail('$schema não é 2020-12');
  }
  if (!String(original?.$id).endsWith('/2026-11-05'))
    return fail('$id não é a iteração 2026-11-05');
  if (replaced !== 4) return fail(`${replaced} substituições; esperadas exatamente 4`);
  if (otherDynamicRefs !== 0) return fail(`${otherDynamicRefs} $dynamicRef restante(s)`);
  if (anchors.length !== 1 || anchors[0].ptr !== '/$defs/schema' || anchors[0].value !== 'meta') {
    return fail('esperada uma única $dynamicAnchor "meta" em $defs/schema');
  }
  if (JSON.stringify(original.$defs.schema) !== JSON.stringify(EXPECTED_META)) {
    return fail('$defs/schema difere do esperado');
  }
  return { schema, problems: [] };
}

// Único aviso tolerado do Ajv ao compilar o esquema oficial (registrado como limitação).
const TOLERATED_WARNING =
  /^unknown format "media-range" ignored in schema at path "#\/propertyNames"$/;

export function warningProblems(warnings, tolerate) {
  return warnings
    .filter((w) => !(tolerate && TOLERATED_WARNING.test(w)))
    .map((w) => problem('ajv_warning', 'ajv', w));
}

function capturingLogger(sink) {
  const push = (...args) => sink.push(args.map(String).join(' '));
  return { log: push, warn: push, error: push };
}

export function compileOfficial(original) {
  const { schema, problems } = deriveOfficialSchema(original);
  if (!schema) return { validate: null, problems };
  const warnings = [];
  const ajv = new Ajv2020({ strict: false, allErrors: true, logger: capturingLogger(warnings) });
  addFormats(ajv);
  const validate = ajv.compile(schema);
  return { validate, problems: warningProblems(warnings, true) };
}

export function loadOfficial() {
  const hash = checkVendorHash();
  if (hash.length) return { validate: null, problems: hash };
  return compileOfficial(JSON.parse(readFileSync(OFFICIAL_SCHEMA_PATH, 'utf8')));
}

export function checkOasStructure(doc, validate) {
  if (validate(doc)) return [];
  return validate.errors.map((e) =>
    problem('oas_structure', e.instancePath || '/', `${e.keyword}: ${e.message}`),
  );
}

// ---------- utilidades ----------

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const esc = (s) => String(s).replace(/~/g, '~0').replace(/\//g, '~1');

export function resolvePointer(doc, ref) {
  if (typeof ref !== 'string' || !ref.startsWith('#')) return undefined;
  const parts = ref.slice(1).split('/').slice(1);
  let cur = doc;
  for (const raw of parts) {
    const key = raw.replace(/~1/g, '/').replace(/~0/g, '~');
    if (!isObj(cur) && !Array.isArray(cur)) return undefined;
    if (!(key in cur)) return undefined;
    cur = cur[key];
  }
  return cur;
}

const deref = (doc, node) =>
  isObj(node) && typeof node.$ref === 'string' ? resolvePointer(doc, node.$ref) : node;

export function operations(doc) {
  const out = [];
  for (const [path, item] of Object.entries(doc?.paths ?? {})) {
    if (!isObj(item)) continue;
    for (const method of METHODS) {
      const op = item[method];
      if (!isObj(op)) continue;
      const params = [...(item.parameters ?? []), ...(op.parameters ?? [])];
      const security = op.security ?? doc.security ?? [];
      out.push({
        path,
        method,
        op,
        id: op.operationId ?? `${method} ${path}`,
        params,
        session: !(Array.isArray(security) && security.length === 0),
        ptr: `/paths/${esc(path)}/${method}`,
      });
    }
  }
  return out;
}

// ---------- $ref ----------

export function checkRefs(doc) {
  const problems = [];
  const walk = (node, ptr) => {
    if (Array.isArray(node)) return node.forEach((v, i) => walk(v, `${ptr}/${i}`));
    if (!isObj(node)) return;
    for (const [k, v] of Object.entries(node)) {
      if (k === '$ref' && typeof v === 'string') {
        if (!v.startsWith('#/')) {
          problems.push(problem('ref_unresolved', ptr, `$ref externo recusado: ${v}`));
        } else if (resolvePointer(doc, v) === undefined) {
          problems.push(problem('ref_unresolved', ptr, `não resolve: ${v}`));
        }
      } else {
        walk(v, `${ptr}/${esc(k)}`);
      }
    }
  };
  walk(doc, '');
  return problems;
}

// ---------- Schema Objects ----------

// Lista todos os Schema Objects declarados no contrato e as formas não suportadas.
export function collectSchemas(doc) {
  const roots = [];
  const media = [];
  const problems = [];
  if (doc?.webhooks !== undefined)
    problems.push(problem('oas_unsupported', '/webhooks', 'não suportado'));
  if (doc?.components?.pathItems !== undefined)
    problems.push(problem('oas_unsupported', '/components/pathItems', 'não suportado'));
  const unsupported = (ptr, what) => problems.push(problem('oas_unsupported', ptr, what));
  const addMediaMap = (content, ptr) => {
    if (!isObj(content)) return;
    for (const [type, mt] of Object.entries(content)) {
      const p = `${ptr}/content/${esc(type)}`;
      if (!isObj(mt)) continue;
      if (mt.encoding !== undefined) unsupported(`${p}/encoding`, 'encoding não suportado');
      if (mt.schema !== undefined) roots.push({ ptr: `${p}/schema`, schema: mt.schema });
      media.push({ ptr: p, mt });
    }
  };
  // Parâmetros e cabeçalhos: sem content, example nem examples (inclusive em components).
  const checkSimple = (node, ptr, kind) => {
    if (node.content !== undefined) unsupported(ptr, `content em ${kind}`);
    if (node.example !== undefined) unsupported(`${ptr}/example`, `example em ${kind}`);
    if (node.examples !== undefined) unsupported(`${ptr}/examples`, `examples em ${kind}`);
  };
  const addHeaders = (headers, ptr) => {
    for (const [name, h] of Object.entries(headers ?? {})) {
      if (!isObj(h) || h.$ref) continue;
      const hp = `${ptr}/headers/${esc(name)}`;
      checkSimple(h, hp, 'cabeçalho');
      if (h.schema !== undefined) roots.push({ ptr: `${hp}/schema`, schema: h.schema });
    }
  };
  const addParam = (p, ptr) => {
    if (!isObj(p) || p.$ref) return;
    checkSimple(p, ptr, 'parâmetro');
    if (p.schema !== undefined) roots.push({ ptr: `${ptr}/schema`, schema: p.schema });
  };
  const addResponse = (r, ptr) => {
    if (!isObj(r) || r.$ref) return;
    addMediaMap(r.content, ptr);
    addHeaders(r.headers, ptr);
  };
  const c = doc?.components ?? {};
  for (const [n, s] of Object.entries(c.schemas ?? {})) {
    roots.push({ ptr: `/components/schemas/${esc(n)}`, schema: s });
  }
  for (const [n, p] of Object.entries(c.parameters ?? {}))
    addParam(p, `/components/parameters/${esc(n)}`);
  addHeaders(c.headers, '/components');
  for (const [n, b] of Object.entries(c.requestBodies ?? {})) {
    if (isObj(b) && !b.$ref) addMediaMap(b.content, `/components/requestBodies/${esc(n)}`);
  }
  for (const [n, r] of Object.entries(c.responses ?? {}))
    addResponse(r, `/components/responses/${esc(n)}`);
  if (c.callbacks !== undefined) {
    problems.push(problem('oas_unsupported', '/components/callbacks', 'não suportado'));
  }
  for (const [path, item] of Object.entries(doc?.paths ?? {})) {
    const ip = `/paths/${esc(path)}`;
    if (isObj(item) && item.$ref !== undefined) unsupported(ip, '$ref em path item não suportado');
    (item?.parameters ?? []).forEach((p, i) => addParam(p, `${ip}/parameters/${i}`));
    for (const method of METHODS) {
      const op = item?.[method];
      if (!isObj(op)) continue;
      const opPtr = `${ip}/${method}`;
      if (op.callbacks !== undefined) {
        problems.push(problem('oas_unsupported', `${opPtr}/callbacks`, 'não suportado'));
      }
      (op.parameters ?? []).forEach((p, i) => addParam(p, `${opPtr}/parameters/${i}`));
      if (isObj(op.requestBody) && !op.requestBody.$ref) {
        addMediaMap(op.requestBody.content, `${opPtr}/requestBody`);
      }
      for (const [st, r] of Object.entries(op.responses ?? {})) {
        addResponse(r, `${opPtr}/responses/${esc(st)}`);
      }
    }
  }
  return { roots, media, problems };
}

const COMPONENT_REF = /^#\/components\/schemas\/([^/]+)(\/.*)?$/;

// Cópia com $ref '#/components/schemas/X' apontando para o $id interno 'urn:sq:schemas:X'.
function rewriteRefs(node) {
  if (Array.isArray(node)) return node.map(rewriteRefs);
  if (!isObj(node)) return node;
  const out = {};
  for (const [k, v] of Object.entries(node)) {
    if (k === '$ref' && typeof v === 'string') {
      const m = COMPONENT_REF.exec(v);
      out[k] = m ? `urn:sq:schemas:${m[1]}${m[2] ? `#${m[2]}` : ''}` : v;
    } else {
      out[k] = rewriteRefs(v);
    }
  }
  return out;
}

function findForeignRefs(node, ptr, out) {
  if (Array.isArray(node)) return node.forEach((v, i) => findForeignRefs(v, `${ptr}/${i}`, out));
  if (!isObj(node)) return;
  for (const [k, v] of Object.entries(node)) {
    if (k === '$ref' && typeof v === 'string' && !COMPONENT_REF.test(v)) out.push({ ptr, ref: v });
    else findForeignRefs(v, `${ptr}/${esc(k)}`, out);
  }
}

// Instância estrita, só para os Schema Objects do contrato. Nenhuma regra estrita é desligada.
export function strictAjv(warnings = []) {
  const ajv = new Ajv2020({
    strict: true,
    strictSchema: true,
    strictTypes: true,
    strictTuples: true,
    strictRequired: true,
    allowUnionTypes: false,
    validateFormats: true,
    allErrors: true,
    logger: capturingLogger(warnings),
  });
  addFormats(ajv);
  // Únicas palavras extras aceitas nos esquemas: anotações sem efeito na validação.
  ajv.addKeyword('x-pending');
  ajv.addKeyword('x-proposal');
  return ajv;
}

export function checkSchemas(doc) {
  const { roots, media, problems } = collectSchemas(doc);
  const warnings = [];
  const ajv = strictAjv(warnings);
  const metaOk = new Map();
  for (const r of roots) {
    const foreign = [];
    findForeignRefs(r.schema, r.ptr, foreign);
    for (const f of foreign) {
      problems.push(problem('ref_unresolved', f.ptr, `$ref fora de components/schemas: ${f.ref}`));
    }
    const ok =
      typeof r.schema === 'boolean' || isObj(r.schema) ? ajv.validateSchema(r.schema) : false;
    if (!ok) {
      for (const e of ajv.errors ?? [{ instancePath: '', message: 'não é Schema Object' }]) {
        problems.push(problem('schema_meta', `${r.ptr}${e.instancePath}`, e.message));
      }
    }
    metaOk.set(r.ptr, ok && foreign.length === 0);
  }
  const validators = new Map();
  const components = Object.keys(doc?.components?.schemas ?? {});
  if (!components.every((n) => metaOk.get(`/components/schemas/${esc(n)}`))) {
    return { problems: [...problems, ...warningProblems(warnings, false)], validators };
  }
  for (const n of components) {
    ajv.addSchema(rewriteRefs(doc.components.schemas[n]), `urn:sq:schemas:${n}`);
  }
  for (const r of roots) {
    if (!metaOk.get(r.ptr)) continue;
    try {
      const m = /^\/components\/schemas\/([^/]+)$/.exec(r.ptr);
      const v = m ? ajv.getSchema(`urn:sq:schemas:${m[1]}`) : ajv.compile(rewriteRefs(r.schema));
      validators.set(r.ptr, v);
    } catch (err) {
      const msg = String(err.message);
      const code = /resolve reference/.test(msg) ? 'ref_unresolved' : 'schema_strict';
      problems.push(problem(code, r.ptr, msg));
    }
  }
  problems.push(...checkExamples(doc, roots, media, validators));
  problems.push(...warningProblems(warnings, false));
  return { problems, validators };
}

function checkExamples(doc, roots, media, validators) {
  const problems = [];
  for (const { ptr, mt } of media) {
    const v = validators.get(`${ptr}/schema`);
    const values = [];
    if (mt.example !== undefined) values.push({ p: `${ptr}/example`, value: mt.example });
    for (const [n, ex] of Object.entries(mt.examples ?? {})) {
      const e = deref(doc, ex);
      if (!isObj(e) || !('value' in e)) {
        problems.push(problem('example_invalid', `${ptr}/examples/${esc(n)}`, 'exemplo sem value'));
      } else {
        values.push({ p: `${ptr}/examples/${esc(n)}`, value: e.value });
      }
    }
    if (values.length && !v) {
      problems.push(problem('example_invalid', ptr, 'exemplo sem esquema compilado'));
      continue;
    }
    for (const { p, value } of values) {
      if (!v(value)) problems.push(problem('example_invalid', p, JSON.stringify(v.errors)));
    }
  }
  // "examples" dentro de Schema Object só é aceito na raiz de um esquema, onde há validador.
  for (const r of roots) {
    const nested = [];
    const walk = (node, ptr, depth) => {
      if (Array.isArray(node)) return node.forEach((x, i) => walk(x, `${ptr}/${i}`, depth + 1));
      if (!isObj(node)) return;
      for (const [k, val] of Object.entries(node)) {
        if (k === 'examples' && depth > 0) nested.push(`${ptr}/examples`);
        else if (!k.startsWith('x-') && k !== 'enum' && k !== 'const' && k !== 'examples') {
          walk(val, `${ptr}/${esc(k)}`, depth + 1);
        }
      }
    };
    walk(r.schema, r.ptr, 0);
    for (const p of nested)
      problems.push(problem('example_invalid', p, 'examples interno não é conferido'));
    const v = validators.get(r.ptr);
    if (isObj(r.schema) && r.schema.examples !== undefined) {
      if (!Array.isArray(r.schema.examples) || !v) {
        problems.push(problem('example_invalid', `${r.ptr}/examples`, 'examples sem validador'));
      } else {
        r.schema.examples.forEach((ex, i) => {
          if (!v(ex)) {
            problems.push(
              problem('example_invalid', `${r.ptr}/examples/${i}`, JSON.stringify(v.errors)),
            );
          }
        });
      }
    }
  }
  return problems;
}

// ---------- x-pending e x-proposal ----------

// Itens de lista de um Markdown (linhas de continuação juntadas) e seus rótulos aceitos:
// o item inteiro, o trecho em negrito do início ou o que vem antes do primeiro ": ".
// Itens das seções em excludeSections (títulos "## ...") não são aceitos.
export function markdownItems(text, excludeSections = []) {
  const items = [];
  let cur = null;
  let excluded = false;
  for (const line of text.split('\n')) {
    if (line.startsWith('## ')) {
      if (cur !== null && !excluded) items.push(cur);
      cur = null;
      excluded = excludeSections.includes(line.slice(3).trim());
      continue;
    }
    if (excluded) continue;
    if (line.startsWith('- ')) {
      if (cur !== null) items.push(cur);
      cur = line.slice(2).trim();
    } else if (cur !== null && /^\s{2,}\S/.test(line)) {
      cur += ` ${line.trim()}`;
    } else {
      if (cur !== null) items.push(cur);
      cur = null;
    }
  }
  if (cur !== null) items.push(cur);
  const accepted = new Set();
  for (const item of items) {
    accepted.add(item);
    const bold = /^\*\*(.+?)\*\*/.exec(item);
    if (bold) accepted.add(bold[1]);
    else if (item.includes(': ')) accepted.add(item.slice(0, item.indexOf(': ')));
  }
  return accepted;
}

export function checkMarks(doc, openItemsText, proposalsText) {
  const rules = {
    'x-pending': {
      ref: 'docs/open-items.md',
      accepted: markdownItems(openItemsText, ['Divergências do repositório']),
    },
    'x-proposal': { ref: 'docs/proposals.md', accepted: markdownItems(proposalsText) },
  };
  const problems = [];
  const walk = (node, ptr) => {
    if (Array.isArray(node)) return node.forEach((v, i) => walk(v, `${ptr}/${i}`));
    if (!isObj(node)) return;
    for (const [k, v] of Object.entries(node)) {
      const rule = rules[k];
      if (!rule) {
        walk(v, `${ptr}/${esc(k)}`);
        continue;
      }
      const p = `${ptr}/${k}`;
      if (!Array.isArray(v) || v.length === 0) {
        problems.push(problem('pending_ref', p, 'deve ser lista não vazia de { text, ref }'));
        continue;
      }
      v.forEach((m, i) => {
        const keys = isObj(m) ? Object.keys(m).sort().join(',') : '';
        if (keys !== 'ref,text') {
          problems.push(problem('pending_ref', `${p}/${i}`, 'deve ter só text e ref'));
        } else if (m.ref !== rule.ref) {
          problems.push(problem('pending_ref', `${p}/${i}`, `ref deve ser ${rule.ref}`));
        } else if (!rule.accepted.has(m.text)) {
          problems.push(
            problem('pending_ref', `${p}/${i}`, `texto não está em ${rule.ref}: ${m.text}`),
          );
        }
      });
    }
  };
  walk(doc, '');
  return problems;
}

export function listMarks(doc) {
  const out = [];
  const walk = (node, ptr) => {
    if (Array.isArray(node)) return node.forEach((v, i) => walk(v, `${ptr}/${i}`));
    if (!isObj(node)) return;
    for (const [k, v] of Object.entries(node)) {
      if ((k === 'x-pending' || k === 'x-proposal') && Array.isArray(v)) {
        for (const m of v) out.push({ kind: k, ptr, text: m?.text });
      } else {
        walk(v, `${ptr}/${esc(k)}`);
      }
    }
  };
  walk(doc, '');
  return out;
}

// ---------- rotas, erros e CSRF ----------

// Códigos específicos por operação, além das regras gerais (plano da T-05, partes 4e e 5c).
export const SPECIFIC_ERRORS = {
  acceptInvitation: {
    replace404: 'invitation_invalid',
    add: [
      ['422', 'password_rejected'],
      ['429', 'too_many_requests'],
    ],
  },
  acceptPasswordReset: {
    replace404: 'reset_link_invalid',
    add: [
      ['422', 'password_rejected'],
      ['429', 'too_many_requests'],
    ],
  },
  createSession: {
    add: [
      ['401', 'invalid_credentials'],
      ['429', 'too_many_requests'],
    ],
  },
  getChallenge: { add: [['409', 'challenge_locked']] },
  releaseHint: {
    add: [
      ['409', 'no_hints_left'],
      ['409', 'challenge_locked'],
    ],
  },
  startAttempt: {
    add: [
      ['409', 'attempt_already_open'],
      ['409', 'challenge_locked'],
    ],
  },
  saveDraft: { add: [['409', 'decision_already_saved']] },
  saveDecision: { add: [['409', 'decision_already_saved']] },
  getNewInformation: { add: [['409', 'decision_not_saved']] },
  submitReassessment: {
    add: [
      ['409', 'decision_not_saved'],
      ['409', 'attempt_submitted'],
    ],
  },
  askAssistant: {
    add: [
      ['409', 'attempt_submitted'],
      ['429', 'assistant_attempt_limit'],
      ['429', 'assistant_challenge_limit'],
      ['502', 'assistant_failed'],
      ['503', 'assistant_unavailable'],
    ],
  },
  createAppeal: {
    add: [
      ['409', 'submission_not_completed'],
      ['409', 'appeal_already_exists'],
    ],
  },
  decideFailure: { add: [['409', 'case_not_open']] },
  checkFirstApproval: { add: [['409', 'case_not_open']] },
  decideAppeal: {
    add: [
      ['409', 'case_not_open'],
      ['409', 'approval_not_removable'],
    ],
  },
};

// Operações que o contrato real precisa ter: método e caminho, e o x-used-by esperado.
const P = ['Participante'];
const S = ['Supervisão'];
const ANY = ['Participante', 'Supervisão'];
const NONE = ['Sem sessão'];
export const REQUIRED_OPERATIONS = {
  acceptInvitation: ['post /api/invitations/{token}/accept', NONE],
  acceptPasswordReset: ['post /api/password-resets/{token}', NONE],
  getHealth: ['get /api/health', NONE],
  getSession: ['get /api/session', ANY],
  createSession: ['post /api/session', NONE],
  deleteSession: ['delete /api/session', ANY],
  getDashboard: ['get /api/dashboard', P],
  getChallenge: ['get /api/challenges/{challengeId}', P],
  releaseHint: ['post /api/challenges/{challengeId}/hints', P],
  startAttempt: ['post /api/challenges/{challengeId}/attempts', P],
  getAttempt: ['get /api/attempts/{attemptId}', P],
  saveDraft: ['put /api/attempts/{attemptId}/draft', P],
  saveDecision: ['post /api/attempts/{attemptId}/decision', P],
  getNewInformation: ['get /api/attempts/{attemptId}/new-information', P],
  submitReassessment: ['post /api/attempts/{attemptId}/reassessment', P],
  listAssistantQuestions: ['get /api/attempts/{attemptId}/assistant/questions', P],
  askAssistant: ['post /api/attempts/{attemptId}/assistant/questions', P],
  getSubmission: ['get /api/submissions/{submissionId}', P],
  createAppeal: ['post /api/submissions/{submissionId}/appeal', P],
  getProfile: ['get /api/profile', P],
  getSupervisionQueue: ['get /api/supervision/queue', S],
  getSupervisionFailure: ['get /api/supervision/failures/{failureId}', S],
  decideFailure: ['post /api/supervision/failures/{failureId}/decision', S],
  getSupervisionFirstApproval: ['get /api/supervision/first-approvals/{checkId}', S],
  checkFirstApproval: ['post /api/supervision/first-approvals/{checkId}/check', S],
  getSupervisionAppeal: ['get /api/supervision/appeals/{appealId}', S],
  decideAppeal: ['post /api/supervision/appeals/{appealId}/decision', S],
  createInvitation: ['post /api/supervision/invitations', S],
};

export function checkRequiredOperations(doc) {
  const ops = operations(doc);
  const have = new Map(ops.map((o) => [o.id, `${o.method} ${o.path}`]));
  const problems = [];
  for (const [id, [where, usedBy]] of Object.entries(REQUIRED_OPERATIONS)) {
    if (have.get(id) !== where) {
      problems.push(problem('route_missing', id, `esperada em ${where}`));
      continue;
    }
    const o = ops.find((x) => x.id === id);
    const got = Array.isArray(o.op['x-used-by']) ? [...o.op['x-used-by']].sort() : [];
    if (JSON.stringify(got) !== JSON.stringify([...usedBy].sort())) {
      problems.push(
        problem('route_used_by', o.ptr, `x-used-by deve ser ${usedBy.join(', ')}; está ${got}`),
      );
    }
  }
  for (const id of have.keys()) {
    if (!(id in REQUIRED_OPERATIONS)) {
      problems.push(problem('route_missing', id, 'operação fora da lista do plano'));
    }
  }
  return problems;
}

function errorReasons(doc, response) {
  const r = deref(doc, response);
  const schema = deref(doc, r?.content?.['application/json']?.schema);
  const reason = schema?.properties?.reason;
  if (Array.isArray(reason?.enum)) return reason.enum;
  if (typeof reason?.const === 'string') return [reason.const];
  return null;
}

const isCsrfParam = (p) => p?.$ref === '#/components/parameters/CsrfToken';

export function checkRoutes(doc) {
  const problems = [];
  for (const o of operations(doc)) {
    const bad = (msg) => problems.push(problem('route_contract', o.ptr, msg));
    const usedBy = o.op['x-used-by'];
    const allowed = [NO_SESSION, ...ROLES];
    if (!Array.isArray(usedBy) || usedBy.length === 0 || usedBy.some((u) => !allowed.includes(u))) {
      bad('x-used-by ausente ou com valor fora da lista');
      continue;
    }
    if (typeof o.op.operationId !== 'string') bad('operationId ausente');
    const noSession = usedBy.includes(NO_SESSION);
    if (noSession === o.session || (noSession && usedBy.length > 1)) {
      bad('"Sem sessão" deve vir sozinho e só em operação com security: []');
    }
    const unsafe = UNSAFE.has(o.method);
    const allRoles = ROLES.every((r) => usedBy.includes(r));
    const hasCsrf = o.params.some(isCsrfParam);
    if (o.session && unsafe && !hasCsrf) {
      problems.push(problem('csrf_missing', o.ptr, 'falta o parâmetro X-CSRF-Token'));
    }
    if (hasCsrf && !(o.session && unsafe))
      bad('X-CSRF-Token em operação que não altera dados com sessão');

    const expected = new Map();
    const add = (st, reason) => expected.set(st, new Set([...(expected.get(st) ?? []), reason]));
    const spec = SPECIFIC_ERRORS[o.op.operationId] ?? {};
    if (o.session) add('401', 'not_authenticated');
    if (o.session && !allRoles) add('403', 'forbidden');
    if (o.session && unsafe) add('403', 'csrf_invalid');
    if (!o.session && unsafe) {
      add('403', 'origin_rejected');
      add('415', 'unsupported_media_type');
    }
    if (o.op.requestBody !== undefined) {
      add('400', 'invalid_body');
      add('415', 'unsupported_media_type');
      add('422', 'validation_failed');
    }
    if (/\{[^}]+\}/.test(o.path)) add('404', spec.replace404 ?? 'not_found');
    for (const [st, reason] of spec.add ?? []) add(st, reason);

    const responses = o.op.responses ?? {};
    if (!Object.keys(responses).some((s) => /^2\d\d$/.test(s))) bad('sem resposta de sucesso');
    const def = responses.default === undefined ? null : errorReasons(doc, responses.default);
    if (!def || def.length !== 1 || def[0] !== 'internal') bad('default deve ser o erro internal');
    const actual = new Map();
    for (const [st, resp] of Object.entries(responses)) {
      if (st === 'default' || /^2\d\d$/.test(st)) continue;
      const reasons = errorReasons(doc, resp);
      if (!reasons) bad(`${st}: erro sem reason em enum ou const`);
      else actual.set(st, new Set(reasons));
    }
    for (const [st, want] of expected) {
      const got = actual.get(st) ?? new Set();
      for (const r of want) if (!got.has(r)) bad(`falta ${st} ${r}`);
    }
    for (const [st, got] of actual) {
      const want = expected.get(st) ?? new Set();
      for (const r of got) if (!want.has(r)) bad(`sobra ${st} ${r}: a operação não pode retornar`);
    }
  }
  return problems;
}

export function listOperations(doc) {
  return operations(doc).map((o) => {
    const codes = Object.entries(o.op.responses ?? {})
      .filter(([st]) => !/^2\d\d$/.test(st))
      .map(([st, r]) =>
        st === 'default' ? st : `${st} ${(errorReasons(doc, r) ?? []).join('|')}`,
      );
    const used = (o.op['x-used-by'] ?? []).join(', ');
    return `${o.method.toUpperCase()} ${o.path} [${used}] ${codes.join(', ')}`;
  });
}

// ---------- respostas ao participante ----------

// Trechos recusados em nomes de campo (comparados em minúsculas, sem _ e -).
export const FORBIDDEN_FIELD_PARTS = [
  'answer',
  'gabarito',
  'correct',
  'expected',
  'rubric',
  'criteri',
  'weight',
  'score',
  'reference',
  'requiredtest',
  'mandatorytest',
  'private',
  'hidden',
  'justification',
  'proposed',
  'cost',
  'token',
  'spend',
  'manipulat',
  'flag',
  'cause',
];

// Exceções exatas: operação, status e caminho do campo, com o motivo.
export const FORBIDDEN_FIELD_EXCEPTIONS = new Map([
  ['createSession 201 $.csrfToken', 'token CSRF da própria sessão, não é material de avaliação'],
  ['getSession 200 $.csrfToken', 'token CSRF da própria sessão, não é material de avaliação'],
  ['askAssistant 201 $.answer', 'texto do assistente que a pessoa recebe'],
  [
    'listAssistantQuestions 200 $.questions[].answer',
    'texto do assistente que a pessoa já recebeu',
  ],
  ['getAttempt 200 $.draft.decision.justification', 'texto da própria pessoa'],
  ['saveDraft 200 $.draft.decision.justification', 'texto da própria pessoa'],
  ['saveDecision 201 $.decision.justification', 'texto da própria pessoa'],
  ['getAttempt 200 $.decision.decision.justification', 'primeira decisão da própria pessoa'],
  ['getAttempt 200 $.reassessment.justification', 'etapa 5 da própria pessoa'],
  ['saveDraft 200 $.decision.decision.justification', 'primeira decisão da própria pessoa'],
  ['saveDraft 200 $.reassessment.justification', 'etapa 5 da própria pessoa'],
]);

// Único lugar em que o texto da etapa 5 pode aparecer.
const STEP5_FIELD = 'newInformation';
const STEP5_ALLOWED = 'getNewInformation 200 $.newInformation';

// Formas permitidas no percurso; o que não estiver aqui falha.
const ANNOTATIONS = ['description', 'examples', 'x-pending', 'x-proposal'];
const ALLOWED_KEYS = {
  object: ['type', 'properties', 'additionalProperties', 'required', ...ANNOTATIONS],
  array: ['type', 'items', 'minItems', 'maxItems', 'uniqueItems', ...ANNOTATIONS],
  string: ['type', 'enum', 'const', 'format', 'pattern', 'minLength', 'maxLength', ...ANNOTATIONS],
  integer: ['type', 'enum', 'const', 'minimum', 'maximum', ...ANNOTATIONS],
  number: ['type', 'enum', 'const', 'minimum', 'maximum', ...ANNOTATIONS],
  boolean: ['type', 'const', ...ANNOTATIONS],
};
const COMBINATORS = ['oneOf', 'anyOf', 'allOf'];

const isParticipantOp = (o) => {
  const u = o.op['x-used-by'] ?? [];
  return u.includes('Participante') || u.includes(NO_SESSION);
};

function stateValues(doc, node) {
  const s = deref(doc, node);
  if (!isObj(s)) return [];
  if (Array.isArray(s.enum)) return s.enum;
  if (s.const !== undefined) return [s.const];
  return [];
}

export function checkParticipant(doc) {
  const problems = [];
  const seen = new Set();
  const push = (code, where, msg) => {
    const key = `${code}|${where}|${msg}`;
    if (!seen.has(key)) {
      seen.add(key);
      problems.push(problem(code, where, msg));
    }
  };
  const walk = (node, ctx, path, stack) => {
    const where = `${ctx} ${path}`;
    if (!isObj(node)) return push('participant_unsupported', where, 'esquema booleano ou inválido');
    const keys = Object.keys(node);
    if (typeof node.$ref === 'string') {
      const extra = keys.filter((k) => k !== '$ref' && k !== 'description');
      if (extra.length) push('participant_unsupported', where, `$ref com ${extra.join(', ')}`);
      if (stack.includes(node.$ref))
        return push('participant_unsupported', where, `ciclo em ${node.$ref}`);
      const target = resolvePointer(doc, node.$ref);
      if (target === undefined)
        return push('participant_unsupported', where, `não resolve ${node.$ref}`);
      return walk(target, ctx, path, [...stack, node.$ref]);
    }
    const comb = COMBINATORS.filter((c) => c in node);
    if (comb.length) {
      const extra = keys.filter((k) => !comb.includes(k) && !ANNOTATIONS.includes(k));
      if (comb.length > 1 || extra.length) {
        return push(
          'participant_unsupported',
          where,
          `combinação com ${[...comb, ...extra].join(', ')}`,
        );
      }
      const branches = node[comb[0]];
      if (!Array.isArray(branches) || branches.length === 0) {
        return push('participant_unsupported', where, `${comb[0]} vazio`);
      }
      return branches.forEach((b) => walk(b, ctx, path, stack));
    }
    const type = node.type;
    if (typeof type !== 'string' || !(type in ALLOWED_KEYS)) {
      return push(
        'participant_unsupported',
        where,
        `tipo ausente ou não suportado: ${JSON.stringify(type)}`,
      );
    }
    const extra = keys.filter((k) => !ALLOWED_KEYS[type].includes(k));
    if (extra.length)
      push('participant_unsupported', where, `palavras fora da lista: ${extra.join(', ')}`);
    if (type === 'array') {
      if (!isObj(node.items))
        return push('participant_unsupported', where, 'array sem items de esquema');
      return walk(node.items, ctx, `${path}[]`, stack);
    }
    if (type !== 'object') return;
    if (node.additionalProperties !== false) {
      push('participant_open_schema', where, 'objeto sem additionalProperties: false');
    }
    if (!isObj(node.properties))
      return push('participant_unsupported', where, 'objeto sem properties');
    const props = node.properties;
    const pending = stateValues(doc, props.state).some((s) => PENDING_STATES.includes(s));
    if (pending && ('result' in props || 'feedback' in props)) {
      push('pending_exposes_result', where, 'estado pendente com result ou feedback');
    }
    for (const [name, child] of Object.entries(props)) {
      const fieldPath = `${path}.${name}`;
      const key = `${ctx} ${fieldPath}`;
      const norm = name.toLowerCase().replace(/[_-]/g, '');
      if (
        FORBIDDEN_FIELD_PARTS.some((f) => norm.includes(f)) &&
        !FORBIDDEN_FIELD_EXCEPTIONS.has(key)
      ) {
        push('participant_forbidden_field', key, `campo recusado: ${name}`);
      }
      if (name === STEP5_FIELD && key !== STEP5_ALLOWED) {
        push('step5_leak', key, 'informação da etapa 5 fora da rota própria');
      }
      walk(child, ctx, fieldPath, stack);
    }
  };
  for (const o of operations(doc).filter(isParticipantOp)) {
    for (const [st, resp] of Object.entries(o.op.responses ?? {})) {
      const r = deref(doc, resp);
      const ctx = `${o.id} ${st}`;
      if (!isObj(r)) {
        push('participant_unsupported', ctx, 'resposta não resolve');
        continue;
      }
      if (r.content === undefined && st !== '204') {
        push('participant_unsupported', ctx, 'resposta sem content');
      }
      for (const [type, mt] of Object.entries(r.content ?? {})) {
        if (!isObj(mt) || mt.schema === undefined) {
          push('participant_unsupported', `${ctx} ${type}`, 'content sem schema');
          continue;
        }
        walk(mt.schema, ctx, '$', []);
      }
      for (const [name, h0] of Object.entries(r.headers ?? {})) {
        const h = deref(doc, h0);
        if (!isObj(h?.schema))
          push('participant_unsupported', `${ctx} header ${name}`, 'cabeçalho sem schema');
        else walk(h.schema, ctx, `$header.${name}`, []);
      }
    }
  }
  const gate = operations(doc).find((o) => o.op.operationId === 'getNewInformation');
  if (gate) {
    const reasons = errorReasons(doc, gate.op.responses?.['409']) ?? [];
    if (gate.method !== 'get' || !reasons.includes('decision_not_saved')) {
      push('step5_gate', gate.ptr, 'getNewInformation precisa ser GET com 409 decision_not_saved');
    }
  }
  return problems;
}

// ---------- campos das respostas (supervisão e campos exigidos) ----------

// Percorre um esquema de resposta e devolve os campos: "$.a.b" (obrigatório) ou "$.a.b?"
// (opcional). Os ramos de oneOf/anyOf/allOf somam campos. Exige esquemas fechados e só as
// palavras da lista; o que não estiver nela vira problema com o código indicado.
export function collectFields(doc, schema, ctx, unsupportedCode) {
  const fields = new Set();
  const names = [];
  const problems = [];
  const push = (where, msg) => problems.push(problem(unsupportedCode, `${ctx} ${where}`, msg));
  const walk = (node, path, stack) => {
    if (!isObj(node)) return push(path, 'esquema booleano ou inválido');
    const keys = Object.keys(node);
    if (typeof node.$ref === 'string') {
      const extra = keys.filter((k) => k !== '$ref' && k !== 'description');
      if (extra.length) push(path, `$ref com ${extra.join(', ')}`);
      if (stack.includes(node.$ref)) return push(path, `ciclo em ${node.$ref}`);
      const target = resolvePointer(doc, node.$ref);
      if (target === undefined) return push(path, `não resolve ${node.$ref}`);
      return walk(target, path, [...stack, node.$ref]);
    }
    const comb = COMBINATORS.filter((c) => c in node);
    if (comb.length) {
      const extra = keys.filter((k) => !comb.includes(k) && !ANNOTATIONS.includes(k));
      if (comb.length > 1 || extra.length) {
        return push(path, `combinação com ${[...comb, ...extra].join(', ')}`);
      }
      const branches = node[comb[0]];
      if (!Array.isArray(branches) || branches.length === 0) return push(path, `${comb[0]} vazio`);
      return branches.forEach((b) => walk(b, path, stack));
    }
    const type = node.type;
    if (typeof type !== 'string' || !(type in ALLOWED_KEYS)) {
      return push(path, `tipo ausente ou não suportado: ${JSON.stringify(type)}`);
    }
    // contains só restringe os valores da lista; não acrescenta campos.
    const allowed = type === 'array' ? [...ALLOWED_KEYS.array, 'contains'] : ALLOWED_KEYS[type];
    const extra = keys.filter((k) => !allowed.includes(k));
    if (extra.length) push(path, `palavras fora da lista: ${extra.join(', ')}`);
    if (type === 'array') {
      if (!isObj(node.items)) return push(path, 'array sem items de esquema');
      return walk(node.items, `${path}[]`, stack);
    }
    if (type !== 'object') return;
    if (node.additionalProperties !== false) push(path, 'objeto sem additionalProperties: false');
    if (!isObj(node.properties)) return push(path, 'objeto sem properties');
    const required = Array.isArray(node.required) ? node.required : [];
    for (const [name, child] of Object.entries(node.properties)) {
      const fieldPath = `${path}.${name}`;
      fields.add(required.includes(name) ? fieldPath : `${fieldPath}?`);
      names.push({ name, path: fieldPath });
      walk(child, fieldPath, stack);
    }
  };
  walk(schema, '$', []);
  return { fields, names, problems };
}

// Esquema JSON da resposta de uma operação num status (ou undefined).
function responseSchema(doc, op, status) {
  const r = deref(doc, op.responses?.[status]);
  return r?.content?.['application/json']?.schema;
}

const isSupervisionOp = (o) => {
  const u = o.op['x-used-by'] ?? [];
  return u.includes('Supervisão') && !u.includes('Participante') && !u.includes(NO_SESSION);
};

// Trechos recusados nos nomes de campo das respostas da supervisão (minúsculas, sem _ e -):
// relato de uso de IA, assistente, gabarito e critérios privados, e identificação da pessoa.
export const SUPERVISION_FORBIDDEN_PARTS = [
  'aiusage',
  'usage',
  'assistant',
  'question',
  'answer',
  'gabarito',
  'rubric',
  'expected',
  'correct',
  'reference',
  'requiredtest',
  'mandatorytest',
  'private',
  'hidden',
  'hint',
  'criteriontext',
  'criteriondescription',
  'email',
  'name',
];

// Exceções exatas: operação, status e caminho do campo, com o motivo.
export const SUPERVISION_FORBIDDEN_EXCEPTIONS = new Map([
  ['getSupervisionFirstApproval 200 $.check.corrections', 'tipos de correção da conferência'],
  ['getSupervisionFirstApproval 200 $.check.correctedFeedback', 'retorno corrigido na conferência'],
]);

// Lista exata dos campos de cada resposta de sucesso da supervisão. Qualquer campo fora dela
// falha (supervision_fields), e qualquer campo dela que sumir falha (field_missing).
const MATERIAL = [
  '$.material',
  '$.material.challengeId',
  '$.material.challengeVersion',
  '$.material.title',
  '$.material.request',
  '$.material.scenario',
  '$.material.aiSolution',
  '$.material.evidence',
  '$.material.evidence[].id',
  '$.material.evidence[].title',
  '$.material.evidence[].content',
  '$.material.items',
  '$.material.items[].id',
  '$.material.items[].text',
  '$.material.newInformation',
];
const RESPONSE = [
  '$.response',
  '$.response.decision',
  '$.response.decision.investigate',
  '$.response.decision.investigate.notes',
  '$.response.decision.concerns',
  '$.response.decision.concerns[].itemIds',
  '$.response.decision.concerns[].risk',
  '$.response.decision.concerns[].consequence',
  '$.response.decision.decision',
  '$.response.decision.decision.choice',
  '$.response.decision.decision.justification',
  '$.response.decision.verification',
  '$.response.decision.verification.itemIds',
  '$.response.decision.verification.notes',
  '$.response.decision.savedAt',
  '$.response.reassessment',
  '$.response.reassessment.outcome',
  '$.response.reassessment.choice',
  '$.response.reassessment.justification',
];
const CRITERIA = [
  '$.criteria',
  '$.criteria[].criterionId',
  '$.criteria[].assessment',
  '$.criteria[].excerpt',
];
const HUMAN_DECISION = [
  '$.decision',
  '$.decision.result',
  '$.decision.feedback',
  '$.decision.justification',
  '$.decision.decidedAt',
];
const RECORDED = ['$.id', '$.decidedAt'];
export const SUPERVISION_FIELDS = {
  'getSupervisionQueue 200': [
    '$.cases',
    '$.cases[].kind',
    '$.cases[].id',
    '$.cases[].submissionId',
    '$.cases[].cause',
    '$.cases[].appealedResult',
    '$.cases[].createdAt',
  ],
  'getSupervisionFailure 200': [
    '$.id',
    '$.state',
    '$.cause',
    '$.submissionId',
    '$.createdAt',
    ...MATERIAL,
    ...RESPONSE,
    ...HUMAN_DECISION,
  ],
  'decideFailure 201': RECORDED,
  'getSupervisionFirstApproval 200': [
    '$.id',
    '$.state',
    '$.submissionId',
    '$.createdAt',
    ...MATERIAL,
    ...RESPONSE,
    ...CRITERIA,
    '$.result',
    '$.feedback',
    '$.check',
    '$.check.outcome',
    '$.check.corrections',
    '$.check.correctedFeedback',
    '$.check.justification',
    '$.check.justification?',
    '$.check.checkedAt',
  ],
  'checkFirstApproval 201': RECORDED,
  'getSupervisionAppeal 200': [
    '$.id',
    '$.state',
    '$.submissionId',
    '$.reason',
    '$.createdAt',
    '$.appealedResult',
    '$.appealedFeedback',
    ...MATERIAL,
    ...RESPONSE,
    ...CRITERIA,
    '$.manipulationFlagged',
    ...HUMAN_DECISION,
  ],
  'decideAppeal 201': RECORDED,
  'createInvitation 201': ['$.link', '$.expiresAt'],
};

// Lista exata dos campos das respostas de erro (status que não é 2xx, inclusive default) das
// operações da supervisão: o formato de erro atual. O 422 validation_failed também traz field.
export const SUPERVISION_ERROR_FIELDS = ['$.reason', '$.message'];
export const SUPERVISION_ERROR_FIELDS_422 = ['$.reason', '$.message', '$.field'];

// Campos obrigatórios em toda variação (cada ramo de oneOf) da resposta indicada.
export const SUPERVISION_REQUIRED_EVERY_VARIANT = {
  'getSupervisionFailure 200': [
    'id',
    'state',
    'cause',
    'submissionId',
    'createdAt',
    'material',
    'response',
  ],
  'getSupervisionFirstApproval 200': [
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
  'getSupervisionAppeal 200': [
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
};

// Variações de um esquema de resposta: os ramos de oneOf (já resolvidos) ou o próprio esquema.
function variants(doc, schema) {
  const s = deref(doc, schema);
  if (isObj(s) && Array.isArray(s.oneOf)) return s.oneOf.map((b) => deref(doc, b));
  return [s];
}

export function checkSupervision(doc, { exact = false } = {}) {
  const problems = [];
  const seen = new Set();
  for (const o of operations(doc).filter(isSupervisionOp)) {
    for (const [st, resp] of Object.entries(o.op.responses ?? {})) {
      const ctx = `${o.id} ${st}`;
      const r = deref(doc, resp);
      for (const type of Object.keys(isObj(r?.content) ? r.content : {})) {
        if (type !== 'application/json') {
          problems.push(
            problem('supervision_unsupported', `${ctx} ${type}`, 'só application/json é aceito'),
          );
        }
      }
      const schema = r?.content?.['application/json']?.schema;
      if (schema === undefined) {
        if (st !== '204') problems.push(problem('supervision_unsupported', ctx, 'sem schema'));
        continue;
      }
      const { fields, names, problems: ps } = collectFields(
        doc,
        schema,
        ctx,
        'supervision_unsupported',
      );
      problems.push(...ps);
      for (const { name, path } of names) {
        const key = `${ctx} ${path}`;
        const norm = name.toLowerCase().replace(/[_-]/g, '');
        if (
          SUPERVISION_FORBIDDEN_PARTS.some((f) => norm.includes(f)) &&
          !SUPERVISION_FORBIDDEN_EXCEPTIONS.has(key) &&
          !seen.has(key)
        ) {
          seen.add(key);
          problems.push(problem('supervision_forbidden_field', key, `campo recusado: ${name}`));
        }
      }
      if (!exact) continue;
      const want = /^2\d\d$/.test(st)
        ? SUPERVISION_FIELDS[ctx]
        : st === '422'
          ? SUPERVISION_ERROR_FIELDS_422
          : SUPERVISION_ERROR_FIELDS;
      if (!want) {
        problems.push(problem('supervision_fields', ctx, 'resposta sem lista exata de campos'));
        continue;
      }
      const wantSet = new Set(want);
      for (const f of fields) {
        if (!wantSet.has(f)) problems.push(problem('supervision_fields', `${ctx} ${f}`, 'campo fora da lista'));
      }
      for (const f of wantSet) {
        if (!fields.has(f)) problems.push(problem('field_missing', `${ctx} ${f}`, 'campo da lista ausente'));
      }
    }
  }
  if (exact) {
    const ops = new Map(operations(doc).map((o) => [o.id, o]));
    for (const [ctx, names] of Object.entries(SUPERVISION_REQUIRED_EVERY_VARIANT)) {
      const [id, st] = ctx.split(' ');
      const schema = ops.get(id) && responseSchema(doc, ops.get(id).op, st);
      if (schema === undefined) {
        problems.push(problem('field_missing', ctx, 'resposta ausente'));
        continue;
      }
      variants(doc, schema).forEach((v, i) => {
        const required = Array.isArray(v?.required) ? v.required : [];
        for (const n of names) {
          if (!required.includes(n) || !isObj(v?.properties?.[n])) {
            problems.push(
              problem('field_not_required', `${ctx} variação ${i} ${n}`, 'deve ser obrigatório'),
            );
          }
        }
      });
    }
    for (const ctx of Object.keys(SUPERVISION_FIELDS)) {
      const [id, st] = ctx.split(' ');
      const o = ops.get(id);
      if (!o || !isSupervisionOp(o) || o.op.responses?.[st] === undefined) {
        problems.push(problem('field_missing', ctx, 'resposta da lista ausente'));
      }
    }
  }
  return problems;
}

// Campos que as decisões da T-07 exigem nas respostas ao participante (e quem não tem sessão).
// "$.a" obrigatório, "$.a?" opcional.
export const REQUIRED_FIELDS = {
  'getChallenge 200': ['$.challengeVersion'],
  'getDashboard 200': ['$.tracks[].currentChallenge.available'],
  'startAttempt 201': ['$.challengeVersion'],
  'getAttempt 200': ['$.challengeVersion', '$.decision?', '$.reassessment?'],
  'getSubmission 200': [
    '$.appeal?',
    '$.appeal.id',
    '$.appeal.state',
    '$.appeal.createdAt',
    '$.appeal.decidedAt',
    '$.appeal.appealedResult',
  ],
  'createAppeal 201': ['$.state'],
};

export function checkRequiredFields(doc) {
  const problems = [];
  const ops = new Map(operations(doc).map((o) => [o.id, o]));
  for (const [ctx, want] of Object.entries(REQUIRED_FIELDS)) {
    const [id, st] = ctx.split(' ');
    const schema = ops.get(id) && responseSchema(doc, ops.get(id).op, st);
    if (schema === undefined) {
      problems.push(problem('field_missing', ctx, 'resposta ausente'));
      continue;
    }
    const { fields } = collectFields(doc, schema, ctx, 'participant_unsupported');
    for (const f of want) {
      if (!fields.has(f)) problems.push(problem('field_missing', `${ctx} ${f}`, 'campo ausente'));
    }
  }
  return problems;
}

// Propriedades exatas de cada ramo (oneOf) da entrega e da contestação vistas pelo
// participante. Qualquer propriedade a mais ou a menos falha (D3: a causa da falha nunca vai
// ao participante).
export const PARTICIPANT_BRANCH_PROPERTIES = {
  ParticipantSubmission: [
    ['id', 'state', 'updatedAt'],
    ['id', 'state', 'updatedAt', 'result', 'feedback', 'appeal'],
  ],
  ParticipantAppeal: [
    ['id', 'state', 'createdAt'],
    ['id', 'state', 'createdAt', 'decidedAt', 'appealedResult'],
  ],
};

export function checkParticipantBranches(doc) {
  const problems = [];
  for (const [name, branches] of Object.entries(PARTICIPANT_BRANCH_PROPERTIES)) {
    const ptr = `/components/schemas/${name}`;
    const oneOf = doc?.components?.schemas?.[name]?.oneOf;
    if (!Array.isArray(oneOf) || oneOf.length !== branches.length) {
      problems.push(problem('participant_branch', ptr, `esperados ${branches.length} ramos de oneOf`));
      continue;
    }
    branches.forEach((want, i) => {
      const got = Object.keys(deref(doc, oneOf[i])?.properties ?? {});
      for (const k of got) {
        if (!want.includes(k)) {
          problems.push(problem('participant_branch', `${ptr}/oneOf/${i}/properties/${k}`, 'propriedade a mais'));
        }
      }
      for (const k of want) {
        if (!got.includes(k)) {
          problems.push(problem('participant_branch', `${ptr}/oneOf/${i}/properties/${k}`, 'propriedade ausente'));
        }
      }
    });
  }
  return problems;
}

// ---------- tamanhos máximos ----------

// Valores decididos (docs/security.md, "Tamanhos máximos"). NOT_BLANK: não vazio nem só espaços.
const NOT_BLANK = '\\S';
export const LIMITS = {
  AnswerText: { type: 'string', maxLength: 2000, pattern: NOT_BLANK },
  DraftText: { type: 'string', maxLength: 2000 },
  AiUsageText: { type: 'string', maxLength: 2000 },
  AssistantQuestionText: { type: 'string', maxLength: 500, pattern: NOT_BLANK },
  AssistantAnswerText: { type: 'string', maxLength: 1500 },
  AppealReasonText: { type: 'string', maxLength: 1000, pattern: NOT_BLANK },
  SupervisionText: { type: 'string', maxLength: 2000, pattern: NOT_BLANK },
  NameText: { type: 'string', maxLength: 120, pattern: NOT_BLANK },
  NewPassword: { type: 'string', minLength: 15, maxLength: 128 },
  LoginPassword: { type: 'string', maxLength: 128 },
  Concerns: { type: 'array', maxItems: 5 },
  DraftConcerns: { type: 'array', maxItems: 5 },
};

// Onde cada limite precisa ser usado (ponteiro do $ref -> esquema esperado).
const S_ = '/components/schemas';
const RB = '/components/requestBodies';
const J = 'content/application~1json/schema';
export const LIMIT_USES = [
  [`${S_}/Investigate/properties/notes`, 'AnswerText'],
  [`${S_}/Concern/properties/risk`, 'AnswerText'],
  [`${S_}/Concern/properties/consequence`, 'AnswerText'],
  [`${S_}/DecisionStep/properties/justification`, 'AnswerText'],
  [`${S_}/Verification/properties/notes`, 'AnswerText'],
  [`${S_}/Reassessment/oneOf/0/properties/justification`, 'AnswerText'],
  [`${S_}/Reassessment/oneOf/1/properties/justification`, 'AnswerText'],
  [`${S_}/Reassessment/oneOf/0/properties/aiUsage`, 'AiUsageText'],
  [`${S_}/Reassessment/oneOf/1/properties/aiUsage`, 'AiUsageText'],
  [`${S_}/DraftInvestigate/properties/notes`, 'DraftText'],
  [`${S_}/DraftConcern/properties/risk`, 'DraftText'],
  [`${S_}/DraftConcern/properties/consequence`, 'DraftText'],
  [`${S_}/DraftDecisionStep/properties/justification`, 'DraftText'],
  [`${S_}/DraftVerification/properties/notes`, 'DraftText'],
  [`${S_}/DecisionSteps/properties/concerns`, 'Concerns'],
  [`${S_}/SavedDecision/properties/concerns`, 'Concerns'],
  [`${S_}/DraftSteps/properties/concerns`, 'DraftConcerns'],
  [`${RB}/AssistantQuestion/${J}/properties/question`, 'AssistantQuestionText'],
  [`${S_}/AssistantExchange/properties/answer`, 'AssistantAnswerText'],
  [`${S_}/AssistantHistory/properties/questions/items/properties/answer`, 'AssistantAnswerText'],
  [`${RB}/Appeal/${J}/properties/reason`, 'AppealReasonText'],
  [`${S_}/SupervisionDecision/properties/justification`, 'SupervisionText'],
  [`${S_}/SupervisionDecision/properties/feedback`, 'SupervisionText'],
  [`${S_}/FirstApprovalCheck/oneOf/0/properties/justification`, 'SupervisionText'],
  [`${S_}/FirstApprovalCheck/oneOf/1/properties/justification`, 'SupervisionText'],
  [`${S_}/FirstApprovalCheck/oneOf/1/properties/correctedFeedback`, 'SupervisionText'],
  [`${S_}/FirstApprovalCheck/oneOf/2/properties/justification`, 'SupervisionText'],
  [`${RB}/Invitation/${J}/properties/displayName`, 'NameText'],
  [`${S_}/Account/properties/displayName`, 'NameText'],
  [`${S_}/Challenge/properties/title`, 'NameText'],
  [`${S_}/ChallengeVersionMaterial/properties/title`, 'NameText'],
  [`${RB}/SetPassword/${J}/properties/password`, 'NewPassword'],
  [`${RB}/CreateSession/${J}/properties/password`, 'LoginPassword'],
];

const LIMIT_KEYS = ['type', 'minLength', 'maxLength', 'pattern', 'minItems', 'maxItems'];

export function checkLimits(doc) {
  const problems = [];
  for (const [name, want] of Object.entries(LIMITS)) {
    const ptr = `${S_}/${name}`;
    const s = resolvePointer(doc, `#${ptr}`);
    if (!isObj(s)) {
      problems.push(problem('limit_mismatch', ptr, 'esquema ausente'));
      continue;
    }
    for (const k of LIMIT_KEYS) {
      if (s[k] !== want[k]) {
        problems.push(problem('limit_mismatch', ptr, `${k} deve ser ${want[k]}; está ${s[k]}`));
      }
    }
  }
  for (const [ptr, name] of LIMIT_USES) {
    const node = resolvePointer(doc, `#${ptr}`);
    if (node?.$ref !== `#${S_}/${name}`) {
      problems.push(problem('limit_mismatch', ptr, `deve apontar para ${name}`));
    }
  }
  return problems;
}

// ---------- resultado final ----------

export function checkFinalResult(doc) {
  const problems = [];
  const fr = doc?.components?.schemas?.FinalResult;
  const values = Array.isArray(fr?.enum) ? [...fr.enum].sort() : null;
  if (
    fr?.type !== 'string' ||
    JSON.stringify(values) !== JSON.stringify([...FINAL_RESULTS].sort())
  ) {
    problems.push(
      problem(
        'final_result_enum',
        '/components/schemas/FinalResult',
        'enum deve ser approved e changes_requested',
      ),
    );
  }
  const walk = (node, ptr) => {
    if (Array.isArray(node)) return node.forEach((v, i) => walk(v, `${ptr}/${i}`));
    if (!isObj(node)) return;
    if (
      (Array.isArray(node.enum) && node.enum.includes('human_review')) ||
      node.const === 'human_review'
    ) {
      problems.push(problem('final_result_enum', ptr, 'human_review não é resultado'));
    }
    if (isObj(node.properties)) {
      for (const name of ['result', 'proposedResult']) {
        const p = node.properties[name];
        if (p === undefined) continue;
        const extra = isObj(p)
          ? Object.keys(p).filter((k) => !['$ref', 'description'].includes(k))
          : ['?'];
        if (!isObj(p) || p.$ref !== '#/components/schemas/FinalResult' || extra.length) {
          problems.push(
            problem(
              'final_result_enum',
              `${ptr}/properties/${name}`,
              `${name} deve apontar só para FinalResult`,
            ),
          );
        }
      }
    }
    for (const [k, v] of Object.entries(node)) walk(v, `${ptr}/${esc(k)}`);
  };
  walk(doc, '');
  return problems;
}

// ---------- segurança ----------

// security global exatamente [{ session: [] }]; na operação, só ausente ou [].
export function checkSecurity(doc) {
  const problems = [];
  if (JSON.stringify(doc?.security) !== JSON.stringify([{ session: [] }])) {
    problems.push(
      problem('security_invalid', '/security', 'deve ser exatamente [{ session: [] }]'),
    );
  }
  if (!isObj(doc?.components?.securitySchemes?.session)) {
    problems.push(
      problem('security_invalid', '/components/securitySchemes/session', 'esquema ausente'),
    );
  }
  for (const o of operations(doc)) {
    const s = o.op.security;
    if (s !== undefined && !(Array.isArray(s) && s.length === 0)) {
      problems.push(problem('security_invalid', `${o.ptr}/security`, 'só ausente ou []'));
    }
  }
  return problems;
}

// ---------- conjunto ----------

export function checkProject(doc, { openItemsText, proposalsText, requireOperations = false }) {
  return [
    ...checkMarks(doc, openItemsText, proposalsText),
    ...checkSecurity(doc),
    ...checkRoutes(doc),
    ...checkParticipant(doc),
    ...checkFinalResult(doc),
    ...checkSupervision(doc, { exact: requireOperations }),
    ...(requireOperations
      ? [
          ...checkRequiredOperations(doc),
          ...checkRequiredFields(doc),
          ...checkParticipantBranches(doc),
          ...checkLimits(doc),
        ]
      : []),
  ];
}

// Todas as conferências sobre um documento já lido.
export function checkDocument(
  doc,
  { official, openItemsText, proposalsText, requireOperations = false },
) {
  const schemas = checkSchemas(doc);
  const problems = [
    ...checkOasStructure(doc, official),
    ...checkRefs(doc),
    ...schemas.problems,
    ...checkProject(doc, { openItemsText, proposalsText, requireOperations }),
  ];
  return { problems, validators: schemas.validators };
}

export const readDocs = () => ({
  openItemsText: readFileSync(OPEN_ITEMS_PATH, 'utf8'),
  proposalsText: readFileSync(PROPOSALS_PATH, 'utf8'),
});

// Todas as conferências do contrato real (ou da cópia indicada pelos testes).
export function checkContractFile(path = CONTRACT_PATH) {
  const official = loadOfficial();
  if (!official.validate) return { problems: official.problems, doc: null, validators: new Map() };
  const { doc, problems: load } = loadContract(path);
  if (!doc) return { problems: [...official.problems, ...load], doc: null, validators: new Map() };
  const result = checkDocument(doc, {
    official: official.validate,
    ...readDocs(),
    requireOperations: true,
  });
  return { ...result, problems: [...official.problems, ...result.problems], doc };
}

export const formatProblems = (ps) => ps.map((p) => `${p.code} ${p.path}: ${p.message}`).join('\n');
