import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { INITIAL_AVATAR } from '../avatar/avatar-parts';
import { DemoAvatarDrawing } from '../avatar/demo-avatar';
import { DEMO_APPROVED_EXAMPLE, demoContent } from '../demo-content';
import { DEMO_THEMES, DemoStateService } from '../demo-state.service';
import { demoHome, homeChallenge, homeOptionLabel } from '../home-content';

/** Duração de cada cena do exemplo, em segundos (seis cenas: as cinco etapas e o resultado). */
const SCENE_SECONDS = 5;
/** Tempo máximo da animação de entrada de uma seção, com os atrasos; depois dele ela não roda mais. */
const REVEAL_MS = 3500;

/** Ícones das trilhas, por papel (não por caso), como em tracks/track-illustration. */
const TRACK_ICONS: Readonly<Record<string, string>> = {
  back: 'M4 4h16v6H4zM4 14h16v6H4zM8 7h.5M8 17h.5',
  front: 'M3 5h18v14H3zM3 9h18M6 7h.5M9 7h.5',
  mobile: 'M7 3h10v18H7zM11 18h2',
  qa: 'M9 4h6v3H9zM9 5H5v16h14V5h-4M8 14l3 3 5-6',
  po: 'M5 21V4M5 5h12l-2.5 4L17 13H5',
};

/**
 * Página inicial pública da demonstração. O tema e a pausa são os do DemoStateService, em memória;
 * nada é gravado no navegador. O texto do caso do exemplo vem de content/.
 */
@Component({
  selector: 'app-home-page',
  imports: [RouterLink, DemoAvatarDrawing],
  templateUrl: './home.page.html',
})
export class HomePage {
  private readonly state = inject(DemoStateService);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('inicio');

  protected readonly signedIn = this.state.signedIn;
  protected readonly paused = this.state.animationsPaused;
  protected readonly theme = this.state.theme;
  protected readonly themes = DEMO_THEMES;

  protected readonly steps = demoContent.steps;
  protected readonly scenes = demoHome.scenes;
  protected readonly textVersion = demoHome.text;
  protected readonly challenge = homeChallenge();
  protected readonly result = this.challenge?.examples[DEMO_APPROVED_EXAMPLE].result ?? '';
  protected readonly challenges = demoContent.challenges;
  protected readonly avatar = INITIAL_AVATAR;
  protected readonly optionLabel = homeOptionLabel;
  protected readonly resultDelay = `${this.scenes.length * SCENE_SECONDS}s`;

  private observer?: IntersectionObserver;
  private readonly timers: ReturnType<typeof setTimeout>[] = [];
  /** Depois de uma pausa, as seções não animam mais: ficam completas e paradas. */
  private revealsOff = false;

  constructor() {
    effect(() => {
      if (this.paused()) this.stopReveals();
    });
    afterNextRender(() => this.startReveals());
    inject(DestroyRef).onDestroy(() => {
      this.observer?.disconnect();
      this.timers.forEach(clearTimeout);
    });
  }

  protected delay(index: number): string {
    return `${index * SCENE_SECONDS}s`;
  }

  protected trackIcon(id: string): string {
    return TRACK_ICONS[id] ?? '';
  }

  protected setTheme(id: string): void {
    this.state.setTheme(id);
  }

  protected toggleAnimations(): void {
    this.state.toggleAnimations();
  }

  // Com <base href="/">, seguir "#inicio" recarregaria a página e perderia o estado em memória.
  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }

  /**
   * Cada seção anima uma vez, ao aparecer. Sem IntersectionObserver, com movimento reduzido ou com
   * a pausa ligada, nada é observado e as seções ficam como estão: completas e paradas.
   */
  private startReveals(): void {
    if (this.revealsOff || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const section = entry.target;
          this.observer?.unobserve(section);
          section.setAttribute('data-viu', '');
          this.timers.push(setTimeout(() => section.setAttribute('data-fim', ''), REVEAL_MS));
        }
      },
      { threshold: 0.15 },
    );
    this.sections().forEach((s) => this.observer?.observe(s));
  }

  /** Pausa: encerra as animações de entrada em curso e não começa outras. */
  private stopReveals(): void {
    this.revealsOff = true;
    this.observer?.disconnect();
    this.observer = undefined;
    this.sections().forEach((s) => s.setAttribute('data-fim', ''));
  }

  private sections(): HTMLElement[] {
    return Array.from(this.host.querySelectorAll<HTMLElement>('[data-revela]'));
  }
}
