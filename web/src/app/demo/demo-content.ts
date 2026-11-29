// Tipos do conteúdo fictício da demonstração. O texto fica só em content/.
import rawContent from './content/demo-content.json';

export interface DemoTrack {
  technology: string;
  whatItDoes: string;
  howYouTakePart: string;
  topicsNote: string;
  topics: string[];
}

export interface DemoReward {
  competency: string;
  avatarItem: string;
}

export interface DemoStep {
  name: string;
  guide: string;
}

export interface DemoOption {
  id: string;
  label: string;
}

/** Um risco apontado na etapa 2. `ids` são posições em `items`, a partir de 0. */
export interface DemoConcern {
  ids: number[];
  risk: string;
  cons: string;
}

/** Resposta de exemplo do conteúdo. `vids` são posições em `checks`, a partir de 0. */
export interface DemoExampleResponse {
  invest: string;
  concern: DemoConcern;
  choice: string;
  just: string;
  vids: number[];
  vnotes: string;
  outcome: string;
  rejust: string;
  ai: string;
}

export interface DemoExample {
  label: string;
  response: DemoExampleResponse;
  result: string;
  feedback: string;
}

/** Chaves dos dois exemplos de cada desafio: o incompleto leva a "Ajustar"; o completo, a "Aprovado". */
export const DEMO_EXAMPLE_KEYS = ['incomplete', 'complete'] as const;
export type DemoExampleKey = (typeof DEMO_EXAMPLE_KEYS)[number];

/** O exemplo cujo retorno registra a recompensa. */
export const DEMO_APPROVED_EXAMPLE: DemoExampleKey = 'complete';

export interface DemoChallenge {
  id: string;
  role: string;
  title: string;
  request: string;
  scenario: string;
  aiSolution: string;
  evidence: string[];
  items: string[];
  checks: string[];
  hints: string[];
  newInformation: string;
  track: DemoTrack;
  reward: DemoReward;
  examples: Record<DemoExampleKey, DemoExample>;
}

export interface DemoContent {
  notice: string;
  steps: DemoStep[];
  decisions: DemoOption[];
  reassessments: DemoOption[];
  challenges: DemoChallenge[];
}

export const demoContent: DemoContent = rawContent;
