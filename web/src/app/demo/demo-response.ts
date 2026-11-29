import { DemoConcern, DemoExampleResponse } from './demo-content';

/** Limite dos campos de texto, em caracteres. */
export const TEXT_LIMIT = 2000;
/** Máximo de riscos na etapa 2. */
export const MAX_CONCERNS = 5;
/** Ids das opções de reavaliação no conteúdo. */
export const KEEP = 'keep';
export const CHANGE = 'change';

/** Resposta da pessoa ao desafio, só em memória. */
export interface DemoResponse {
  invest: string;
  concerns: DemoConcern[];
  choice: string;
  just: string;
  vids: number[];
  vnotes: string;
  outcome: string;
  newChoice: string;
  rejust: string;
  ai: string;
}

export type DemoTextField = 'invest' | 'just' | 'vnotes' | 'rejust' | 'ai';

export const blankConcern = (): DemoConcern => ({ ids: [], risk: '', cons: '' });

export const emptyResponse = (): DemoResponse => ({
  invest: '',
  concerns: [blankConcern()],
  choice: '',
  just: '',
  vids: [],
  vnotes: '',
  outcome: '',
  newChoice: '',
  rejust: '',
  ai: '',
});

/** Cópia de um exemplo do conteúdo como resposta completa. */
export const responseFromExample = (e: DemoExampleResponse): DemoResponse => ({
  invest: e.invest,
  concerns: [{ ids: [...e.concern.ids], risk: e.concern.risk, cons: e.concern.cons }],
  choice: e.choice,
  just: e.just,
  vids: [...e.vids],
  vnotes: e.vnotes,
  outcome: e.outcome,
  newChoice: '',
  rejust: e.rejust,
  ai: e.ai,
});

/** Corta o texto no limite, contando caracteres (e não unidades UTF-16). */
export const limitText = (value: string, max = TEXT_LIMIT): string => {
  const chars = Array.from(value);
  return chars.length > max ? chars.slice(0, max).join('') : value;
};

export const countChars = (value: string): number => Array.from(value).length;

export const isEmptyResponse = (r: DemoResponse): boolean =>
  JSON.stringify(r) === JSON.stringify(emptyResponse());

export const toggle = (list: readonly number[], value: number): number[] =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
