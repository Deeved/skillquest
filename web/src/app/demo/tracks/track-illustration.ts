import { Component, input } from '@angular/core';

/** Ilustração decorativa de cada papel, copiada da referência visual (SVG sem texto). */
@Component({
  selector: 'app-track-illustration',
  templateUrl: './track-illustration.html',
  host: { 'aria-hidden': 'true' },
})
export class TrackIllustration {
  readonly trackId = input.required<string>();
}
