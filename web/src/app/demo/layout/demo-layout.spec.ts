import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { DemoStateService } from '../demo-state.service';
import { demoRoutes } from '../demo.routes';

describe('DemoLayout', () => {
  let harness: RouterTestingHarness;
  let state: DemoStateService;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
    state = TestBed.inject(DemoStateService);
    state.signIn();
    harness = await RouterTestingHarness.create('/meu-trabalho');
  });

  function nav(): HTMLElement {
    return harness.routeNativeElement!.ownerDocument.querySelector(
      'nav[aria-label="Principal"]',
    ) as HTMLElement;
  }

  it('mostra no menu só o que funciona', () => {
    const items = Array.from(nav().querySelectorAll('a, button')).map((el) =>
      el.textContent?.trim(),
    );
    expect(items).toEqual(['Meu trabalho', 'Trilhas', 'Perfil', 'Sair']);
  });

  it('marca a tela atual no menu', () => {
    const current = nav().querySelector('[aria-current="page"]');
    expect(current?.textContent?.trim()).toBe('Meu trabalho');
  });

  it('marca Perfil no menu quando está no perfil', async () => {
    await harness.navigateByUrl('/perfil');
    const current = nav().querySelector('[aria-current="page"]');
    expect(current?.textContent?.trim()).toBe('Perfil');
    expect(current?.getAttribute('href')).toBe('/perfil');
  });

  it('não repete a marca SkillQuest no menu', () => {
    expect(nav().textContent).not.toContain('SkillQuest');
  });

  it('tem link para pular ao conteúdo', () => {
    const doc = harness.routeNativeElement!.ownerDocument;
    const skip = doc.querySelector('a.skip-link');
    expect(skip?.getAttribute('href')).toBe('#conteudo');
    expect(doc.getElementById('conteudo')).not.toBeNull();
  });

  it('o link para pular ao conteúdo foca o conteúdo sem navegar nem recarregar', async () => {
    const doc = harness.routeNativeElement!.ownerDocument;
    const router = TestBed.inject(Router);
    const skip = doc.querySelector('a.skip-link') as HTMLAnchorElement;
    const main = doc.getElementById('conteudo') as HTMLElement;
    const urlBefore = router.url;
    const hrefBefore = doc.location.href;

    const click = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    skip.dispatchEvent(click);
    await harness.fixture.whenStable();

    expect(click.defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(main);
    expect(router.url).toBe(urlBefore);
    expect(doc.location.href).toBe(hrefBefore);
    expect(state.signedIn()).toBe(true);
  });

  it('Sair encerra a entrada e volta à entrada', async () => {
    const button = Array.from(nav().querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Sair',
    )!;
    button.click();
    await harness.fixture.whenStable();
    expect(state.signedIn()).toBe(false);
    expect(TestBed.inject(Router).url).toBe('/entrar');
  });
});
