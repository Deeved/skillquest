import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NgComponentOutlet } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { DemoAvatarDrawing } from '../avatar/demo-avatar';
import {
  DEMO_APPROVED_EXAMPLE,
  DEMO_EXAMPLE_KEYS,
  DemoExampleKey,
  demoContent,
} from '../demo-content';
import { CHANGE, DemoTextField, MAX_CONCERNS, TEXT_LIMIT, countChars } from '../demo-response';
import { DemoMaterialTab, DemoProgress, DemoStateService } from '../demo-state.service';
import { CHALLENGE_ILLUSTRATIONS } from './challenge-illustrations';

type DemoError = 'save' | 'submit' | 'same-decision';

/** Traçados dos ícones da referência (B-Desafio). Sempre decorativos. */
const ICONS = {
  search: 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M16 16l5 5',
  alert: 'M12 3L22 20H2zM12 10v4M12 17v.5',
  sign: 'M12 3v18M12 5h7l2 2.5-2 2.5h-7M12 12H5l-2 2.5L5 17h7',
  list: 'M3 6l2 2 3-3M3 16l2 2 3-3M12 7h9M12 17h9',
  again: 'M20 11a8 8 0 0 0-14-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4l2-2M20 20v-5h-5',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
  check: 'M4 12l5 5L20 6',
  wrench: 'M15 4a5 5 0 0 0-5 7L3 18l3 3 7-7a5 5 0 0 0 7-5l-3 3-4-1-1-4z',
  x: 'M6 6l12 12M18 6L6 18',
  same: 'M5 9h14M5 15h14',
  swap: 'M4 8h14l-4-4M20 16H6l4 4',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z',
  browser: 'M3 5h18v14H3zM3 9h18M8 14l2.5 2.5L16 12',
  headset: 'M4 14v-2a8 8 0 0 1 16 0v2M4 13h3v6H4zM17 13h3v6h-3zM20 19c0 2-3 2-6 2',
  pencil: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3',
  next: 'M5 12h14M13 6l6 6-6 6',
  spark: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
  send: 'M3 11l18-8-8 18-2-8z',
  receipt: 'M7 3h10v18l-2.5-1.5L12 21l-2.5-1.5L7 21zM10 8h4M10 12h4',
} as const;

const STEP_ICONS = [ICONS.search, ICONS.alert, ICONS.sign, ICONS.list, ICONS.again];
/** Ícone de cada opção, pelo id do conteúdo (decisões e reavaliação). */
const CHOICE_ICONS: Record<string, string> = {
  adopt: ICONS.check,
  adopt_with_changes: ICONS.wrench,
  reject: ICONS.x,
  keep: ICONS.same,
  change: ICONS.swap,
};
/** Ícones das evidências pela posição, como na referência; as demais usam a lupa. */
const EVIDENCE_ICONS = [ICONS.browser, ICONS.headset];

/** Linha da trilha até o nó `n` (1 a 5), no viewBox 500 × 122 da referência. */
const trailPath = (n: number) => (n > 1 ? `M50 63H${n * 100 - 50}` : '');

export interface DemoTrailStep {
  n: number;
  name: string;
  icon: string;
  current: boolean;
  done: boolean;
  closed: boolean;
  gate: boolean;
  open: boolean;
}

const ERRORS: Record<DemoError, string> = {
  save: 'Antes de salvar, escolha uma decisão e escreva a justificativa na etapa 3.',
  submit: 'Diga se a decisão muda e escreva a justificativa. Se mudar, escolha a nova decisão.',
  'same-decision': 'A nova decisão precisa ser diferente da primeira decisão salva.',
};

/**
 * Desafio da demonstração: material, cinco etapas, dicas, exemplos e avaliação simulada.
 * Montado só a partir do conteúdo, igual para os cinco papéis. As ilustrações são os SVGs de content/.
 * Todo texto digitado aparece por interpolação, nunca como HTML.
 * Layout conforme referencia/B-Desafio (T-19): trilha de progresso, material e resposta em duas
 * colunas e dicas num painel lateral não modal. O comportamento é o do DemoStateService.
 */
@Component({
  selector: 'app-challenge-page',
  imports: [DemoAvatarDrawing, NgComponentOutlet, RouterLink],
  templateUrl: './challenge.page.html',
})
export class ChallengePage {
  private readonly state = inject(DemoStateService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly id = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id') ?? '')),
    { initialValue: '' },
  );

  protected readonly steps = demoContent.steps;
  protected readonly decisions = demoContent.decisions;
  protected readonly reassessments = demoContent.reassessments;
  protected readonly exampleKeys = DEMO_EXAMPLE_KEYS;
  protected readonly approvedKey = DEMO_APPROVED_EXAMPLE;
  protected readonly maxConcerns = MAX_CONCERNS;
  protected readonly textLimit = TEXT_LIMIT;
  protected readonly tabs: readonly { id: DemoMaterialTab; label: string; icon: string }[] = [
    { id: 'request', label: 'Pedido e cenário', icon: ICONS.receipt },
    { id: 'solution', label: 'Solução da IA', icon: ICONS.spark },
    { id: 'evidence', label: 'Evidências', icon: ICONS.search },
  ];
  /** Subtítulo de cada etapa enquanto ela pode ser preenchida. A etapa 5 não tem. */
  protected readonly subtitles = [
    'Olhe o material antes de julgar a solução.',
    'Um risco já permite avançar. Adicione outros se precisar.',
    'Você pode mudar de ideia até salvar a primeira decisão.',
    'Planeje a conferência antes da liberação.',
    '',
  ];
  protected readonly icons = ICONS;
  protected readonly stepIcons = STEP_ICONS;
  protected readonly avatar = this.state.avatar;
  /** Painel "Ajuda" com as dicas. Só da tela: fecha ao trocar de desafio, ao sair e ao enviar. */
  protected readonly helpOpen = signal(false);

  protected readonly challenge = computed(() => this.state.challenge(this.id()));
  protected readonly illustrations = computed(() => CHALLENGE_ILLUSTRATIONS[this.id()]);
  protected readonly progress = computed<DemoProgress>(() => this.state.progress(this.id()));
  protected readonly approval = computed(() => this.state.approvals()[this.id()]);
  protected readonly error = signal<DemoError | null>(null);
  protected readonly errorText = computed(() => {
    const e = this.error();
    return e ? ERRORS[e] : '';
  });
  /** Na etapa 5, só as decisões diferentes da primeira decisão salva. */
  protected readonly otherDecisions = computed(() =>
    this.decisions.filter((d) => d.id !== this.progress().response.choice),
  );
  protected readonly changing = computed(() => this.progress().response.outcome === CHANGE);

  /** Trilha de progresso: a etapa 5 é o portão, fechado até a primeira decisão ser salva. */
  protected readonly trail = computed<DemoTrailStep[]>(() => {
    const p = this.progress();
    const last = this.steps.length;
    return this.steps.map((s, i) => {
      const n = i + 1;
      const gate = n === last;
      return {
        n,
        name: s.name,
        icon: gate && !p.saved ? ICONS.lock : STEP_ICONS[i],
        current: p.step === n,
        done: !gate && p.saved,
        closed: gate && !p.saved,
        gate,
        open: gate && p.saved,
      };
    });
  });
  protected readonly trailAll = trailPath(demoContent.steps.length);
  protected readonly trailDone = computed(() => {
    const p = this.progress();
    return trailPath(p.saved ? Math.max(this.steps.length - 1, p.step) : p.step);
  });

  constructor() {
    // Trocar de desafio na mesma tela fecha o painel de dicas.
    effect(() => {
      this.id();
      this.helpOpen.set(false);
    });
  }

  protected choiceIcon(id: string): string {
    return CHOICE_ICONS[id] ?? ICONS.check;
  }

  protected evidenceIcon(index: number): string {
    return EVIDENCE_ICONS[index] ?? ICONS.search;
  }

  protected counter(value: string): string {
    return `${countChars(value).toLocaleString('pt-BR')} de ${TEXT_LIMIT.toLocaleString('pt-BR')} caracteres`;
  }

  protected decisionLabel(id: string): string {
    return this.decisions.find((d) => d.id === id)?.label ?? '';
  }

  protected reassessmentLabel(id: string): string {
    return this.reassessments.find((r) => r.id === id)?.label ?? '';
  }

  protected labels(ids: readonly number[], from: readonly string[]): string[] {
    return [...ids].sort((a, b) => a - b).map((i) => from[i]);
  }

  /** Erro anunciado num campo obrigatório que ainda está vazio. */
  protected invalid(kind: 'choice' | 'just' | 'outcome' | 'rejust' | 'newChoice'): boolean {
    const r = this.progress().response;
    switch (kind) {
      case 'choice':
        return this.error() === 'save' && !r.choice;
      case 'just':
        return this.error() === 'save' && !r.just.trim();
      case 'outcome':
        return this.error() === 'submit' && !r.outcome;
      case 'rejust':
        return this.error() === 'submit' && !r.rejust.trim();
      case 'newChoice':
        return (
          (this.error() === 'submit' && !r.newChoice) || this.error() === 'same-decision'
        );
    }
  }

  // Ações.

  protected selectTab(tab: DemoMaterialTab): void {
    this.state.selectTab(this.id(), tab);
  }

  protected goToStep(step: number): void {
    this.state.goToStep(this.id(), step);
    this.focus('#etapa-titulo');
  }

  /** Abre ou fecha o painel. Ao abrir, o foco vai para o título; ao fechar, volta ao botão. */
  protected toggleHelp(): void {
    if (this.helpOpen()) {
      this.closeHelp();
    } else {
      this.helpOpen.set(true);
      this.focus('#ajuda-titulo');
    }
  }

  protected closeHelp(): void {
    this.helpOpen.set(false);
    this.focus('#botao-dicas');
  }

  /** Esc só chega aqui com o foco dentro do painel; fora dele, a tecla não faz nada. */
  protected onHelpKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeHelp();
    }
  }

  protected revealHint(): void {
    this.state.revealHint(this.id());
    // Depois da última dica o botão some; o foco vai para o título do painel.
    const total = this.challenge()?.hints.length ?? 0;
    if (this.progress().hints >= total) this.focus('#ajuda-titulo');
  }

  protected setText(field: DemoTextField, event: Event): void {
    this.clearError();
    this.state.setText(this.id(), field, (event.target as HTMLTextAreaElement).value);
  }

  protected addConcern(): void {
    this.state.addConcern(this.id());
    this.focus('#f-risk');
  }

  protected selectConcern(index: number): void {
    this.state.selectConcern(this.id(), index);
  }

  protected toggleConcernItem(item: number): void {
    this.state.toggleConcernItem(this.id(), this.progress().risk, item);
  }

  protected setConcernText(field: 'risk' | 'cons', event: Event): void {
    const value = (event.target as HTMLTextAreaElement).value;
    this.state.setConcernText(this.id(), this.progress().risk, field, value);
  }

  protected setChoice(choice: string): void {
    this.clearError();
    this.state.setChoice(this.id(), choice);
  }

  protected toggleCheck(check: number): void {
    this.state.toggleCheck(this.id(), check);
  }

  protected setOutcome(outcome: string): void {
    this.clearError();
    this.state.setOutcome(this.id(), outcome);
  }

  protected setNewChoice(choice: string): void {
    this.clearError();
    this.state.setNewChoice(this.id(), choice);
  }

  protected fillExample(key: DemoExampleKey): void {
    this.clearError();
    this.state.fillExample(this.id(), key);
  }

  protected save(): void {
    const result = this.state.saveDecision(this.id());
    if (result === 'missing-decision') {
      this.error.set('save');
    } else if (result === 'saved') {
      this.clearError();
      this.focus('#etapa-titulo');
    }
  }

  protected submit(): void {
    const result = this.state.submit(this.id());
    if (result === 'missing-reassessment') {
      this.error.set('submit');
    } else if (result === 'same-decision') {
      this.error.set('same-decision');
    } else if (result === 'result') {
      this.clearError();
      this.helpOpen.set(false);
      this.focus('#resultado-titulo');
    } else if (result === 'choose') {
      this.clearError();
      this.helpOpen.set(false);
      this.focus('#escolha-titulo');
    }
  }

  protected chooseResult(key: DemoExampleKey): void {
    this.state.chooseResult(this.id(), key);
    this.focus('#resultado-titulo');
  }

  protected backToAnswer(): void {
    this.state.backToAnswer(this.id());
    this.focus('#etapa-titulo');
  }

  protected retry(): void {
    this.state.retry(this.id());
    this.clearError();
    this.focus('#etapa-titulo');
  }

  private clearError(): void {
    this.error.set(null);
  }

  /** Leva o foco ao título depois que a tela for atualizada. */
  private focus(selector: string): void {
    afterNextRender(
      () => this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus(),
      { injector: this.injector },
    );
  }
}
