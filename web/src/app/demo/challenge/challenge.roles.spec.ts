import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import rawContent from '../content/demo-content.json';
import { DemoStateService } from '../demo-state.service';
import { demoRoutes } from '../demo.routes';
import { CHALLENGE_ILLUSTRATIONS } from './challenge-illustrations';

// Os cinco desafios, montados só a partir do conteúdo. Nenhum texto de desafio é copiado aqui:
// tudo vem de content/demo-content.json, e as ilustrações são comparadas com os próprios
// componentes que usam os SVGs de content/ilustracoes/.
const ids = rawContent.challenges.map((c) => c.id);
const content = (id: string) => rawContent.challenges.find((c) => c.id === id)!;

/** Descrição (aria-label) do SVG de um componente de ilustração, renderizado à parte. */
const ownLabel = (component: Type<unknown>) => {
  const fixture = TestBed.createComponent(component);
  fixture.detectChanges();
  const svg = (fixture.nativeElement as HTMLElement).querySelector('svg');
  expect(svg?.namespaceURI).toBe('http://www.w3.org/2000/svg');
  expect(svg?.getAttribute('role')).toBe('img');
  return svg?.getAttribute('aria-label') ?? '';
};

describe('ChallengePage: os cinco papéis', () => {
  let harness: RouterTestingHarness;
  let state: DemoStateService;

  const page = () => harness.routeNativeElement!;
  const stable = () => harness.fixture.whenStable();
  const click = async (label: string) => {
    const found = Array.from(page().querySelectorAll('button')).find((b) =>
      b.textContent?.replace(/\s+/g, ' ').trim().includes(label),
    );
    if (!found) throw new Error(`Botão não encontrado: ${label}`);
    found.click();
    await stable();
  };
  const goStep = async (n: number) => {
    page().querySelectorAll<HTMLButtonElement>('.step-button')[n - 1].click();
    await stable();
  };
  const tab = (label: string) => click(label);
  const arts = () => Array.from(page().querySelectorAll('.case-art svg'));
  const heading = () => page().querySelector('#resultado-titulo')?.textContent?.trim();

  /** Preenche um exemplo, salva a primeira decisão e envia. */
  const answerWith = async (id: string, key: 'incomplete' | 'complete') => {
    await click(`Preencher: ${content(id).examples[key].label}`);
    await goStep(4);
    await click('Salvar primeira decisão');
    await click('Enviar');
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
    state = TestBed.inject(DemoStateService);
    state.signIn();
    harness = await RouterTestingHarness.create();
  });

  it('cada desafio do conteúdo tem as duas ilustrações, diferentes entre si', () => {
    expect(Object.keys(CHALLENGE_ILLUSTRATIONS).sort()).toEqual([...ids].sort());
    const labels = ids.flatMap((id) => [
      ownLabel(CHALLENGE_ILLUSTRATIONS[id].case),
      ownLabel(CHALLENGE_ILLUSTRATIONS[id].solution),
    ]);
    labels.forEach((l) => expect(l.length).toBeGreaterThan(0));
    expect(new Set(labels).size).toBe(labels.length);
  });

  it.each(ids)('%s: a ilustração certa em cada parte do material', async (id) => {
    const art = CHALLENGE_ILLUSTRATIONS[id];
    await harness.navigateByUrl(`/desafio/${id}`);

    await tab('Pedido e cenário');
    expect(arts()).toHaveLength(1);
    expect(arts()[0].getAttribute('aria-label')).toBe(ownLabel(art.case));
    expect(page().querySelector('.case-art')?.nextElementSibling?.textContent).toContain(
      content(id).request,
    );

    await tab('Solução da IA');
    expect(arts()).toHaveLength(1);
    expect(arts()[0].getAttribute('aria-label')).toBe(ownLabel(art.solution));
    expect(page().textContent).toContain(content(id).aiSolution);

    await tab('Evidências');
    expect(arts()).toHaveLength(0);
  });

  it.each(ids)('%s: a informação nova continua ausente antes de salvar', async (id) => {
    const c = content(id);
    await harness.navigateByUrl(`/desafio/${id}`);
    for (const t of ['Pedido e cenário', 'Solução da IA', 'Evidências']) {
      await tab(t);
      for (const n of [1, 2, 3, 4]) {
        await goStep(n);
        expect(page().innerHTML).not.toContain(c.newInformation);
      }
    }
    await click(`Preencher: ${c.examples.complete.label}`);
    expect(page().innerHTML).not.toContain(c.newInformation);
    await goStep(4);
    await click('Salvar primeira decisão');
    expect(page().textContent).toContain(c.newInformation);
  });

  it.each(ids)(
    '%s: incompleto → Ajustar → nova tentativa → completo → Aprovado, com a recompensa',
    async (id) => {
      const c = content(id);
      await harness.navigateByUrl(`/desafio/${id}`);

      await answerWith(id, 'incomplete');
      expect(page().querySelector('.sim-badge')?.textContent?.trim()).toBe('Exemplo simulado');
      expect(heading()).toContain(c.examples.incomplete.result);
      expect(page().textContent).toContain(c.examples.incomplete.feedback);
      expect(page().querySelector('.reward')).toBeNull();
      expect(state.approvals()[id]).toBeUndefined();
      expect(page().textContent).not.toContain('Ver no meu perfil');

      await click('Fazer nova tentativa');
      expect(state.progress(id).saved).toBe(false);
      expect(page().querySelector<HTMLTextAreaElement>('#f-invest')?.value).toBe('');

      await answerWith(id, 'complete');
      expect(heading()).toContain(c.examples.complete.result);
      expect(page().textContent).toContain(c.examples.complete.feedback);
      const reward = page().querySelector('.reward')!;
      expect(reward.textContent).toContain(c.reward.competency);
      expect(reward.textContent).toContain(c.reward.avatarItem);
      expect(state.approvals()[id]).toEqual(c.reward);
      expect(Object.keys(state.approvals())).toEqual([id]);
      expect(page().textContent).not.toContain('Fazer nova tentativa');

      const link = Array.from(page().querySelectorAll('a')).find(
        (a) => a.textContent?.trim() === 'Ver no meu perfil',
      );
      expect(link?.getAttribute('href')).toBe('/perfil');
      link!.click();
      await stable();
      expect(TestBed.inject(Router).url).toBe('/perfil');
    },
  );

  it('os desafios não interferem uns nos outros', async () => {
    const [first, second, ...rest] = ids;
    await harness.navigateByUrl(`/desafio/${first}`);
    await click('Ver dica 1');
    await answerWith(first, 'incomplete');

    await harness.navigateByUrl(`/desafio/${second}`);
    expect(page().querySelector('#resultado-titulo')).toBeNull();
    expect(page().querySelector<HTMLTextAreaElement>('#f-invest')?.value).toBe('');
    expect(state.progress(second).hints).toBe(0);
    await click('Solução da IA');
    await answerWith(second, 'complete');

    expect(state.status(first)).toBe('incomplete');
    expect(state.progress(first).hints).toBe(1);
    expect(state.progress(first).tab).toBe('request');
    expect(state.status(second)).toBe('complete');
    expect(state.approvals()).toEqual({ [second]: content(second).reward });
    rest.forEach((id) => {
      expect(state.status(id)).toBe('none');
      expect(state.progress(id).response.invest).toBe('');
    });

    await harness.navigateByUrl(`/desafio/${first}`);
    expect(heading()).toContain(content(first).examples.incomplete.result);
    await click('Fazer nova tentativa');
    expect(state.status(second)).toBe('complete');
    expect(state.progress(second).phase).toBe('result');
  });
});
