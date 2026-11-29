import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { DemoStateService } from '../demo-state.service';

/** Página provisória: as cinco etapas do desafio chegam na T-14. */
@Component({
  selector: 'app-challenge-placeholder-page',
  imports: [RouterLink],
  templateUrl: './challenge-placeholder.page.html',
})
export class ChallengePlaceholderPage {
  private readonly state = inject(DemoStateService);
  private readonly id = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id'))),
  );

  protected readonly challenge = computed(() => this.state.challenge(this.id()));
}
