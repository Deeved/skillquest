import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { DEMO_ACCOUNT, DemoStateService } from '../demo-state.service';
import { demoRoutes } from '../demo.routes';

describe('LoginPage', () => {
  let harness: RouterTestingHarness;
  let page: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
    harness = await RouterTestingHarness.create('/entrar');
    page = harness.routeNativeElement!;
  });

  it('mostra a conta fictícia e o aviso sobre senha real', () => {
    expect(page.textContent).toContain(DEMO_ACCOUNT.email);
    expect(page.textContent).toContain('não digite uma senha real');
  });

  it('não repete a marca SkillQuest', () => {
    expect(page.textContent).not.toContain('SkillQuest');
  });

  it('liga os rótulos aos campos', () => {
    for (const id of ['login-email', 'login-password']) {
      expect(page.querySelector(`label[for="${id}"]`)).not.toBeNull();
      expect(page.querySelector(`#${id}`)).not.toBeNull();
    }
    expect(page.querySelector('#login-password')?.getAttribute('type')).toBe('password');
  });

  it('entra sem validação e vai para Meu trabalho, sem guardar a senha', async () => {
    const password = page.querySelector('#login-password') as HTMLInputElement;
    password.value = 'senha-ficticia-teste';
    (page.querySelector('button[type="submit"]') as HTMLButtonElement).click();
    await harness.fixture.whenStable();
    const state = TestBed.inject(DemoStateService);
    expect(state.signedIn()).toBe(true);
    expect(TestBed.inject(Router).url).toBe('/meu-trabalho');
    expect(JSON.stringify(Object.values(state))).not.toContain('senha-ficticia-teste');
  });

  it('"Voltar à página inicial" leva a / pelo roteador, sem perder o estado em memória', async () => {
    const state = TestBed.inject(DemoStateService);
    state.setTheme('night');
    const link = Array.from(page.querySelectorAll('a')).find(
      (a) => a.textContent?.trim() === 'Voltar à página inicial',
    );
    expect(link?.getAttribute('href')).toBe('/');
    link!.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/');
    expect(state.theme()).toBe('night');
  });

  it('entra mesmo com os campos vazios', async () => {
    (page.querySelector('#login-email') as HTMLInputElement).value = '';
    (page.querySelector('button[type="submit"]') as HTMLButtonElement).click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/meu-trabalho');
  });
});
