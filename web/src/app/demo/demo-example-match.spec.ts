import rawContent from './content/demo-content.json';
import { DemoChallenge } from './demo-content';
import { matchExample } from './demo-example-match';
import { emptyResponse, responseFromExample } from './demo-response';

const challenges = rawContent.challenges as DemoChallenge[];

describe('matchExample', () => {
  it.each(challenges.map((c) => [c.id, c]))(
    'reconhece os dois exemplos do desafio %s',
    (_id, c) => {
      expect(matchExample(responseFromExample(c.examples.incomplete.response), c)).toBe(
        'incomplete',
      );
      expect(matchExample(responseFromExample(c.examples.complete.response), c)).toBe('complete');
    },
  );

  const c = challenges[0];
  const base = () => responseFromExample(c.examples.complete.response);

  it('ignora a ordem das marcações', () => {
    const r = base();
    r.vids.reverse();
    r.concerns[0].ids.reverse();
    expect(matchExample(r, c)).toBe('complete');
  });

  it.each([
    ['um espaço a mais', (r: ReturnType<typeof base>) => (r.invest += ' ')],
    ['outra decisão', (r: ReturnType<typeof base>) => (r.choice = 'reject')],
    ['uma marcação a mais', (r: ReturnType<typeof base>) => r.vids.push(3)],
    ['uma marcação a menos', (r: ReturnType<typeof base>) => r.concerns[0].ids.pop()],
    ['um segundo risco', (r: ReturnType<typeof base>) => r.concerns.push(r.concerns[0])],
    ['uma nova decisão', (r: ReturnType<typeof base>) => (r.newChoice = 'reject')],
    ['outro relato de IA', (r: ReturnType<typeof base>) => (r.ai = '')],
    ['outra reavaliação', (r: ReturnType<typeof base>) => (r.outcome = 'change')],
  ])('não reconhece a resposta com %s', (_name, change) => {
    const r = base();
    change(r);
    expect(matchExample(r, c)).toBeUndefined();
  });

  it('não reconhece a mistura dos dois exemplos nem a resposta vazia', () => {
    const mixed = {
      ...responseFromExample(c.examples.incomplete.response),
      rejust: c.examples.complete.response.rejust,
    };
    expect(matchExample(mixed, c)).toBeUndefined();
    expect(matchExample(emptyResponse(), c)).toBeUndefined();
  });
});
