import { DEMO_EXAMPLE_KEYS, DemoChallenge, DemoExampleKey, DemoExampleResponse } from './demo-content';
import { DemoResponse } from './demo-response';

/**
 * Avaliação simulada: só reconhece uma resposta idêntica a um dos exemplos do conteúdo.
 * Não julga o texto. Qualquer diferença (um espaço, uma letra, outra marcação) deixa de ser o exemplo.
 * A ordem das marcações não importa.
 */
export function matchExample(
  response: DemoResponse,
  challenge: DemoChallenge,
): DemoExampleKey | undefined {
  return DEMO_EXAMPLE_KEYS.find((key) =>
    sameAsExample(response, challenge.examples[key].response),
  );
}

function sameAsExample(r: DemoResponse, e: DemoExampleResponse): boolean {
  return (
    r.invest === e.invest &&
    r.concerns.length === 1 &&
    sameSet(r.concerns[0].ids, e.concern.ids) &&
    r.concerns[0].risk === e.concern.risk &&
    r.concerns[0].cons === e.concern.cons &&
    r.choice === e.choice &&
    r.just === e.just &&
    sameSet(r.vids, e.vids) &&
    r.vnotes === e.vnotes &&
    r.outcome === e.outcome &&
    // Os exemplos não têm nova decisão.
    r.newChoice === '' &&
    r.rejust === e.rejust &&
    r.ai === e.ai
  );
}

function sameSet(a: readonly number[], b: readonly number[]): boolean {
  const left = new Set(a);
  const right = new Set(b);
  return left.size === right.size && [...left].every((v) => right.has(v));
}
