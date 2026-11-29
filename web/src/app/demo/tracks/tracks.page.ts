import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DemoStateService } from '../demo-state.service';
import { TrackIllustration } from './track-illustration';

@Component({
  selector: 'app-tracks-page',
  imports: [RouterLink, TrackIllustration],
  templateUrl: './tracks.page.html',
})
export class TracksPage {
  private readonly state = inject(DemoStateService);
  protected readonly challenges = this.state.challenges;
  protected readonly paused = this.state.animationsPaused;
  /** Uma trilha por vez; a seleção fica no serviço e se mantém ao navegar. */
  protected readonly selected = computed(
    () => this.state.challenge(this.state.selectedTrack()) ?? this.challenges[0],
  );
  /** Os demais desafios de cada trilha ainda não existem na demonstração. */
  protected readonly upcoming = ['Próximo desafio', 'Desafio seguinte'];

  protected select(id: string): void {
    this.state.selectTrack(id);
  }

  protected toggleAnimations(): void {
    this.state.toggleAnimations();
  }
}
