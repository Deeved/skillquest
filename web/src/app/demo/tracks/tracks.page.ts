import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DemoStateService } from '../demo-state.service';

@Component({
  selector: 'app-tracks-page',
  imports: [RouterLink],
  templateUrl: './tracks.page.html',
})
export class TracksPage {
  protected readonly challenges = inject(DemoStateService).challenges;
  /** Os demais desafios de cada trilha ainda não existem na demonstração. */
  protected readonly upcoming = ['Próximo desafio', 'Desafio seguinte'];
}
