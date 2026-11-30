import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DEMO_ACCOUNT, DemoStateService } from '../demo-state.service';

@Component({
  selector: 'app-login-page',
  imports: [RouterLink],
  templateUrl: './login.page.html',
})
export class LoginPage {
  private readonly state = inject(DemoStateService);
  private readonly router = inject(Router);

  protected readonly account = DEMO_ACCOUNT;

  /** Sem validação: a entrada é só demonstrativa e os campos não são lidos. */
  protected signIn(event: Event): void {
    event.preventDefault();
    this.state.signIn();
    void this.router.navigateByUrl('/meu-trabalho');
  }
}
