import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import rawContent from '../content/demo-content.json';
import { DemoStateService } from '../demo-state.service';
import { demoRoutes } from '../demo.routes';

describe('TracksPage', () => {
  let page: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
    TestBed.inject(DemoStateService).signIn();
    const harness = await RouterTestingHarness.create('/trilhas');
    page = harness.routeNativeElement!;
  });

  it('mostra, para cada papel, o que faz, como participa, o que avalia e o caminho', () => {
    for (const c of rawContent.challenges) {
      const section = page.querySelector(`#trilha-${c.id}`) as HTMLElement;
      expect(section).not.toBeNull();
      expect(section.querySelector('h3')?.textContent?.trim()).toBe(c.role);
      expect(section.textContent).toContain(c.track.technology);
      expect(section.textContent).toContain(c.track.whatItDoes);
      expect(section.textContent).toContain(c.track.howYouTakePart);
      expect(section.textContent).toContain(c.track.topicsNote);
      for (const topic of c.track.topics) expect(section.textContent).toContain(topic);

      const steps = Array.from(section.querySelectorAll('.path > li'));
      expect(steps.length).toBe(3);
      expect(steps[0].textContent).toContain(c.title);
      expect(steps[0].textContent).toContain(c.reward.competency);
      expect(steps[0].querySelector('a')?.getAttribute('href')).toBe(`/desafio/${c.id}`);
      expect(steps.slice(1).every((s) => s.textContent?.includes('Em breve'))).toBe(true);
      expect(steps.slice(1).some((s) => s.querySelector('a'))).toBe(false);
    }
  });

  it('não tem inscrição', () => {
    const content = page.querySelector('#conteudo') as HTMLElement;
    expect(content.querySelectorAll('button, form, input').length).toBe(0);
    expect(content.textContent?.toLowerCase()).not.toContain('inscrev');
  });

  it('tem atalhos internos para cada trilha', () => {
    const links = Array.from(page.querySelectorAll('nav[aria-label="Trilhas"] a'));
    expect(links.map((a) => a.getAttribute('href'))).toEqual(
      rawContent.challenges.map((c) => `/trilhas#trilha-${c.id}`),
    );
  });
});
