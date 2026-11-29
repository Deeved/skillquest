import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DemoStateService } from '../demo-state.service';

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
