import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import rawContent from '../content/demo-content.json';
import { DemoStateService } from '../demo-state.service';
import { demoRoutes } from '../demo.routes';

describe('ChallengePlaceholderPage', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
    TestBed.inject(DemoStateService).signIn();
    harness = await RouterTestingHarness.create();
  });

  it.each(rawContent.challenges.map((c) => [c.id, c.title]))(
    'mostra o título do desafio %s',
    async (id, title) => {
      const page = await harness.navigateByUrl(`/desafio/${id}`);
      expect(harness.routeNativeElement?.querySelector('h2')?.textContent?.trim()).toBe(title);
      expect(page).toBeTruthy();
    },
  );

  it('avisa quando o desafio não existe', async () => {
    await harness.navigateByUrl('/desafio/nao-existe');
    expect(harness.routeNativeElement?.textContent).toContain('Desafio não encontrado');
    expect(harness.routeNativeElement?.querySelector('.page-body a')?.getAttribute('href')).toBe(
      '/meu-trabalho',
    );
  });
});
