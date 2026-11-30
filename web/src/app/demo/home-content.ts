// Tipos do exemplo animado da página inicial. O texto do caso fica só em content/.
import rawHome from './content/demo-home.json';
import { DemoChallenge, DemoOption, demoContent } from './demo-content';

/** plain: quadro neutro; warn: risco ou informação nova; choice: decisão, com o rótulo vindo do conteúdo. */
export type DemoHomeTone = 'plain' | 'warn' | 'choice';

export interface DemoHomeBlock {
  tone: DemoHomeTone;
  label?: string;
  /** Id em `decisions` ou `reassessments` de demo-content.json, só em blocos choice. */
  option?: string;
  text: string;
}

/** Uma cena por etapa, na ordem de `steps` de demo-content.json. */
export interface DemoHomeScene {
  blocks: DemoHomeBlock[];
  firstDecisionSaved?: boolean;
}

export interface DemoHomeContent {
  notice: string;
  /** Desafio de demo-content.json de onde vêm o título, o resultado, a competência e o item. */
  challengeId: string;
  scenes: DemoHomeScene[];
  /** Versão completa em texto: um item por etapa, na mesma ordem. */
  text: string[];
}

export const demoHome: DemoHomeContent = rawHome as DemoHomeContent;

/** Rótulo de uma opção de decisão ou de reavaliação, vindo de demo-content.json. */
export const homeOptionLabel = (id: string | undefined): string =>
  [...demoContent.decisions, ...demoContent.reassessments].find((o: DemoOption) => o.id === id)
    ?.label ?? '';

export const homeChallenge = (): DemoChallenge | undefined =>
  demoContent.challenges.find((c) => c.id === demoHome.challengeId);
