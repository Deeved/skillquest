import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DemoStateService } from '../demo-state.service';

/** Telas do grupo "Configurações" do menu, na ordem do menu (T-19: Perfil, Avatar e Tema). */
const SETTINGS_ROUTES = ['/perfil', '/avatar', '/tema'];
const inSettings = (url: string) => SETTINGS_ROUTES.some((r) => url.split(/[?#]/)[0] === r);

@Component({
  selector: 'app-demo-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './demo-layout.html',
})
export class DemoLayout {
  private readonly state = inject(DemoStateService);
  private readonly router = inject(Router);
  private readonly content = viewChild.required<ElementRef<HTMLElement>>('conteudo');

  protected readonly accountName = this.state.accountName;
  /** O grupo "Configurações" abre e fecha; ao chegar numa tela dele, abre. */
  protected readonly settingsOpen = signal(inSettings(this.router.url));

  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe((e) => {
      if (e instanceof NavigationEnd && inSettings(e.urlAfterRedirects))
        this.settingsOpen.set(true);
    });
  }

  protected toggleSettings(): void {
    this.settingsOpen.update((open) => !open);
  }

  // Com <base href="/">, seguir "#conteudo" recarregaria a página e perderia o estado em memória.
  // Por isso o clique não navega: só leva o foco ao conteúdo principal.
  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.content().nativeElement.focus();
  }

  protected signOut(): void {
    this.state.signOut();
    void this.router.navigateByUrl('/entrar');
  }
}
