import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { INITIAL_AVATAR } from '../avatar/avatar-parts';
import rawContent from '../content/demo-content.json';
import { DEMO_ACCOUNT, DemoStateService } from '../demo-state.service';
import { demoRoutes } from '../demo.routes';

// Textos de desafio, competências e itens vêm de content/; nada é copiado aqui.
const ids = rawContent.challenges.map((c) => c.id);
const content = (id: string) => rawContent.challenges.find((c) => c.id === id)!;

describe('ProfilePage', () => {
  let harness: RouterTestingHarness;
  let state: DemoStateService;
  let router: Router;

  const page = () => harness.routeNativeElement!;
  const text = () => page().textContent ?? '';
  const stable = () => harness.fixture.whenStable();
  const button = (label: string) =>
    Array.from(page().querySelectorAll('button')).find((b) => b.textContent?.trim() === label);
  const click = async (label: string) => {
    const b = button(label);
    if (!b) throw new Error(`Botão não encontrado: ${label}`);
    b.click();
    await stable();
  };
  const tracks = () => Array.from(page().querySelectorAll('.skill-map > li'));
  const items = () =>
    Array.from(page().querySelectorAll('.avatar-items li')).map((li) => li.textContent?.trim());

  /** Aprova um desafio pelo serviço, com o exemplo completo. */
  const approve = (id: string) => {
    state.fillExample(id, 'complete');
    state.saveDecision(id);
    state.submit(id);
  };
  const open = async () => {
    await harness.navigateByUrl('/trilhas');
    await harness.navigateByUrl('/perfil');
  };
  const expectTracks = (approved: readonly string[]) => {
    expect(tracks()).toHaveLength(ids.length);
    ids.forEach((id, i) => {
      const li = tracks()[i];
      expect(li.querySelector('h4')?.textContent?.trim()).toBe(content(id).role);
      const competencies = Array.from(li.querySelectorAll('.competencies li')).map((x) =>
        x.textContent?.trim(),
      );
      if (approved.includes(id)) {
        expect(competencies).toEqual([content(id).reward.competency]);
        expect(li.textContent).not.toContain('Nenhuma competência registrada ainda');
      } else {
        expect(competencies).toEqual([]);
        expect(li.textContent).toContain('Nenhuma competência registrada ainda');
      }
    });
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
    state = TestBed.inject(DemoStateService);
    router = TestBed.inject(Router);
    state.signIn();
    harness = await RouterTestingHarness.create('/perfil');
  });

  it('mostra o título, a conta fictícia e quem vê o perfil', () => {
    expect(page().querySelector('h2')?.textContent?.trim()).toBe('Meu perfil');
    expect(text()).toContain(DEMO_ACCOUNT.name);
    expect(text()).toContain('Somente você vê seu perfil.');
  });

  it('perfil vazio: as cinco trilhas sem competência e nenhum item liberado', () => {
    expectTracks([]);
    expect(items()).toEqual([]);
    expect(text()).toContain('Nenhum item de avatar liberado ainda.');
  });

  it('perfil parcial: só as trilhas aprovadas têm competência e item', async () => {
    const approved = [ids[3], ids[1]];
    approved.forEach(approve);
    // Um "Ajustar" não registra nada.
    state.fillExample(ids[0], 'incomplete');
    state.saveDecision(ids[0]);
    state.submit(ids[0]);
    await open();
    expectTracks(approved);
    // Na ordem do conteúdo, não na ordem das aprovações.
    expect(items()).toEqual([ids[1], ids[3]].map((id) => content(id).reward.avatarItem));
    expect(text()).not.toContain('Nenhum item de avatar liberado ainda.');
  });

  it('perfil completo: as cinco competências e os cinco itens', async () => {
    ids.forEach(approve);
    await open();
    expectTracks(ids);
    expect(items()).toEqual(ids.map((id) => content(id).reward.avatarItem));
  });

  it('sem datas, ranking, pontos nem campos de edição', async () => {
    ids.forEach(approve);
    await open();
    expect(text()).not.toMatch(/\d{2}\/\d{2}\/\d{4}|ranking|pontos|posição/i);
    expect(page().querySelector('input, textarea, select')).toBeNull();
    expect(text()).not.toMatch(/personalizar/i);
  });

  it('mostra o avatar salvo na área de itens, com link para o editor', async () => {
    const section = () => page().querySelector('section[aria-labelledby="itens-titulo"]')!;
    const drawing = () => section().querySelector('svg[role="img"]');
    expect(drawing()?.getAttribute('aria-label')).toBe('Avatar sem itens');
    // O avatar é o único desenho da página.
    expect(page().querySelectorAll('.page-body svg')).toHaveLength(1);
    const link = section().querySelector('a');
    expect(link?.textContent?.trim()).toBe('Editar avatar');
    expect(link?.getAttribute('href')).toBe('/avatar');

    approve(ids[0]);
    approve(ids[3]);
    expect(state.saveAvatar({ ...state.avatar(), items: [ids[3], ids[0]] })).toBe('saved');
    await open();
    const names = [ids[0], ids[3]].map((id) => content(id).reward.avatarItem);
    expect(drawing()?.getAttribute('aria-label')).toBe(`Avatar com ${names[0]} e ${names[1]}`);

    section().querySelector('a')!.click();
    await stable();
    expect(router.url).toBe('/avatar');
  });

  describe('reiniciar', () => {
    const fillEverything = async () => {
      approve(ids[0]);
      state.fillExample(ids[1], 'incomplete');
      state.saveDecision(ids[1]);
      state.submit(ids[1]);
      state.retry(ids[1]);
      state.revealHint(ids[2]);
      state.selectTab(ids[2], 'evidence');
      state.setText(ids[3], 'invest', 'Anotação.');
      state.fillExample(ids[4], 'complete');
      state.saveDecision(ids[4]);
      state.selectTrack(ids[3]);
      state.toggleAnimations();
      state.setTheme('night');
      expect(
        state.saveAvatar({ ...state.avatar(), kind: 'robot', outfit: 'wine', items: [ids[0]] }),
      ).toBe('saved');
      await open();
    };

    it('fica num quadro de controle da demonstração e pede confirmação na tela', async () => {
      const confirmSpy = vi.spyOn(window, 'confirm');
      const section = page().querySelector('section[aria-labelledby="controle-titulo"]');
      expect(section?.querySelector('h3')?.textContent?.trim()).toBe('Controle da demonstração');
      await click('Reiniciar demonstração');
      expect(button('Reiniciar demonstração')).toBeUndefined();
      expect(button('Confirmar reinício')).toBeDefined();
      expect(button('Cancelar')).toBeDefined();
      expect(document.activeElement?.id).toBe('reiniciar-confirmacao');
      expect(document.activeElement?.textContent).toContain(
        'volta ao tema Padrão e ao avatar inicial e bloqueia de novo os itens de avatar',
      );
      expect(confirmSpy).not.toHaveBeenCalled();
      confirmSpy.mockRestore();
    });

    it('cancelar não apaga nada, mantém o tema e devolve o foco ao botão', async () => {
      await fillEverything();
      const before = {
        approvals: state.approvals(),
        progress: ids.map((id) => state.progress(id)),
      };
      await click('Reiniciar demonstração');
      await click('Cancelar');
      expect(button('Confirmar reinício')).toBeUndefined();
      expect(document.activeElement).toBe(button('Reiniciar demonstração'));
      expect(state.approvals()).toBe(before.approvals);
      expect(ids.map((id) => state.progress(id))).toEqual(before.progress);
      expect(state.selectedTrack()).toBe(ids[3]);
      expect(state.animationsPaused()).toBe(true);
      expect(state.theme()).toBe('night');
      expect(document.documentElement.getAttribute('data-theme')).toBe('night');
      expect(state.avatar()).toEqual({
        ...INITIAL_AVATAR,
        kind: 'robot',
        outfit: 'wine',
        items: [ids[0]],
      });
      expect(state.unlockedItems()).toEqual([ids[0]]);
      expect(router.url).toBe('/perfil');
      expectTracks([ids[0]]);
    });

    it('confirmar apaga tudo, volta ao tema Padrão, mantém a entrada e vai para Meu trabalho com foco no título', async () => {
      await fillEverything();
      await click('Reiniciar demonstração');
      await click('Confirmar reinício');
      await stable();

      expect(router.url).toBe('/meu-trabalho');
      const title = document.getElementById('meu-trabalho-titulo');
      expect(title?.textContent?.trim()).toBe('Meu trabalho');
      expect(document.activeElement).toBe(title);

      expect(state.signedIn()).toBe(true);
      expect(state.approvals()).toEqual({});
      expect(state.selectedTrack()).toBe(ids[0]);
      expect(state.animationsPaused()).toBe(false);
      expect(state.theme()).toBe('default');
      expect(document.documentElement.getAttribute('data-theme')).toBe('default');
      expect(state.avatar()).toEqual(INITIAL_AVATAR);
      expect(state.unlockedItems()).toEqual([]);
      expect(page().querySelector('svg[role="img"]')?.getAttribute('aria-label')).toBe(
        'Avatar sem itens',
      );
      ids.forEach((id) => {
        expect(state.status(id)).toBe('none');
        const p = state.progress(id);
        expect(p).toEqual(state.progress('nao-existe'));
        expect(p.hints).toBe(0);
        expect(p.tab).toBe('request');
        expect(p.lastResult).toBeNull();
      });
      Array.from(page().querySelectorAll('.challenge-card .chip')).forEach((chip) =>
        expect(chip.textContent?.trim()).toBe('Nenhuma entrega ainda'),
      );

      // Nenhum componente guarda estado: o desafio e o perfil reabrem do começo.
      await harness.navigateByUrl(`/desafio/${ids[4]}`);
      expect(page().querySelector('#resultado-titulo')).toBeNull();
      expect(page().querySelector('[role="alert"]')?.textContent?.trim()).toBe('');
      expect(page().querySelector('#etapa-titulo')?.textContent).toContain('1.');
      expect(page().querySelector<HTMLTextAreaElement>('#f-invest')?.value).toBe('');
      expect(page().innerHTML).not.toContain(content(ids[4]).newInformation);
      await harness.navigateByUrl('/perfil');
      expectTracks([]);
      expect(button('Reiniciar demonstração')).toBeDefined();
      expect(button('Confirmar reinício')).toBeUndefined();
    });
  });
});
