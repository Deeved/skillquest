import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import rawContent from './content/demo-content.json';
import { DemoStateService } from './demo-state.service';
import { demoRoutes } from './demo.routes';

describe('Rotas da demonstração', () => {
  let harness: RouterTestingHarness;
  let router: Router;
  let state: DemoStateService;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
    state = TestBed.inject(DemoStateService);
  });

  it.each([
    '/meu-trabalho',
    '/trilhas',
    '/perfil',
    '/tema',
    '/avatar',
    `/desafio/${rawContent.challenges[0].id}`,
  ])('sem entrada, %s leva a /entrar', async (url) => {
    await harness.navigateByUrl(url);
    expect(router.url).toBe('/entrar');
  });

  it('a página inicial é pública e tem título próprio, com ou sem entrada', async () => {
    await harness.navigateByUrl('/');
    expect(router.url).toBe('/');
    expect(document.title).toBe('Página inicial · SkillQuest (demonstração)');
    expect(harness.routeNativeElement?.querySelector('.home-page')).not.toBeNull();
    state.signIn();
    await harness.navigateByUrl('/');
    expect(router.url).toBe('/');
  });

  it('a tela de entrada também usa o tema escolhido', async () => {
    state.setTheme('night');
    await harness.navigateByUrl('/entrar');
    expect(router.url).toBe('/entrar');
    expect(document.documentElement.getAttribute('data-theme')).toBe('night');
  });

  it('endereço desconhecido leva à página inicial, com ou sem entrada', async () => {
    await harness.navigateByUrl('/qualquer-coisa');
    expect(router.url).toBe('/');
    state.signIn();
    await harness.navigateByUrl('/qualquer-coisa/mais');
    expect(router.url).toBe('/');
  });

  it('com entrada, abre as telas', async () => {
    state.signIn();
    for (const url of ['/trilhas', '/perfil', '/tema', '/avatar', '/meu-trabalho']) {
      await harness.navigateByUrl(url);
      expect(router.url).toBe(url);
    }
  });

  it('a tela do avatar tem título próprio', async () => {
    state.signIn();
    await harness.navigateByUrl('/avatar');
    expect(document.title).toBe('Avatar · SkillQuest (demonstração)');
  });

  it('depois de sair, o avatar volta a exigir entrada', async () => {
    state.signIn();
    await harness.navigateByUrl('/avatar');
    state.signOut();
    await harness.navigateByUrl('/entrar');
    await harness.navigateByUrl('/avatar');
    expect(router.url).toBe('/entrar');
  });

  it('depois de sair (como faz "Sair"), o perfil volta a exigir entrada', async () => {
    state.signIn();
    await harness.navigateByUrl('/perfil');
    state.signOut();
    await harness.navigateByUrl('/entrar');
    await harness.navigateByUrl('/perfil');
    expect(router.url).toBe('/entrar');
  });
});
