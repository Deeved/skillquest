import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import rawContent from '../content/demo-content.json';
import { DemoStateService } from '../demo-state.service';
import { demoRoutes } from '../demo.routes';

describe('MyWorkPage', () => {
  let page: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
    TestBed.inject(DemoStateService).signIn();
    const harness = await RouterTestingHarness.create('/meu-trabalho');
    page = harness.routeNativeElement!;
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
