import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import rawContent from '../content/demo-content.json';
import { DEMO_READY_CHALLENGES, DemoStateService } from '../demo-state.service';
import { demoRoutes } from '../demo.routes';

describe('MyWorkPage', () => {
  let page: HTMLElement;
  let state: DemoStateService;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
    state = TestBed.inject(DemoStateService);
    state.signIn();
    harness = await RouterTestingHarness.create('/meu-trabalho');
    page = harness.routeNativeElement!;
  });

  const chip = (id: string) => {
    const i = rawContent.challenges.findIndex((c) => c.id === id);
    return page.querySelectorAll('.challenge-card .chip')[i]?.textContent?.trim();
  };
  const reload = async () => {
    await harness.navigateByUrl('/trilhas');
    await harness.navigateByUrl('/meu-trabalho');
    page = harness.routeNativeElement!;
  };

  it('mostra a situação de cada desafio: sem entrega, em andamento, Ajustar e Aprovado', async () => {
    const id = DEMO_READY_CHALLENGES[0];
    const c = rawContent.challenges.find((x) => x.id === id)!;
    rawContent.challenges.forEach((x) => expect(chip(x.id)).toBe('Nenhuma entrega ainda'));

    state.setText(id, 'invest', 'Anotação.');
    await reload();
    expect(chip(id)).toBe('Em andamento');

    state.fillExample(id, 'incomplete');
    state.saveDecision(id);
    state.submit(id);
    await reload();
    expect(chip(id)).toBe(c.examples.incomplete.result);

    state.retry(id);
    state.fillExample(id, 'complete');
    state.saveDecision(id);
    state.submit(id);
    await reload();
    expect(chip(id)).toBe(c.examples.complete.result);
    rawContent.challenges
      .filter((x) => x.id !== id)
      .forEach((x) => expect(chip(x.id)).toBe('Nenhuma entrega ainda'));
  });

  it('mostra o desafio atual das cinco trilhas, com dados do conteúdo', () => {
    const cards = Array.from(page.querySelectorAll('.challenge-card'));
    expect(cards.length).toBe(rawContent.challenges.length);
    rawContent.challenges.forEach((c, i) => {
      expect(cards[i].textContent).toContain(c.role);
      expect(cards[i].querySelector('h4')?.textContent?.trim()).toBe(c.title);
      expect(cards[i].textContent).toContain(c.request);
    });
  });

  it('"Abrir desafio" leva à página do desafio', () => {
    const links = Array.from(page.querySelectorAll('.challenge-card a'));
    expect(links.map((a) => a.getAttribute('href'))).toEqual(
      rawContent.challenges.map((c) => `/desafio/${c.id}`),
    );
    links.forEach((a) => expect(a.textContent).toContain('Abrir desafio'));
  });
});
