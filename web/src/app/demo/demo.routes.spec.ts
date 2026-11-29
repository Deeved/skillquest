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

  it.each(['/meu-trabalho', '/trilhas', `/desafio/${rawContent.challenges[0].id}`, '/'])(
    'sem entrada, %s leva a /entrar',
    async (url) => {
      await harness.navigateByUrl(url);
      expect(router.url).toBe('/entrar');
    },
  );

  it('endereço desconhecido leva à entrada ou ao painel', async () => {
    await harness.navigateByUrl('/qualquer-coisa');
    expect(router.url).toBe('/entrar');
    state.signIn();
    await harness.navigateByUrl('/qualquer-coisa');
    expect(router.url).toBe('/meu-trabalho');
  });

  it('com entrada, abre as telas', async () => {
    state.signIn();
    await harness.navigateByUrl('/trilhas');
    expect(router.url).toBe('/trilhas');
  });
});
