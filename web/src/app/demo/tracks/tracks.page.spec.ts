import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import rawContent from '../content/demo-content.json';
import { DemoStateService } from '../demo-state.service';
import { demoRoutes } from '../demo.routes';

describe('TracksPage', () => {
  let harness: RouterTestingHarness;
  let state: DemoStateService;
  const page = () => harness.routeNativeElement!;
  const cards = () =>
    Array.from(
      page().querySelectorAll<HTMLButtonElement>('[role="group"][aria-label="Trilhas"] button'),
    );
  const card = (role: string) =>
    cards().find((b) => b.querySelector('strong')?.textContent?.trim() === role)!;
  const detail = () => page().querySelector('#trilha-detalhes') as HTMLElement;
  const pauseButton = () =>
    Array.from(page().querySelectorAll('button')).find((b) =>
      b.textContent?.includes('animações'),
    )!;
  const pick = async (role: string) => {
    card(role).click();
    await harness.fixture.whenStable();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
    state = TestBed.inject(DemoStateService);
    state.signIn();
    harness = await RouterTestingHarness.create('/trilhas');
  });

  it('tem a faixa de destaque com título, texto e o botão de pausa', () => {
    const hero = page().querySelector('.hero') as HTMLElement;
    expect(hero.querySelector('h2')?.textContent?.trim()).toBe('Conheça as trilhas');
    expect(hero.textContent).toContain(
      'Veja cada papel. Na demonstração, todas as trilhas estão abertas.',
    );
    expect(hero.querySelector('.hero-icon')?.getAttribute('aria-hidden')).toBe('true');
    expect(pauseButton().textContent?.trim()).toBe('Pausar animações');
  });

  it('mostra os cinco papéis como botões, na ordem do conteúdo, com Back-end selecionado', () => {
    expect(cards().map((b) => b.querySelector('strong')?.textContent?.trim())).toEqual(
      rawContent.challenges.map((c) => c.role),
    );
    cards().forEach((b) => {
      expect(b.getAttribute('type')).toBe('button');
      expect(b.getAttribute('aria-controls')).toBe('trilha-detalhes');
    });
    const first = rawContent.challenges[0];
    expect(cards().map((b) => b.getAttribute('aria-pressed'))).toEqual(
      rawContent.challenges.map((c) => String(c.id === first.id)),
    );
    expect(page().querySelectorAll('article').length).toBe(1);
    expect(detail().querySelector('h3')?.textContent?.trim()).toBe(first.role);
  });

  it('indica a seleção por texto, além da cor', async () => {
    const last = rawContent.challenges[rawContent.challenges.length - 1];
    await pick(last.role);
    cards().forEach((b) => {
      const selected = b.getAttribute('aria-pressed') === 'true';
      expect(b.textContent).toContain(selected ? 'Selecionada' : 'Ver detalhes');
      expect(b.textContent).not.toContain(selected ? 'Ver detalhes' : 'Selecionada');
    });
    expect(card(last.role).getAttribute('aria-pressed')).toBe('true');
  });

  it('mostra uma trilha por vez, com o que faz, como participa, o que avalia e a ilustração', async () => {
    for (const c of rawContent.challenges) {
      await pick(c.role);
      expect(page().querySelectorAll('article').length).toBe(1);
      const d = detail();
      expect(d.querySelector('h3')?.textContent?.trim()).toBe(c.role);
      expect(d.textContent).toContain(c.track.technology);
      expect(d.textContent).toContain(c.track.whatItDoes);
      expect(d.textContent).toContain(c.track.howYouTakePart);
      expect(d.textContent).toContain(c.track.topicsNote);
      const topics = Array.from(d.querySelectorAll('.topics li')).map((li) =>
        li.textContent?.trim(),
      );
      expect(topics).toEqual(c.track.topics);
      d.querySelectorAll('.diamond').forEach((m) =>
        expect(m.getAttribute('aria-hidden')).toBe('true'),
      );
      for (const other of rawContent.challenges.filter((x) => x.id !== c.id)) {
        expect(d.textContent).not.toContain(other.title);
      }

      const art = d.querySelector('app-track-illustration') as HTMLElement;
      expect(art.getAttribute('aria-hidden')).toBe('true');
      expect(art.querySelector('svg')).not.toBeNull();
      expect(art.querySelector('text')).toBeNull();
      expect(art.textContent?.trim()).toBe('');
    }
  });

  it('mostra o caminho: desafio atual com "Abrir desafio" e os demais "Em breve", sem link', async () => {
    for (const c of rawContent.challenges) {
      await pick(c.role);
      const steps = Array.from(detail().querySelectorAll('.path > li'));
      expect(steps.length).toBe(3);
      expect(steps[0].textContent).toContain(c.title);
      expect(steps[0].textContent).toContain(c.reward.competency);
      const link = steps[0].querySelector('a')!;
      expect(link.textContent).toContain('Abrir desafio');
      expect(link.getAttribute('href')).toBe(`/desafio/${c.id}`);
      expect(steps.slice(1).every((s) => s.textContent?.includes('Em breve'))).toBe(true);
      expect(steps.slice(1).some((s) => s.querySelector('a'))).toBe(false);
    }
  });

  it('"Abrir desafio" leva ao desafio da trilha selecionada', async () => {
    const c = rawContent.challenges[1];
    await pick(c.role);
    (detail().querySelector('.path a') as HTMLElement).click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe(`/desafio/${c.id}`);
    expect(harness.routeNativeElement?.textContent).toContain(c.title);
  });

  it('mantém a trilha selecionada ao navegar e depois de sair', async () => {
    const c = rawContent.challenges[3];
    await pick(c.role);
    await harness.navigateByUrl('/meu-trabalho');
    await harness.navigateByUrl('/trilhas');
    expect(card(c.role).getAttribute('aria-pressed')).toBe('true');
    expect(detail().querySelector('h3')?.textContent?.trim()).toBe(c.role);

    state.signOut();
    state.signIn();
    await harness.navigateByUrl('/trilhas');
    expect(detail().querySelector('h3')?.textContent?.trim()).toBe(c.role);
  });

  it('pausa e retoma as animações, sem aria-pressed no botão, e mantém a pausa ao navegar', async () => {
    const root = () => page().querySelector('.anim') as HTMLElement;
    expect(root().getAttribute('data-paused')).toBe('false');
    expect(pauseButton().hasAttribute('aria-pressed')).toBe(false);
    expect(pauseButton().getAttribute('type')).toBe('button');

    pauseButton().click();
    await harness.fixture.whenStable();
    expect(pauseButton().textContent?.trim()).toBe('Retomar animações');
    expect(root().getAttribute('data-paused')).toBe('true');
    expect(pauseButton().hasAttribute('aria-pressed')).toBe(false);

    await harness.navigateByUrl('/meu-trabalho');
    await harness.navigateByUrl('/trilhas');
    expect(pauseButton().textContent?.trim()).toBe('Retomar animações');
    expect(root().getAttribute('data-paused')).toBe('true');

    pauseButton().click();
    await harness.fixture.whenStable();
    expect(pauseButton().textContent?.trim()).toBe('Pausar animações');
    expect(root().getAttribute('data-paused')).toBe('false');
  });

  it('não tem inscrição, escolha de várias trilhas, confirmação nem aviso de lançamento', () => {
    const content = page().querySelector('#conteudo') as HTMLElement;
    expect(content.querySelectorAll('form, input, select, textarea').length).toBe(0);
    expect(content.querySelectorAll('button').length).toBe(rawContent.challenges.length + 1);
    const text = content.textContent!.toLowerCase();
    [
      'inscrev',
      'quero a trilha',
      'escolhida',
      'confirmar',
      'lançamento',
      'protótipo',
      'em definição',
    ].forEach((s) => expect(text).not.toContain(s));
    expect(content.querySelector('a[href*="#trilha-"]')).toBeNull();
  });
});
