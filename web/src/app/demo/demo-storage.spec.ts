import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import rawContent from './content/demo-content.json';
import { demoRoutes } from './demo.routes';

describe('Demonstração sem armazenamento nem rede', () => {
  afterEach(() => vi.restoreAllMocks());

  it('não grava no navegador nem faz pedido de rede no fluxo de entrada, painel e trilhas', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const getItem = vi.spyOn(Storage.prototype, 'getItem');
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const xhrOpen = vi.spyOn(XMLHttpRequest.prototype, 'open');

    TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
    const harness = await RouterTestingHarness.create('/entrar');
    (harness.routeNativeElement!.querySelector('button[type="submit"]') as HTMLElement).click();
    await harness.fixture.whenStable();
    await harness.navigateByUrl('/trilhas');
    await harness.navigateByUrl(`/desafio/${rawContent.challenges[0].id}`);

    expect(setItem).not.toHaveBeenCalled();
    expect(getItem).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(xhrOpen).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
