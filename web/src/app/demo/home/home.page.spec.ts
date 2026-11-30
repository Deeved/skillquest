import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import rawContent from '../content/demo-content.json';
import rawHome from '../content/demo-home.json';
import { DemoStateService } from '../demo-state.service';
import { demoRoutes } from '../demo.routes';
import { demoHome, homeChallenge, homeOptionLabel } from '../home-content';

const text = (el: Element | null | undefined) =>
  (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

/** IntersectionObserver de teste: guarda o que é observado e deixa disparar a interseção. */
class FakeObserver {
  static last: FakeObserver | undefined;
  static created = 0;
  readonly observed = new Set<Element>();
  disconnected = false;
  constructor(private readonly callback: IntersectionObserverCallback) {
    FakeObserver.last = this;
    FakeObserver.created++;
  }
  observe(el: Element) {
    this.observed.add(el);
  }
  unobserve(el: Element) {
    this.observed.delete(el);
  }
  disconnect() {
    this.disconnected = true;
    this.observed.clear();
  }
  show(el: Element) {
    this.callback(
      [{ target: el, isIntersecting: true } as unknown as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
}

describe('HomePage', () => {
  let harness: RouterTestingHarness;
  let state: DemoStateService;
  let router: Router;
  const page = () => harness.routeNativeElement!;
  const links = (label: string) =>
    Array.from(page().querySelectorAll('a')).filter((a) => text(a) === label);
  const pauseButton = () => page().querySelector('.home-pause') as HTMLButtonElement;
  const section = (title: string) =>
    Array.from(page().querySelectorAll('section')).find(
      (s) => text(s.querySelector('h3')) === title,
    )!;

  async function open() {
    TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
    state = TestBed.inject(DemoStateService);
    router = TestBed.inject(Router);
    harness = await RouterTestingHarness.create();
  }

  async function go(url = '/') {
    await harness.navigateByUrl(url);
    await harness.fixture.whenStable();
  }

  beforeEach(() => {
    FakeObserver.last = undefined;
    FakeObserver.created = 0;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('sem entrada', () => {
    beforeEach(async () => {
      await open();
      await go('/');
    });

    it('mostra "Entrar" no topo e "Entrar na demonstração" no destaque, ambos para /entrar', () => {
      const top = links('Entrar');
      expect(top).toHaveLength(1);
      expect(top[0].closest('.home-bar')).not.toBeNull();
      expect(top[0].getAttribute('href')).toBe('/entrar');
      const hero = links('Entrar na demonstração');
      expect(hero).toHaveLength(1);
      expect(hero[0].getAttribute('href')).toBe('/entrar');
      expect(links('Ir para Meu trabalho')).toHaveLength(0);
      expect(page().textContent).not.toContain('Entrar no piloto');
    });

    it('"Entrar na demonstração" navega pelo roteador, sem recarregar e sem perder o estado', async () => {
      state.setTheme('night');
      links('Entrar na demonstração')[0].click();
      await harness.fixture.whenStable();
      expect(router.url).toBe('/entrar');
      expect(state.theme()).toBe('night');
    });

    it('informa que o conteúdo é fictício e que a avaliação é simulada', () => {
      expect(text(page())).toContain(
        'Esta é uma demonstração: o conteúdo é fictício e a avaliação é simulada.',
      );
      expect(text(page().querySelector('footer'))).toBe(
        'Use apenas dados fictícios e nenhum código da empresa.',
      );
    });

    it('não repete a marca SkillQuest, que fica só na barra global', () => {
      expect(page().textContent).not.toContain('SkillQuest');
    });

    it('tem seletor com os três temas, com aria-pressed, ligado ao tema da demonstração', async () => {
      const group = page().querySelector('[role="group"][aria-label="Tema da plataforma"]')!;
      const buttons = Array.from(group.querySelectorAll('button'));
      expect(buttons.map(text)).toEqual(['Padrão', 'Noturno', 'Alto contraste']);
      expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual([
        'true',
        'false',
        'false',
      ]);
      buttons[1].click();
      await harness.fixture.whenStable();
      expect(state.theme()).toBe('night');
      expect(document.documentElement.getAttribute('data-theme')).toBe('night');
      expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual([
        'false',
        'true',
        'false',
      ]);
      state.setTheme('high-contrast');
      await harness.fixture.whenStable();
      expect(buttons[2].getAttribute('aria-pressed')).toBe('true');
      expect(document.documentElement.getAttribute('data-theme')).toBe('high-contrast');
    });

    it('tem um único h2, no destaque, seções em h3 e passos em h4, sem saltar níveis', () => {
      const headings = Array.from(page().querySelectorAll('h1, h2, h3, h4, h5, h6'));
      expect(page().querySelectorAll('h1')).toHaveLength(0);
      const h2 = page().querySelectorAll('h2');
      expect(h2).toHaveLength(1);
      expect(text(h2[0])).toBe('Suba de nível na prática');
      expect(headings[0]).toBe(h2[0]);
      let previous = 1;
      for (const h of headings) {
        const level = Number(h.tagName[1]);
        expect(level - previous).toBeLessThanOrEqual(1);
        previous = level;
      }
      expect(
        Array.from(page().querySelectorAll('section > h3, .home-ai-title > h3')).map(text),
      ).toEqual([
        'Do desafio à competência',
        'Trilhas do lançamento',
        'Uso de IA',
        'Seu ritmo, sem ranking individual',
      ]);
      expect(Array.from(page().querySelectorAll('h4')).map(text)).toEqual([
        '1. Pegue o desafio',
        '2. Avalie a solução',
        '3. Receba a revisão',
        '4. Registre a competência',
      ]);
    });

    it('cada seção do piloto tem o aviso em texto logo depois do título', () => {
      const expected: [string, string][] = [
        [
          'Do desafio à competência',
          'Previsto para o piloto. Nesta demonstração não há calendário, revisão real nem contestação: o retorno é um exemplo simulado.',
        ],
        [
          'Trilhas do lançamento',
          'Previsto para o piloto: 3 desafios por trilha. Esta demonstração tem um desafio fictício em cada.',
        ],
        ['Uso de IA', 'Previsto para o piloto; não está nesta demonstração.'],
      ];
      for (const [title, notice] of expected) {
        const heading = Array.from(page().querySelectorAll('h3')).find((h) => text(h) === title)!;
        const block = heading.parentElement!.matches('section') ? heading : heading.parentElement!;
        const next = block.nextElementSibling!;
        expect(next.classList).toContain('home-plan');
        expect(text(next)).toBe(notice);
      }
    });

    it('"Seu ritmo" não tem aviso de seção, e o aviso fica só no item de entregas atrasadas', () => {
      const s = section('Seu ritmo, sem ranking individual');
      expect(s.querySelector('h3')!.nextElementSibling!.classList).not.toContain('home-plan');
      const items = Array.from(s.querySelectorAll('li')).map(text);
      expect(items).toEqual([
        'Não há ranking individual, nem no piloto nem nesta demonstração.',
        'Pedir dica não reduz a recompensa, no piloto e também nesta demonstração.',
        'Entregas atrasadas são aceitas até o fim. Previsto para o piloto; não está nesta demonstração.',
      ]);
      expect(s.querySelectorAll('.home-plan')).toHaveLength(1);
      expect(s.querySelectorAll('li')[2].querySelector('.home-plan')).not.toBeNull();
    });

    it('lista as cinco trilhas com papel, tecnologia e caso vindos do conteúdo, sem prometer outros desafios', () => {
      const rows = Array.from(section('Trilhas do lançamento').querySelectorAll('li'));
      expect(rows).toHaveLength(rawContent.challenges.length);
      rawContent.challenges.forEach((c, i) => {
        expect(text(rows[i])).toContain(c.role);
        expect(text(rows[i])).toContain(c.track.technology);
        expect(text(rows[i])).toContain(`Caso de exemplo: ${c.title}`);
        expect(text(rows[i])).toContain('Único desafio desta trilha na demonstração.');
      });
      expect(page().textContent).not.toContain('em definição');
    });

    it('a parte animada fica fora da leitura de tela, e a versão em texto está completa', () => {
      const anim = page().querySelector('.home-example-anim')!;
      expect(anim.getAttribute('aria-hidden')).toBe('true');
      const alt = page().querySelector('.home-example-text')!;
      expect(alt.closest('[aria-hidden="true"]')).toBeNull();
      const c = homeChallenge()!;
      const items = Array.from(alt.querySelectorAll('li')).map(text);
      expect(items).toHaveLength(rawContent.steps.length);
      rawContent.steps.forEach((s, i) => expect(items[i]).toBe(`${s.name}: ${rawHome.text[i]}`));
      const summary = text(alt.querySelector('p'));
      expect(summary).toContain('Exemplo simulado:');
      expect(summary).toContain(c.examples.complete.result);
      expect(summary).toContain(c.reward.competency);
      expect(summary).toContain(c.reward.avatarItem);
      expect(text(page().querySelector('.home-example-head'))).toContain(
        `Cenário fictício: ${c.title}`,
      );
    });

    it('o resultado animado é identificado como "Exemplo simulado" e usa competência e item do conteúdo', () => {
      const c = homeChallenge()!;
      const scenes = page().querySelectorAll('.home-scene');
      expect(scenes).toHaveLength(rawContent.steps.length + 1);
      const result = scenes[scenes.length - 1];
      expect(text(result.querySelector('.home-sim'))).toBe('Exemplo simulado');
      expect(text(result)).toContain(c.examples.complete.result);
      expect(text(result)).toContain(c.reward.competency);
      expect(text(result)).toContain(c.reward.avatarItem);
      expect(text(result)).not.toContain('Depois da revisão');
    });

    it('pausa e retoma pelo estado da demonstração, sem aria-pressed no botão', async () => {
      const root = page().querySelector('.home-page')!;
      expect(text(pauseButton())).toBe('Pausar animação');
      expect(pauseButton().hasAttribute('aria-pressed')).toBe(false);
      expect(pauseButton().getAttribute('type')).toBe('button');
      expect(root.getAttribute('data-paused')).toBe('false');
      pauseButton().click();
      await harness.fixture.whenStable();
      expect(state.animationsPaused()).toBe(true);
      expect(text(pauseButton())).toBe('Retomar animação');
      expect(pauseButton().hasAttribute('aria-pressed')).toBe(false);
      expect(root.getAttribute('data-paused')).toBe('true');
      pauseButton().click();
      await harness.fixture.whenStable();
      expect(state.animationsPaused()).toBe(false);
      expect(text(pauseButton())).toBe('Pausar animação');
      expect(root.getAttribute('data-paused')).toBe('false');
    });

    it('"Pular para o conteúdo" leva o foco ao conteúdo principal sem navegar', () => {
      const skip = links('Pular para o conteúdo')[0];
      expect(page().querySelector('a, button')).toBe(skip);
      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      skip.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(page().querySelector('main#inicio'));
      expect(router.url).toBe('/');
    });

    it('sem IntersectionObserver, nenhuma seção é marcada para animar e todo o conteúdo está no DOM', () => {
      const sections = page().querySelectorAll('[data-revela]');
      expect(sections).toHaveLength(4);
      sections.forEach((s) => {
        expect(s.hasAttribute('data-viu')).toBe(false);
        expect(s.hasAttribute('hidden')).toBe(false);
      });
      expect(page().querySelectorAll('[hidden]')).toHaveLength(0);
    });
  });

  describe('com entrada', () => {
    beforeEach(async () => {
      await open();
      state.signIn();
      await go('/');
    });

    it('os dois botões viram "Ir para Meu trabalho", para /meu-trabalho', () => {
      const go = links('Ir para Meu trabalho');
      expect(go).toHaveLength(2);
      expect(go[0].closest('.home-bar')).not.toBeNull();
      go.forEach((a) => expect(a.getAttribute('href')).toBe('/meu-trabalho'));
      expect(links('Entrar')).toHaveLength(0);
      expect(links('Entrar na demonstração')).toHaveLength(0);
    });

    it('"Ir para Meu trabalho" navega pelo roteador e mantém a entrada', async () => {
      links('Ir para Meu trabalho')[1].click();
      await harness.fixture.whenStable();
      expect(router.url).toBe('/meu-trabalho');
      expect(state.signedIn()).toBe(true);
    });
  });

  describe('com a pausa já ligada ao abrir (por exemplo, pausada em Trilhas)', () => {
    it('abre parada, com a parte animada na tela e "Retomar animação"; retomar volta a animar', async () => {
      vi.stubGlobal('IntersectionObserver', FakeObserver);
      await open();
      state.signIn();
      await go('/trilhas');
      (harness.routeNativeElement!.querySelector('.pause') as HTMLButtonElement).click();
      await harness.fixture.whenStable();
      expect(state.animationsPaused()).toBe(true);

      await go('/');
      const root = page().querySelector('.home-page')!;
      expect(root.getAttribute('data-paused')).toBe('true');
      expect(text(pauseButton())).toBe('Retomar animação');
      // Parada, a parte animada continua na tela, fora da leitura de tela, começando pela primeira
      // cena; a versão em texto continua completa, só para a leitura de tela.
      const anim = page().querySelector('.home-example-anim')!;
      expect(anim).not.toBeNull();
      expect(anim.getAttribute('aria-hidden')).toBe('true');
      expect(text(anim.querySelector('.home-scene .home-scene-title'))).toBe(
        rawContent.steps[0].name,
      );
      const alt = page().querySelector('.home-example-text')!;
      expect(alt.closest('[aria-hidden="true"]')).toBeNull();
      expect(alt.querySelectorAll('li')).toHaveLength(rawContent.steps.length);
      // As seções não animam: nada é observado nem marcado.
      expect(FakeObserver.created).toBe(0);
      expect(page().querySelectorAll('[data-viu]')).toHaveLength(0);

      pauseButton().click();
      await harness.fixture.whenStable();
      expect(root.getAttribute('data-paused')).toBe('false');
      expect(text(pauseButton())).toBe('Pausar animação');
      expect(state.animationsPaused()).toBe(false);
      // O mesmo elemento continua: a animação não é recriada.
      expect(page().querySelector('.home-example-anim')).toBe(anim);
    });
  });

  describe('pausar no meio da animação', () => {
    it('congela a cena: a parte animada e as cenas continuam as mesmas e na tela, e retomar não as recria', async () => {
      await open();
      await go('/');
      const anim = page().querySelector('.home-example-anim')!;
      const scenes = Array.from(page().querySelectorAll('.home-scene'));
      pauseButton().click();
      await harness.fixture.whenStable();
      expect(page().querySelector('.home-page')!.getAttribute('data-paused')).toBe('true');
      expect(page().querySelector('.home-example-anim')).toBe(anim);
      expect(Array.from(page().querySelectorAll('.home-scene'))).toEqual(scenes);
      expect(anim.getAttribute('aria-hidden')).toBe('true');
      expect(anim.hasAttribute('hidden')).toBe(false);
      expect(
        page().querySelector('.home-example-text')!.closest('[aria-hidden="true"]'),
      ).toBeNull();
      pauseButton().click();
      await harness.fixture.whenStable();
      expect(page().querySelector('.home-example-anim')).toBe(anim);
      expect(Array.from(page().querySelectorAll('.home-scene'))).toEqual(scenes);
    });
  });

  describe('animação das seções', () => {
    it('marca cada seção uma vez ao aparecer e deixa de observá-la', async () => {
      vi.stubGlobal('IntersectionObserver', FakeObserver);
      vi.stubGlobal('matchMedia', () => ({ matches: false }));
      await open();
      await go('/');
      const io = FakeObserver.last!;
      const sections = Array.from(page().querySelectorAll('[data-revela]'));
      expect(io.observed.size).toBe(4);
      io.show(sections[0]);
      expect(sections[0].hasAttribute('data-viu')).toBe(true);
      expect(io.observed.has(sections[0])).toBe(false);
      expect(sections[1].hasAttribute('data-viu')).toBe(false);
    });

    it('pausar encerra as animações de entrada em curso e não começa outras', async () => {
      vi.stubGlobal('IntersectionObserver', FakeObserver);
      vi.stubGlobal('matchMedia', () => ({ matches: false }));
      await open();
      await go('/');
      const io = FakeObserver.last!;
      const sections = Array.from(page().querySelectorAll('[data-revela]'));
      io.show(sections[0]);
      pauseButton().click();
      await harness.fixture.whenStable();
      expect(io.disconnected).toBe(true);
      sections.forEach((s) => expect(s.hasAttribute('data-fim')).toBe(true));
      pauseButton().click();
      await harness.fixture.whenStable();
      expect(FakeObserver.created).toBe(1);
    });

    it('com movimento reduzido, nada é observado', async () => {
      vi.stubGlobal('IntersectionObserver', FakeObserver);
      vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') }));
      await open();
      await go('/');
      expect(FakeObserver.created).toBe(0);
      expect(page().querySelectorAll('[data-viu]')).toHaveLength(0);
    });
  });

  describe('conteúdo do exemplo', () => {
    it('vem de content/: o desafio existe, há uma cena e uma linha por etapa e as opções existem', () => {
      expect(homeChallenge()?.id).toBe(rawHome.challengeId);
      expect(rawHome.scenes).toHaveLength(rawContent.steps.length);
      expect(rawHome.text).toHaveLength(rawContent.steps.length);
      for (const scene of demoHome.scenes) {
        for (const block of scene.blocks) {
          expect(['plain', 'warn', 'choice']).toContain(block.tone);
          if (block.tone === 'choice') expect(homeOptionLabel(block.option)).not.toBe('');
        }
      }
    });
  });
});
