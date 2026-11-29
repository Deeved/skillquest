import {
  Component,
  DOCUMENT,
  ElementRef,
  EnvironmentInjector,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DemoAvatarDrawing } from '../avatar/demo-avatar';
import { DEMO_ACCOUNT, DemoStateService } from '../demo-state.service';

/**
 * Perfil da demonstração: mapa de habilidades, avatar salvo e itens de avatar liberados, lidos
 * das aprovações e do conteúdo. Sem datas, ranking nem pontos. Traz o controle de reinício.
 */
@Component({
  selector: 'app-profile-page',
  imports: [DemoAvatarDrawing, RouterLink],
  templateUrl: './profile.page.html',
})
export class ProfilePage {
  private readonly state = inject(DemoStateService);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  // O foco em "Meu trabalho" acontece depois que esta página já saiu da tela.
  private readonly appInjector = inject(EnvironmentInjector);
  private readonly document = inject(DOCUMENT);

  protected readonly accountName = DEMO_ACCOUNT.name;
  protected readonly avatar = this.state.avatar;
  /** As cinco trilhas, na ordem do conteúdo, com a competência registrada, se houver. */
  protected readonly skillMap = computed(() => {
    const approvals = this.state.approvals();
    return this.state.challenges.map((c) => ({
      id: c.id,
      role: c.role,
      competencies: approvals[c.id] ? [approvals[c.id].competency] : [],
    }));
  });
  protected readonly avatarItems = computed(() => {
    const approvals = this.state.approvals();
    return this.state.challenges
      .filter((c) => approvals[c.id])
      .map((c) => approvals[c.id].avatarItem);
  });
  protected readonly confirming = signal(false);

  protected askReset(): void {
    this.confirming.set(true);
    this.focus('#reiniciar-confirmacao');
  }

  protected cancelReset(): void {
    this.confirming.set(false);
    this.focus('#reiniciar');
  }

  protected async confirmReset(): Promise<void> {
    this.confirming.set(false);
    this.state.reset();
    await this.router.navigateByUrl('/meu-trabalho');
    afterNextRender(() => this.document.getElementById('meu-trabalho-titulo')?.focus(), {
      injector: this.appInjector,
    });
  }

  private focus(selector: string): void {
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus(), {
      injector: this.injector,
    });
  }
}
