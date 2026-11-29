import { Injectable, computed, signal } from '@angular/core';
import { DemoChallenge, demoContent } from './demo-content';

/** Conta fictícia mostrada na entrada. Não protege nada. */
export const DEMO_ACCOUNT = {
  name: 'Alex (exemplo)',
  email: 'alex@exemplo.com',
} as const;

/**
 * Estado da demonstração, só em memória: recarregar a página reinicia.
 * A T-14 e a T-15 ampliam este serviço (etapas, resultado, recompensa e reinício).
 */
@Injectable({ providedIn: 'root' })
export class DemoStateService {
  private readonly signedInState = signal(false);

  readonly signedIn = this.signedInState.asReadonly();
  readonly accountName = computed(() => (this.signedIn() ? DEMO_ACCOUNT.name : ''));
  readonly challenges: readonly DemoChallenge[] = demoContent.challenges;

  /** Entrada demonstrativa: aceita qualquer valor e não guarda a senha. */
  signIn(): void {
    this.signedInState.set(true);
  }

  signOut(): void {
    this.signedInState.set(false);
  }

  challenge(id: string | null | undefined): DemoChallenge | undefined {
    return this.challenges.find((c) => c.id === id);
  }
}
