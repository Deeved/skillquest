import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DemoStateService } from '../demo-state.service';

@Component({
  selector: 'app-my-work-page',
  imports: [RouterLink],
  templateUrl: './my-work.page.html',
})
export class MyWorkPage {
  protected readonly challenges = inject(DemoStateService).challenges;
}
