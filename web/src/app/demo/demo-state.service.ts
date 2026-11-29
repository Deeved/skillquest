import { DOCUMENT, DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';
import {
  DEMO_APPROVED_EXAMPLE,
  DemoChallenge,
  DemoExampleKey,
  DemoReward,
  demoContent,
} from './demo-content';
import {
  AVATAR_FIELDS,
  AvatarField,
  DemoAvatar,
  INITIAL_AVATAR,
  drawingFor,
} from './avatar/avatar-parts';
import { matchExample } from './demo-example-match';
import {
  CHANGE,
  DemoResponse,
  DemoTextField,
  KEEP,
  MAX_CONCERNS,
  blankConcern,
  emptyResponse,
  isEmptyResponse,
  limitText,
  responseFromExample,
  toggle,
} from './demo-response';

/** Conta fictícia mostrada na entrada. Não protege nada. */
export const DEMO_ACCOUNT = {
  name: 'Alex (exemplo)',
  email: 'alex@exemplo.com',
} as const;

export type DemoMaterialTab = 'request' | 'solution' | 'evidence';
/** answering: respondendo; choosing: escolhendo qual retorno de exemplo ver; result: vendo o retorno. */
export type DemoPhase = 'answering' | 'choosing' | 'result';
export type DemoStatus = 'none' | 'in-progress' | DemoExampleKey;

export interface DemoProgress {
  response: DemoResponse;
  step: number;
  risk: number;
  tab: DemoMaterialTab;
  saved: boolean;
  hints: number;
  phase: DemoPhase;
  /** Retorno mostrado na fase result. */
  shown: DemoExampleKey | null;
  /** Último retorno recebido, para "Meu trabalho". */
  lastResult: DemoExampleKey | null;
}

export type DemoSaveResult = 'saved' | 'missing-decision';
/** invalid: opção ou item fora da lista; locked-item: item ainda não liberado. */
export type DemoAvatarSaveResult = 'saved' | 'invalid' | 'locked-item';
export type DemoSubmitResult = 'result' | 'choose' | 'missing-reassessment' | 'same-decision';

/** Temas da demonstração. O id vai para `data-theme` na raiz do documento. */
export const DEMO_THEMES = [
  { id: 'default', name: 'Padrão', description: 'Claro, com o índigo da marca.' },
  {
    id: 'night',
    name: 'Noturno',
    description: 'Azul escuro e suave, para ambientes com pouca luz.',
  },
  {
    id: 'high-contrast',
    name: 'Alto contraste',
    description: 'Fundo preto, texto branco e destaques em amarelo, para facilitar a leitura.',
  },
] as const;
export type DemoThemeId = (typeof DEMO_THEMES)[number]['id'];
export const DEFAULT_THEME: DemoThemeId = 'default';

const STEP_COUNT = 5;
const STEP_FIELDS: Record<DemoTextField, number> = { invest: 1, just: 3, vnotes: 4, rejust: 5, ai: 5 };

const FIRST_TRACK = demoContent.challenges[0].id;

const initialProgress = (): DemoProgress => ({
  response: emptyResponse(),
  step: 1,
  risk: 0,
  tab: 'request',
  saved: false,
  hints: 0,
  phase: 'answering',
  shown: null,
  lastResult: null,
});

/**
 * Estado da demonstração, só em memória: recarregar a página reinicia.
 * "Reiniciar demonstração" (reset) apaga tudo, menos a entrada, e volta ao tema Padrão
 * e ao avatar inicial.
 */
@Injectable({ providedIn: 'root' })
export class DemoStateService {
  private readonly signedInState = signal(false);
  private readonly progressState = signal<Readonly<Record<string, DemoProgress>>>({});
  private readonly approvalsState = signal<Readonly<Record<string, DemoReward>>>({});
  /** Trilha mostrada em /trilhas: começa na primeira do conteúdo (Back-end). */
  private readonly selectedTrackState = signal(FIRST_TRACK);
  private readonly animationsPausedState = signal(false);
  private readonly themeState = signal<DemoThemeId>(DEFAULT_THEME);
  private readonly avatarState = signal<DemoAvatar>(INITIAL_AVATAR);

  readonly signedIn = this.signedInState.asReadonly();
  readonly accountName = computed(() => (this.signedIn() ? DEMO_ACCOUNT.name : ''));
  readonly challenges: readonly DemoChallenge[] = demoContent.challenges;
  /** Recompensas registradas por desafio aprovado; o perfil lê daqui. */
  readonly approvals = this.approvalsState.asReadonly();
  /** Seleção e pausa ficam em memória e se mantêm ao navegar e ao sair, até recarregar ou reiniciar. */
  readonly selectedTrack = this.selectedTrackState.asReadonly();
  readonly animationsPaused = this.animationsPausedState.asReadonly();
  /** Tema em uso: fica em memória, vale para todas as telas e se mantém ao sair. */
  readonly theme = this.themeState.asReadonly();
  /** Avatar salvo: fica em memória e se mantém ao sair. O editor trabalha num rascunho próprio. */
  readonly avatar = this.avatarState.asReadonly();
  /** Ids dos desafios aprovados que liberam item de avatar, na ordem do conteúdo. Liberar não veste. */
  readonly unlockedItems = computed(() => {
    const approvals = this.approvals();
    return this.challenges.filter((c) => approvals[c.id] && drawingFor(c.id)).map((c) => c.id);
  });

  constructor() {
    // Todas as rotas da demonstração, inclusive a entrada, injetam este serviço.
    const root = inject(DOCUMENT).documentElement;
    effect(() => root.setAttribute('data-theme', this.themeState()));
    inject(DestroyRef).onDestroy(() => root.removeAttribute('data-theme'));
  }

  /** Entrada demonstrativa: aceita qualquer valor e não guarda a senha. */
  signIn(): void {
    this.signedInState.set(true);
  }

  signOut(): void {
    this.signedInState.set(false);
  }

  /**
   * Reiniciar demonstração: apaga respostas, dicas, resultados, aprovações, trilha selecionada
   * e pausa, e volta ao tema Padrão e ao avatar inicial, com os itens bloqueados. A entrada continua.
   */
  reset(): void {
    this.progressState.set({});
    this.approvalsState.set({});
    this.selectedTrackState.set(FIRST_TRACK);
    this.animationsPausedState.set(false);
    this.themeState.set(DEFAULT_THEME);
    this.avatarState.set(INITIAL_AVATAR);
  }

  isItemUnlocked(id: string): boolean {
    return this.unlockedItems().includes(id);
  }

  /**
   * Salva o avatar. Opção desconhecida, item repetido ou desconhecido, ou item bloqueado rejeitam
   * o salvamento inteiro, e o avatar anterior continua. Nada é gravado no navegador.
   */
  saveAvatar(avatar: DemoAvatar): DemoAvatarSaveResult {
    const fields = Object.keys(AVATAR_FIELDS) as AvatarField[];
    const items: unknown = avatar?.items;
    if (
      !avatar ||
      !fields.every((f) => AVATAR_FIELDS[f].some((o) => o.id === avatar[f])) ||
      !Array.isArray(items) ||
      new Set(items).size !== items.length ||
      !items.every((i) => typeof i === 'string' && drawingFor(i) && this.challenge(i))
    ) {
      return 'invalid';
    }
    if (!items.every((i: string) => this.isItemUnlocked(i))) return 'locked-item';
    const saved = Object.fromEntries(fields.map((f) => [f, avatar[f]])) as Omit<
      DemoAvatar,
      'items'
    >;
    // Cópia própria, com os itens na ordem do conteúdo.
    this.avatarState.set({
      ...saved,
      items: this.unlockedItems().filter((i) => items.includes(i)),
    });
    return 'saved';
  }

  /** Troca o tema; id fora da lista é ignorado. Nada é gravado no navegador. */
  setTheme(id: string): void {
    const theme = DEMO_THEMES.find((t) => t.id === id);
    if (theme) this.themeState.set(theme.id);
  }

  /** Troca a trilha mostrada; id fora do conteúdo é ignorado. */
  selectTrack(id: string): void {
    if (this.challenge(id)) this.selectedTrackState.set(id);
  }

  toggleAnimations(): void {
    this.animationsPausedState.update((paused) => !paused);
  }

  challenge(id: string | null | undefined): DemoChallenge | undefined {
    return this.challenges.find((c) => c.id === id);
  }

  progress(id: string): DemoProgress {
    return this.progressState()[id] ?? initialProgress();
  }

  status(id: string): DemoStatus {
    const p = this.progress(id);
    if (this.approvals()[id]) return DEMO_APPROVED_EXAMPLE;
    if (p.lastResult) return p.lastResult;
    const started = p.saved || p.hints > 0 || p.phase !== 'answering' || !isEmptyResponse(p.response);
    return started ? 'in-progress' : 'none';
  }

  // Material e navegação.

  selectTab(id: string, tab: DemoMaterialTab): void {
    this.update(id, (p) => ({ ...p, tab }));
  }

  goToStep(id: string, step: number): void {
    this.answering(id, (p) => {
      if (!Number.isInteger(step) || step < 1 || step > STEP_COUNT) return p;
      if (step === STEP_COUNT && !p.saved) return p;
      return { ...p, step };
    });
  }

  revealHint(id: string): void {
    const total = this.challenge(id)?.hints.length ?? 0;
    this.update(id, (p) => ({ ...p, hints: Math.min(total, p.hints + 1) }));
  }

  // Etapas 1 a 4: só antes de salvar a primeira decisão.

  setText(id: string, field: DemoTextField, value: string): void {
    const beforeSave = STEP_FIELDS[field] < STEP_COUNT;
    this.answering(id, (p) =>
      beforeSave === !p.saved ? this.withResponse(p, { [field]: limitText(value) }) : p,
    );
  }

  addConcern(id: string): void {
    this.draft(id, (p) =>
      p.response.concerns.length >= MAX_CONCERNS
        ? p
        : {
            ...this.withResponse(p, { concerns: [...p.response.concerns, blankConcern()] }),
            risk: p.response.concerns.length,
          },
    );
  }

  selectConcern(id: string, index: number): void {
    this.update(id, (p) => (p.response.concerns[index] ? { ...p, risk: index } : p));
  }

  toggleConcernItem(id: string, index: number, item: number): void {
    this.editConcern(id, index, (c) => ({ ...c, ids: toggle(c.ids, item) }));
  }

  setConcernText(id: string, index: number, field: 'risk' | 'cons', value: string): void {
    this.editConcern(id, index, (c) => ({ ...c, [field]: limitText(value) }));
  }

  setChoice(id: string, choice: string): void {
    if (!demoContent.decisions.some((d) => d.id === choice)) return;
    this.draft(id, (p) => this.withResponse(p, { choice }));
  }

  toggleCheck(id: string, check: number): void {
    this.draft(id, (p) => this.withResponse(p, { vids: toggle(p.response.vids, check) }));
  }

  saveDecision(id: string): DemoSaveResult | undefined {
    const p = this.progress(id);
    if (p.saved || p.phase !== 'answering') return undefined;
    if (!p.response.choice || !p.response.just.trim()) return 'missing-decision';
    this.update(id, (cur) => ({ ...cur, saved: true, step: STEP_COUNT }));
    return 'saved';
  }

  // Etapa 5: só depois de salvar.

  setOutcome(id: string, outcome: string): void {
    if (!demoContent.reassessments.some((r) => r.id === outcome)) return;
    this.reassessing(id, (p) =>
      this.withResponse(p, {
        outcome,
        // Ao manter, não sobra nova decisão escolhida antes.
        newChoice: outcome === KEEP ? '' : p.response.newChoice,
      }),
    );
  }

  setNewChoice(id: string, newChoice: string): void {
    this.reassessing(id, (p) =>
      p.response.outcome !== CHANGE ||
      newChoice === p.response.choice ||
      !demoContent.decisions.some((d) => d.id === newChoice)
        ? p
        : this.withResponse(p, { newChoice }),
    );
  }

  /** Preenche com um exemplo: antes de salvar, toda a resposta; depois, só a etapa 5 e o relato de IA. */
  fillExample(id: string, key: DemoExampleKey): void {
    const example = this.challenge(id)?.examples[key];
    if (!example) return;
    const filled = responseFromExample(example.response);
    this.answering(id, (p) =>
      p.saved
        ? this.withResponse(p, {
            outcome: filled.outcome,
            newChoice: '',
            rejust: filled.rejust,
            ai: filled.ai,
          })
        : { ...p, response: filled, risk: 0 },
    );
  }

  submit(id: string): DemoSubmitResult | undefined {
    const challenge = this.challenge(id);
    const p = this.progress(id);
    if (!challenge || !p.saved || p.phase !== 'answering') return undefined;
    const r = p.response;
    const changing = r.outcome === CHANGE;
    if (!r.outcome || !r.rejust.trim() || (changing && !r.newChoice)) {
      return 'missing-reassessment';
    }
    if (changing && r.newChoice === r.choice) return 'same-decision';
    const match = matchExample(r, challenge);
    if (match) {
      this.showResult(id, match);
      return 'result';
    }
    this.update(id, (cur) => ({ ...cur, phase: 'choosing' }));
    return 'choose';
  }

  /** Quando a resposta não é um dos exemplos, a pessoa escolhe qual retorno ver. */
  chooseResult(id: string, key: DemoExampleKey): void {
    if (this.progress(id).phase === 'choosing') this.showResult(id, key);
  }

  backToAnswer(id: string): void {
    this.update(id, (p) => (p.phase === 'choosing' ? { ...p, phase: 'answering' } : p));
  }

  /** Nova tentativa depois de "Ajustar": as cinco etapas vazias, com as dicas já abertas. */
  retry(id: string): void {
    this.update(id, (p) =>
      p.phase !== 'result' || p.shown === DEMO_APPROVED_EXAMPLE || this.approvals()[id]
        ? p
        : {
            ...initialProgress(),
            tab: p.tab,
            hints: p.hints,
            lastResult: p.lastResult,
          },
    );
  }

  private showResult(id: string, key: DemoExampleKey): void {
    const challenge = this.challenge(id);
    if (!challenge) return;
    this.update(id, (p) => ({ ...p, phase: 'result', shown: key, lastResult: key }));
    if (key === DEMO_APPROVED_EXAMPLE) {
      this.approvalsState.update((a) => ({ ...a, [id]: { ...challenge.reward } }));
    }
  }

  private editConcern(
    id: string,
    index: number,
    edit: (c: DemoResponse['concerns'][number]) => DemoResponse['concerns'][number],
  ): void {
    this.draft(id, (p) =>
      p.response.concerns[index]
        ? this.withResponse(p, {
            concerns: p.response.concerns.map((c, i) => (i === index ? edit(c) : c)),
          })
        : p,
    );
  }

  private withResponse(p: DemoProgress, patch: Partial<DemoResponse>): DemoProgress {
    return { ...p, response: { ...p.response, ...patch } };
  }

  /** Alterações nas etapas 1 a 4: só respondendo e antes de salvar. */
  private draft(id: string, fn: (p: DemoProgress) => DemoProgress): void {
    this.answering(id, (p) => (p.saved ? p : fn(p)));
  }

  /** Alterações na etapa 5: só respondendo e depois de salvar. */
  private reassessing(id: string, fn: (p: DemoProgress) => DemoProgress): void {
    this.answering(id, (p) => (p.saved ? fn(p) : p));
  }

  private answering(id: string, fn: (p: DemoProgress) => DemoProgress): void {
    this.update(id, (p) => (p.phase === 'answering' ? fn(p) : p));
  }

  private update(id: string, fn: (p: DemoProgress) => DemoProgress): void {
    if (!this.challenge(id)) return;
    this.progressState.update((all) => ({ ...all, [id]: fn(all[id] ?? initialProgress()) }));
  }
}
