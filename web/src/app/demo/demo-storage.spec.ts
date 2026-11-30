import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import rawContent from './content/demo-content.json';
import { DemoStateService } from './demo-state.service';
import { demoRoutes } from './demo.routes';

describe('Demonstração sem armazenamento nem rede', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('não grava no navegador nem faz pedido de rede nos cinco desafios, no perfil, no tema, no avatar e ao reiniciar', async () => {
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

    for (const c of rawContent.challenges) {
      await harness.navigateByUrl(`/desafio/${c.id}`);
      for (const part of ['Solução da IA', 'Evidências', 'Pedido e cenário']) await click(part);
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
    }
    await harness.navigateByUrl('/meu-trabalho');
    await click('Configurações');
    await click('Configurações');
    await harness.navigateByUrl('/tema');
    await click('Usar o tema Noturno');
    await click('Usar o tema Alto contraste');
    expect(document.documentElement.getAttribute('data-theme')).toBe('high-contrast');
    await harness.navigateByUrl('/avatar');
    await click('Robô');
    await click('Black power');
    await click('Sortear');
    await click('Usar modelo pronto');
    for (const c of rawContent.challenges) await click(`Vestir: ${c.reward.avatarItem}`);
    await click(`Tirar: ${rawContent.challenges[0].reward.avatarItem}`);
    (page().querySelector('button[aria-label="Tom 5"]') as HTMLElement).click();
    await click('Salvar avatar');
    await harness.navigateByUrl('/meu-trabalho');
    await harness.navigateByUrl('/perfil');
    await click('Sair');
    TestBed.inject(DemoStateService).signIn();
    await harness.navigateByUrl('/perfil');
    await click('Reiniciar demonstração');
    await click('Cancelar');
    await click('Reiniciar demonstração');
    await click('Confirmar reinício');
    expect(document.documentElement.getAttribute('data-theme')).toBe('default');
    await harness.navigateByUrl('/perfil');
    await click('Sair');

    storage.forEach((spy) => expect(spy).not.toHaveBeenCalled());
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(xhrOpen).not.toHaveBeenCalled();
    expect(document.cookie).toBe(cookie);
  });

  it('não grava no navegador nem faz pedido de rede na página inicial (temas, pausa, entrada e volta)', async () => {
    const storage = (['setItem', 'getItem', 'removeItem', 'clear'] as const).map((m) =>
      vi.spyOn(Storage.prototype, m),
    );
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const xhrOpen = vi.spyOn(XMLHttpRequest.prototype, 'open');
    const cookie = document.cookie;

    TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
    const harness = await RouterTestingHarness.create('/');
    const page = () => harness.routeNativeElement!;
    const find = (selector: string, label: string) => {
      const el = Array.from(page().querySelectorAll<HTMLElement>(selector)).find(
        (x) => x.textContent?.trim() === label,
      );
      if (!el) throw new Error(`Não encontrado: ${label}`);
      return el;
    };
    const click = async (selector: string, label: string) => {
      find(selector, label).click();
      await harness.fixture.whenStable();
    };
    for (const t of ['Noturno', 'Alto contraste', 'Padrão']) await click('button', t);
    await click('button', 'Pausar animação');
    await click('button', 'Retomar animação');
    await click('a', 'Pular para o conteúdo');
    await click('a', 'Entrar na demonstração');
    await click('a', 'Voltar à página inicial');
    await click('a', 'Entrar');
    (page().querySelector('button[type="submit"]') as HTMLElement).click();
    await harness.fixture.whenStable();
    await harness.navigateByUrl('/');
    await click('a', 'Ir para Meu trabalho');
    expect(TestBed.inject(DemoStateService).signedIn()).toBe(true);

    storage.forEach((spy) => expect(spy).not.toHaveBeenCalled());
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(xhrOpen).not.toHaveBeenCalled();
    expect(document.cookie).toBe(cookie);
  });
});
