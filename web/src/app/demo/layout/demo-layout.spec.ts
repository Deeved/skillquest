import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { DemoStateService } from '../demo-state.service';
import { demoRoutes } from '../demo.routes';

describe('DemoLayout', () => {
  let harness: RouterTestingHarness;
  let state: DemoStateService;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
    state = TestBed.inject(DemoStateService);
    state.signIn();
    harness = await RouterTestingHarness.create('/meu-trabalho');
  });

  function nav(): HTMLElement {
    return harness.routeNativeElement!.ownerDocument.querySelector(
      'nav[aria-label="Principal"]',
    ) as HTMLElement;
  }

  it('mostra no menu só o que funciona', () => {
    const items = Array.from(nav().querySelectorAll('a, button')).map((el) =>
      el.textContent?.trim(),
    );
    // T-19: Perfil passou para o grupo Configurações, antes de Avatar e Tema.
    expect(items).toEqual([
      'Meu trabalho',
      'Trilhas',
      'Configurações',
      'Perfil',
      'Avatar',
      'Tema',
      'Sair',
    ]);
  });

  it('marca a tela atual no menu', () => {
    const current = nav().querySelector('[aria-current="page"]');
    expect(current?.textContent?.trim()).toBe('Meu trabalho');
  });

  it('marca Perfil no menu quando está no perfil', async () => {
    await harness.navigateByUrl('/perfil');
    const current = nav().querySelector('[aria-current="page"]');
    expect(current?.textContent?.trim()).toBe('Perfil');
    expect(current?.getAttribute('href')).toBe('/perfil');
  });

  describe('grupo Configurações', () => {
    const toggle = () =>
      Array.from(nav().querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'Configurações',
      )!;
    const group = () => nav().querySelector('#menu-configuracoes') as HTMLElement;
    const links = () => Array.from(group().querySelectorAll('a'));
    // T-19: Perfil é o primeiro link do grupo; Avatar e Tema passam a ser o segundo e o terceiro.
    const profileLink = () => links()[0];
    const avatarLink = () => links()[1];
    const themeLink = () => links()[2];

    it('contém Perfil, Avatar e Tema, nessa ordem', () => {
      expect(links().map((a) => [a.textContent?.trim(), a.getAttribute('href')])).toEqual([
        ['Perfil', '/perfil'],
        ['Avatar', '/avatar'],
        ['Tema', '/tema'],
      ]);
      links().forEach((a) =>
        expect(a.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true'),
      );
    });

    it('fica aberto e marca Perfil quando a tela atual é a do perfil', async () => {
      await harness.navigateByUrl('/perfil');
      expect(toggle().getAttribute('aria-expanded')).toBe('true');
      expect(group().hidden).toBe(false);
      expect(nav().querySelector('[aria-current="page"]')).toBe(profileLink());
    });

    it('abre já na primeira carga quando a entrada é pela tela do perfil', async () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
      TestBed.inject(DemoStateService).signIn();
      harness = await RouterTestingHarness.create('/perfil');
      expect(toggle().getAttribute('aria-expanded')).toBe('true');
      expect(group().hidden).toBe(false);
      expect(nav().querySelector('[aria-current="page"]')).toBe(profileLink());
    });

    it('fora do grupo, Perfil fica no grupo fechado; aberto o grupo, o link leva ao perfil', async () => {
      await harness.navigateByUrl('/trilhas');
      expect(group().hidden).toBe(true);
      expect(profileLink().closest('[hidden]')).toBe(group());
      toggle().click();
      await harness.fixture.whenStable();
      profileLink().click();
      await harness.fixture.whenStable();
      expect(TestBed.inject(Router).url).toBe('/perfil');
      expect(group().hidden).toBe(false);
      expect(profileLink().getAttribute('aria-current')).toBe('page');
    });

    it('fica aberto e marca Avatar quando a tela atual é a do avatar', async () => {
      await harness.navigateByUrl('/avatar');
      expect(toggle().getAttribute('aria-expanded')).toBe('true');
      expect(group().hidden).toBe(false);
      expect(nav().querySelector('[aria-current="page"]')).toBe(avatarLink());
    });

    it('abre já na primeira carga quando a entrada é pela tela do avatar', async () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
      TestBed.inject(DemoStateService).signIn();
      harness = await RouterTestingHarness.create('/avatar');
      expect(toggle().getAttribute('aria-expanded')).toBe('true');
      expect(group().hidden).toBe(false);
    });

    it('é um botão que controla a lista, com ícones decorativos', () => {
      expect(toggle().getAttribute('type')).toBe('button');
      expect(toggle().getAttribute('aria-controls')).toBe('menu-configuracoes');
      expect(toggle().querySelectorAll('svg')).toHaveLength(2);
      toggle()
        .querySelectorAll('svg')
        .forEach((svg) => expect(svg.getAttribute('aria-hidden')).toBe('true'));
      expect(themeLink().querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
      expect(themeLink().textContent?.trim()).toBe('Tema');
      expect(themeLink().getAttribute('href')).toBe('/tema');
    });

    it('começa fechado fora das telas dele e abre e fecha pelo botão', async () => {
      expect(toggle().getAttribute('aria-expanded')).toBe('false');
      expect(group().hidden).toBe(true);
      toggle().click();
      await harness.fixture.whenStable();
      expect(toggle().getAttribute('aria-expanded')).toBe('true');
      expect(group().hidden).toBe(false);
      toggle().click();
      await harness.fixture.whenStable();
      expect(toggle().getAttribute('aria-expanded')).toBe('false');
      expect(group().hidden).toBe(true);
    });

    it('funciona por teclado: o botão nativo recebe foco e é acionado', async () => {
      toggle().focus();
      expect(document.activeElement).toBe(toggle());
      // Enter e Espaço num <button> nativo disparam click; o teste simula esse click.
      toggle().dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
      await harness.fixture.whenStable();
      expect(toggle().getAttribute('aria-expanded')).toBe('true');
      expect(themeLink().tabIndex).toBe(0);
    });

    it('fica aberto e marca Tema quando a tela atual é a de tema', async () => {
      await harness.navigateByUrl('/tema');
      expect(toggle().getAttribute('aria-expanded')).toBe('true');
      expect(group().hidden).toBe(false);
      const current = nav().querySelector('[aria-current="page"]');
      expect(current).toBe(themeLink());
      // Pode ser fechado, e volta a abrir ao chegar de novo na tela.
      toggle().click();
      await harness.fixture.whenStable();
      expect(group().hidden).toBe(true);
      // T-19: /perfil agora é do grupo; a tela fora dele usada aqui passa a ser Meu trabalho.
      await harness.navigateByUrl('/meu-trabalho');
      expect(group().hidden).toBe(true);
      await harness.navigateByUrl('/tema');
      expect(group().hidden).toBe(false);
    });

    it('abre já na primeira carga quando a entrada é pela tela de tema', async () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
      TestBed.inject(DemoStateService).signIn();
      harness = await RouterTestingHarness.create('/tema');
      expect(toggle().getAttribute('aria-expanded')).toBe('true');
      expect(group().hidden).toBe(false);
    });
  });

  it('não repete a marca SkillQuest no menu', () => {
    expect(nav().textContent).not.toContain('SkillQuest');
  });

  it('tem link para pular ao conteúdo', () => {
    const doc = harness.routeNativeElement!.ownerDocument;
    const skip = doc.querySelector('a.skip-link');
    expect(skip?.getAttribute('href')).toBe('#conteudo');
    expect(doc.getElementById('conteudo')).not.toBeNull();
  });

  it('o link para pular ao conteúdo foca o conteúdo sem navegar nem recarregar', async () => {
    const doc = harness.routeNativeElement!.ownerDocument;
    const router = TestBed.inject(Router);
    const skip = doc.querySelector('a.skip-link') as HTMLAnchorElement;
    const main = doc.getElementById('conteudo') as HTMLElement;
    const urlBefore = router.url;
    const hrefBefore = doc.location.href;

    const click = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    skip.dispatchEvent(click);
    await harness.fixture.whenStable();

    expect(click.defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(main);
    expect(router.url).toBe(urlBefore);
    expect(doc.location.href).toBe(hrefBefore);
    expect(state.signedIn()).toBe(true);
  });

  it('Sair encerra a entrada e volta à entrada', async () => {
    const button = Array.from(nav().querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Sair',
    )!;
    button.click();
    await harness.fixture.whenStable();
    expect(state.signedIn()).toBe(false);
    expect(TestBed.inject(Router).url).toBe('/entrar');
  });
});
