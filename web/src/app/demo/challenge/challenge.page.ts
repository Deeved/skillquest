import { Component, ElementRef, Injector, afterNextRender, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NgComponentOutlet } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { DEMO_APPROVED_EXAMPLE, DEMO_EXAMPLE_KEYS, DemoExampleKey, demoContent } from '../demo-content';
import { CHANGE, DemoTextField, MAX_CONCERNS, TEXT_LIMIT, countChars } from '../demo-response';
import { DemoMaterialTab, DemoProgress, DemoStateService } from '../demo-state.service';
import { CHALLENGE_ILLUSTRATIONS } from './challenge-illustrations';

type DemoError = 'save' | 'submit' | 'same-decision';

const ERRORS: Record<DemoError, string> = {
  save: 'Antes de salvar, escolha uma decisão e escreva a justificativa na etapa 3.',
  submit: 'Diga se a decisão muda e escreva a justificativa. Se mudar, escolha a nova decisão.',
  'same-decision': 'A nova decisão precisa ser diferente da primeira decisão salva.',
};

/**
 * Desafio da demonstração: material, cinco etapas, dicas, exemplos e avaliação simulada.
 * Montado só a partir do conteúdo, igual para os cinco papéis. As ilustrações são os SVGs de content/.
 * Todo texto digitado aparece por interpolação, nunca como HTML.
 */
@Component({
  selector: 'app-challenge-page',
  imports: [NgComponentOutlet, RouterLink],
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
  protected readonly tabs: readonly { id: DemoMaterialTab; label: string }[] = [
    { id: 'request', label: 'Pedido e cenário' },
    { id: 'solution', label: 'Solução da IA' },
    { id: 'evidence', label: 'Evidências' },
  ];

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

  protected revealHint(): void {
    this.state.revealHint(this.id());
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
      this.focus('#resultado-titulo');
    } else if (result === 'choose') {
      this.clearError();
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
