import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import rawContent from './content/demo-content.json';
import { DEMO_READY_CHALLENGES } from './demo-state.service';
import { demoRoutes } from './demo.routes';

describe('Demonstração sem armazenamento nem rede', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('não grava no navegador nem faz pedido de rede em todo o fluxo, até a recompensa', async () => {
    const storage = (['setItem', 'getItem', 'removeItem', 'clear'] as const).map((m) =>
      vi.spyOn(Storage.prototype, m),
    );
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const xhrOpen = vi.spyOn(XMLHttpRequest.prototype, 'open');
    const cookie = document.cookie;

    TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
    const harness = await RouterTestingHarness.create('/entrar');
    const page = () => harness.routeNativeElement!;
    const click = async (label: string) => {
      const b = Array.from(page().querySelectorAll('button')).find((x) =>
        x.textContent?.includes(label),
      );
      if (!b) throw new Error(`Botão não encontrado: ${label}`);
      b.click();
      await harness.fixture.whenStable();
    };
    (page().querySelector('button[type="submit"]') as HTMLElement).click();
    await harness.fixture.whenStable();
    await harness.navigateByUrl('/trilhas');
    for (const t of rawContent.challenges) await click(t.role);
    await click('Pausar animações');
    await click('Retomar animações');

    const c = rawContent.challenges.find((x) => x.id === DEMO_READY_CHALLENGES[0])!;
    await harness.navigateByUrl(`/desafio/${c.id}`);
    await click('Ver dica 1');
    await click(`Preencher: ${c.examples.incomplete.label}`);
    await click('4. ');
    await click('Salvar primeira decisão');
    await click('Enviar');
    await click('Fazer nova tentativa');
    await click(`Preencher: ${c.examples.complete.label}`);
    await click('4. ');
    await click('Salvar primeira decisão');
    await click('Enviar');
    expect(page().textContent).toContain(c.reward.competency);
    await harness.navigateByUrl('/meu-trabalho');
    for (const other of rawContent.challenges) {
      await harness.navigateByUrl(`/desafio/${other.id}`);
    }

    storage.forEach((spy) => expect(spy).not.toHaveBeenCalled());
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(xhrOpen).not.toHaveBeenCalled();
    expect(document.cookie).toBe(cookie);
  });
});
