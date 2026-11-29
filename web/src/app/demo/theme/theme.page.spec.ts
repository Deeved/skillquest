import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import rawContent from '../content/demo-content.json';
import { DemoStateService } from '../demo-state.service';
import { demoRoutes } from '../demo.routes';

describe('ThemePage', () => {
  let harness: RouterTestingHarness;
  let state: DemoStateService;

  const page = () => harness.routeNativeElement!;
  const root = () => document.documentElement;
  const cards = () => Array.from(page().querySelectorAll<HTMLElement>('.theme-card'));
  const buttons = () => cards().map((c) => c.querySelector('button')!);
  const labels = () => buttons().map((b) => b.textContent?.trim());
  const status = () => page().querySelector('[role="status"]')?.textContent?.trim();
  const click = async (label: string) => {
    const b = buttons().find((x) => x.textContent?.trim() === label);
    if (!b) throw new Error(`Botão não encontrado: ${label}`);
    b.click();
    await harness.fixture.whenStable();
    return b;
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
    state = TestBed.inject(DemoStateService);
    state.signIn();
    harness = await RouterTestingHarness.create('/tema');
  });

  it('mostra o título e os três temas, com nome, descrição, prévia e botão', () => {
    expect(page().querySelector('h2')?.textContent?.trim()).toBe('Tema');
    expect(cards().map((c) => c.querySelector('h3')?.textContent?.trim())).toEqual([
      'Padrão',
      'Noturno',
      'Alto contraste',
    ]);
    expect(cards().map((c) => c.querySelector('p')?.textContent?.trim())).toEqual([
      'Claro, com o índigo da marca.',
      'Azul escuro e suave, para ambientes com pouca luz.',
      'Fundo preto, texto branco e destaques em amarelo, para facilitar a leitura.',
    ]);
    expect(labels()).toEqual(['Em uso', 'Usar o tema Noturno', 'Usar o tema Alto contraste']);
    expect(status()).toBe('Tema em uso: Padrão.');
    expect(page().textContent).toContain(
      'A marca, o avatar e as ilustrações das trilhas mantêm as próprias cores em todos os temas.',
    );
  });

  it('a prévia é decorativa e usa o próprio tema', () => {
    const previews = cards().map((c) => c.querySelector('.theme-preview')!);
    expect(previews.map((p) => p.getAttribute('data-theme'))).toEqual([
      'default',
      'night',
      'high-contrast',
    ]);
    previews.forEach((p) => expect(p.getAttribute('aria-hidden')).toBe('true'));
    // Na prévia, o papel e o título do exemplo vêm do conteúdo.
    expect(previews[0].textContent).toContain(rawContent.challenges[0].title);
  });

  it('os botões não usam aria-pressed, porque o rótulo muda', () => {
    buttons().forEach((b) => {
      expect(b.hasAttribute('aria-pressed')).toBe(false);
      expect(b.getAttribute('type')).toBe('button');
      expect(b.disabled).toBe(false);
    });
  });

  it('troca de tema, anuncia o tema em uso e aplica na raiz do documento', async () => {
    await click('Usar o tema Noturno');
    expect(state.theme()).toBe('night');
    expect(root().getAttribute('data-theme')).toBe('night');
    expect(labels()).toEqual(['Usar o tema Padrão', 'Em uso', 'Usar o tema Alto contraste']);
    expect(status()).toBe('Tema em uso: Noturno.');
    expect(cards().map((c) => c.classList.contains('in-use'))).toEqual([false, true, false]);

    const b = await click('Usar o tema Alto contraste');
    expect(root().getAttribute('data-theme')).toBe('high-contrast');
    expect(status()).toBe('Tema em uso: Alto contraste.');
    // O mesmo botão continua na tela, agora como "Em uso"; o foco não se perde.
    expect(b.isConnected).toBe(true);
    expect(b.textContent?.trim()).toBe('Em uso');

    await click('Em uso');
    expect(state.theme()).toBe('high-contrast');

    await click('Usar o tema Padrão');
    expect(root().getAttribute('data-theme')).toBe('default');
    expect(status()).toBe('Tema em uso: Padrão.');
  });

  it('o tema vale ao navegar para as outras telas', async () => {
    await click('Usar o tema Noturno');
    for (const url of [
      '/meu-trabalho',
      '/trilhas',
      '/perfil',
      `/desafio/${rawContent.challenges[0].id}`,
    ]) {
      await harness.navigateByUrl(url);
      expect(root().getAttribute('data-theme')).toBe('night');
    }
  });

  it('"Sair" mantém o tema, inclusive na tela de entrada', async () => {
    await click('Usar o tema Alto contraste');
    const sair = Array.from(document.querySelectorAll('nav button')).find(
      (b) => b.textContent?.trim() === 'Sair',
    ) as HTMLButtonElement;
    sair.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/entrar');
    expect(state.theme()).toBe('high-contrast');
    expect(root().getAttribute('data-theme')).toBe('high-contrast');
    state.signIn();
    await harness.navigateByUrl('/tema');
    expect(status()).toBe('Tema em uso: Alto contraste.');
  });
});
