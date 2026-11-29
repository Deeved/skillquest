import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DemoAvatarDrawing } from '../avatar/demo-avatar';
import { DemoChallenge } from '../demo-content';
import { DemoStateService } from '../demo-state.service';

@Component({
  selector: 'app-my-work-page',
  imports: [DemoAvatarDrawing, RouterLink],
  templateUrl: './my-work.page.html',
})
export class MyWorkPage {
  private readonly state = inject(DemoStateService);
  protected readonly challenges = this.state.challenges;
  /** Avatar salvo; o rascunho do editor não aparece aqui. */
  protected readonly avatar = this.state.avatar;

  /** Situação do desafio: sem entrega, em andamento ou o último retorno ("Ajustar" ou "Aprovado"). */
  protected statusLabel(challenge: DemoChallenge): string {
    const status = this.state.status(challenge.id);
    if (status === 'none') return 'Nenhuma entrega ainda';
    if (status === 'in-progress') return 'Em andamento';
    return challenge.examples[status].result;
  }
}
