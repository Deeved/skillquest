import { Component, computed, inject } from '@angular/core';
import { DEMO_THEMES, DemoStateService } from '../demo-state.service';

/**
 * Escolha do tema da demonstração. O tema fica só em memória (DemoStateService);
 * nada é gravado no navegador.
 */
@Component({
  selector: 'app-theme-page',
  templateUrl: './theme.page.html',
})
export class ThemePage {
  private readonly state = inject(DemoStateService);

  protected readonly themes = DEMO_THEMES;
  protected readonly current = this.state.theme;
  protected readonly currentName = computed(
    () => DEMO_THEMES.find((t) => t.id === this.current())?.name ?? '',
  );
  /** Usado só na prévia decorativa: papel e título do primeiro desafio vêm do conteúdo. */
  protected readonly sample = this.state.challenges[0];

  protected use(id: string): void {
    this.state.setTheme(id);
  }
}
