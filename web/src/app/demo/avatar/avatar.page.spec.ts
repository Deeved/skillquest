import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import rawContent from '../content/demo-content.json';
import { DemoStateService } from '../demo-state.service';
import { demoRoutes } from '../demo.routes';
import {
  AVATAR_EYES,
  AVATAR_HAIRS,
  AVATAR_HAIR_COLORS,
  AVATAR_OUTFITS,
  AVATAR_SKINS,
  INITIAL_AVATAR,
} from './avatar-parts';
import { AvatarPage } from './avatar.page';

// Nomes dos itens e títulos dos desafios vêm de content/; nada é copiado aqui.
const ids = rawContent.challenges.map((c) => c.id);
const itemName = (id: string) => rawContent.challenges.find((c) => c.id === id)!.reward.avatarItem;
const title = (id: string) => rawContent.challenges.find((c) => c.id === id)!.title;

describe('AvatarPage', () => {
  let harness: RouterTestingHarness;
  let state: DemoStateService;
  let router: Router;

  const page = () => harness.routeNativeElement!;
  const stable = () => harness.fixture.whenStable();
  const buttons = (root: ParentNode = page()) =>
    Array.from(root.querySelectorAll<HTMLButtonElement>('button'));
  const button = (label: string) =>
    buttons().find((b) => b.textContent?.replace(/\s+/g, ' ').trim() === label);
  const click = async (label: string) => {
    const b = button(label) ?? buttons().find((x) => x.getAttribute('aria-label') === label);
    if (!b) throw new Error(`Botão não encontrado: ${label}`);
    b.click();
    await stable();
  };
  const group = (titleId: string) =>
    page().querySelector(`[role="group"][aria-labelledby="${titleId}"]`) as HTMLElement;
  const heading = (titleId: string) => page().querySelector(`#${titleId}`)?.textContent?.trim();
  const pressed = (titleId: string) =>
    buttons(group(titleId))
      .filter((b) => b.getAttribute('aria-pressed') === 'true')
      .map((b) => b.getAttribute('aria-label') ?? b.textContent?.trim());
  const preview = () =>
    page().querySelector('.avatar-preview svg[role="img"]')?.getAttribute('aria-label');
  const status = () => page().querySelector('[role="status"]')?.textContent?.trim();
  const unsaved = () => page().textContent?.includes('Há mudanças não salvas.');
  const itemRows = () => Array.from(page().querySelectorAll('.avatar-item'));
  const approve = (id: string) => {
    state.fillExample(id, 'complete');
    state.saveDecision(id);
    state.submit(id);
  };
  const reopen = async () => {
    await harness.navigateByUrl('/trilhas');
    await harness.navigateByUrl('/avatar');
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
    state = TestBed.inject(DemoStateService);
    router = TestBed.inject(Router);
    state.signIn();
    harness = await RouterTestingHarness.create('/avatar');
  });

  afterEach(() => vi.restoreAllMocks());

  it('mostra o título, o texto sobre os itens e o aviso de que o editor completo vem depois', () => {
    expect(page().querySelector('h2')?.textContent?.trim()).toBe('Seu avatar');
    expect(page().textContent).toContain('Os itens são apenas visuais.');
    expect(page().querySelector('.later-notice')?.textContent?.trim()).toBe(
      'Este editor completo está previsto para depois da primeira versão.',
    );
    expect(page().textContent).not.toMatch(/Pular por enquanto|exemplos/);
  });

  it('oferece as opções da referência, com o avatar inicial marcado', () => {
    expect(buttons(group('avatar-cabelo')).map((b) => b.textContent?.trim())).toEqual(
      AVATAR_HAIRS.map((h) => h.label),
    );
    expect(buttons(group('avatar-cabelo'))).toHaveLength(14);
    const swatchLabels = (id: string) =>
      buttons(group(id)).map((b) => [b.getAttribute('aria-label'), b.getAttribute('title')]);
    expect(swatchLabels('avatar-cor-cabelo')).toEqual(
      AVATAR_HAIR_COLORS.map((o) => [o.label, o.label]),
    );
    expect(swatchLabels('avatar-pele')).toEqual(AVATAR_SKINS.map((o) => [o.label, o.label]));
    expect(swatchLabels('avatar-olhos')).toEqual(AVATAR_EYES.map((o) => [o.label, o.label]));
    expect(swatchLabels('avatar-roupa')).toEqual(AVATAR_OUTFITS.map((o) => [o.label, o.label]));
    const labels = (id: string) => buttons(group(id)).map((b) => b.textContent?.trim());
    expect(labels('avatar-tipo')).toEqual(['Pessoa', 'Robô']);
    expect(labels('avatar-expressao')).toEqual(['Sorriso', 'Sorriso aberto', 'Neutro']);
    expect(labels('avatar-acessorio')).toEqual(['Nenhum', 'Óculos', 'Aparelho auditivo']);

    expect(heading('avatar-cabelo')).toBe('Cabelo: Curto');
    expect(pressed('avatar-cabelo')).toEqual(['Curto']);
    expect(heading('avatar-cor-cabelo')).toBe('Cor do cabelo: Castanho escuro');
    expect(heading('avatar-pele')).toBe('Tom de pele: Tom 3');
    expect(heading('avatar-olhos')).toBe('Cor dos olhos: Castanho escuro');
    expect(heading('avatar-roupa')).toBe('Cor da roupa: Índigo');
    expect(pressed('avatar-tipo')).toEqual(['Pessoa']);
    expect(pressed('avatar-expressao')).toEqual(['Sorriso']);
    expect(pressed('avatar-acessorio')).toEqual(['Nenhum']);
  });

  it('todas as escolhas de rótulo fixo usam aria-pressed e são botões nativos', () => {
    const choices = buttons(page().querySelector('.avatar-options')!).filter(
      (b) => !b.closest('.avatar-item') && b.textContent?.trim() !== 'Salvar avatar',
    );
    expect(choices).toHaveLength(14 + 8 + 6 + 6 + 5 + 2 + 3 + 3);
    choices.forEach((b) => {
      expect(b.getAttribute('type')).toBe('button');
      expect(['true', 'false']).toContain(b.getAttribute('aria-pressed'));
      expect(b.disabled).toBe(false);
      expect(b.tabIndex).toBe(0);
    });
    // Sortear, modelo pronto e salvar não são escolhas.
    for (const label of ['Sortear', 'Usar modelo pronto', 'Salvar avatar']) {
      expect(button(label)?.hasAttribute('aria-pressed')).toBe(false);
    }
  });

  it('escolher uma opção muda o título do grupo e a marca de seleção, além da cor', async () => {
    await click('Tom 5');
    expect(heading('avatar-pele')).toBe('Tom de pele: Tom 5');
    expect(pressed('avatar-pele')).toEqual(['Tom 5']);
    const chosen = buttons(group('avatar-pele')).find(
      (b) => b.getAttribute('aria-label') === 'Tom 5',
    )!;
    expect(chosen.querySelector('.swatch-mark')?.getAttribute('aria-hidden')).toBe('true');
    await click('Sorriso aberto');
    expect(pressed('avatar-expressao')).toEqual(['Sorriso aberto']);
    await click('Aparelho auditivo');
    expect(pressed('avatar-acessorio')).toEqual(['Aparelho auditivo']);
    await click('Tranças');
    expect(heading('avatar-cabelo')).toBe('Cabelo: Tranças');
    expect(pressed('avatar-cabelo')).toEqual(['Tranças']);
  });

  it('no Robô avisa que cabelo e pele não aparecem; escolher um cabelo volta para Pessoa', async () => {
    const note = 'No robô, o cabelo e o tom de pele não aparecem.';
    expect(page().textContent).not.toContain(note);
    await click('Robô');
    expect(pressed('avatar-tipo')).toEqual(['Robô']);
    expect(page().textContent).toContain(note);
    expect(pressed('avatar-cabelo')).toEqual([]);
    await click('Coque');
    expect(pressed('avatar-tipo')).toEqual(['Pessoa']);
    expect(pressed('avatar-cabelo')).toEqual(['Coque']);
    expect(page().textContent).not.toContain(note);
  });

  it('mostra os cinco itens; bloqueado mostra o desafio que libera e não pode ser vestido', () => {
    expect(itemRows()).toHaveLength(5);
    itemRows().forEach((row, i) => {
      expect(row.querySelector('strong')?.textContent?.trim()).toBe(itemName(ids[i]));
      expect(row.textContent).toContain(`Aprovação no desafio “${title(ids[i])}”`);
      expect(row.textContent).toContain('Bloqueado');
      expect(row.querySelector('button')).toBeNull();
    });
  });

  it('item bloqueado não entra no rascunho nem por chamada direta', async () => {
    const component = harness.fixture.debugElement.query(By.directive(AvatarPage))
      .componentInstance as {
      toggleItem(id: string): void;
      save(): void;
    };
    component.toggleItem(ids[0]);
    await stable();
    expect(preview()).toBe('Prévia do avatar sem itens');
    component.save();
    await stable();
    expect(state.avatar()).toEqual(INITIAL_AVATAR);
  });

  it('a aprovação libera o item, mas não veste', async () => {
    approve(ids[2]);
    await reopen();
    const row = itemRows()[2];
    expect(row.textContent).toContain('Liberado');
    expect(row.textContent).not.toContain('Aprovação no desafio');
    expect(button(`Vestir: ${itemName(ids[2])}`)).toBeDefined();
    expect(preview()).toBe('Prévia do avatar sem itens');
    expect(state.avatar().items).toEqual([]);
    // Os outros continuam bloqueados.
    [0, 1, 3, 4].forEach((i) => expect(itemRows()[i].querySelector('button')).toBeNull());
  });

  it('veste e tira vários itens; o botão muda de rótulo e não usa aria-pressed', async () => {
    ids.forEach(approve);
    await reopen();
    await click(`Vestir: ${itemName(ids[0])}`);
    await click(`Vestir: ${itemName(ids[3])}`);
    await click(`Vestir: ${itemName(ids[1])}`);
    expect(preview()).toBe(
      `Prévia do avatar com ${itemName(ids[0])}, ${itemName(ids[3])} e ${itemName(ids[1])}`,
    );
    const tirar = button(`Tirar: ${itemName(ids[3])}`)!;
    expect(tirar.hasAttribute('aria-pressed')).toBe(false);
    expect(itemRows()[3].textContent).toContain('Em uso');
    await click(`Tirar: ${itemName(ids[3])}`);
    expect(preview()).toBe(`Prévia do avatar com ${itemName(ids[0])} e ${itemName(ids[1])}`);
    expect(button(`Vestir: ${itemName(ids[3])}`)).toBeDefined();
    // Nada foi salvo ainda.
    expect(state.avatar().items).toEqual([]);
  });

  it('o rascunho só vale ao salvar, com aviso de mudança não salva e anúncio no status', async () => {
    approve(ids[0]);
    await reopen();
    expect(unsaved()).toBe(false);
    expect(status()).toBe('');
    await click('Vinho');
    await click(`Vestir: ${itemName(ids[0])}`);
    expect(unsaved()).toBe(true);
    expect(state.avatar()).toEqual(INITIAL_AVATAR);

    await click('Salvar avatar');
    expect(status()).toBe('Avatar salvo.');
    expect(unsaved()).toBe(false);
    expect(state.avatar()).toEqual({ ...INITIAL_AVATAR, outfit: 'wine', items: [ids[0]] });

    // A próxima mudança limpa o anúncio; voltar ao salvo tira o aviso.
    // "Verde" existe nos olhos e na roupa: escolhe no grupo da roupa.
    buttons(group('avatar-roupa'))
      .find((b) => b.getAttribute('aria-label') === 'Verde')!
      .click();
    await stable();
    expect(status()).toBe('');
    expect(unsaved()).toBe(true);
    expect(pressed('avatar-olhos')).toEqual(['Castanho escuro']);
    await click('Vinho');
    expect(unsaved()).toBe(false);
  });

  it('mudar o rascunho não muda o avatar em Meu trabalho nem no Perfil, e sair da tela descarta o rascunho', async () => {
    approve(ids[4]);
    await reopen();
    await click(`Vestir: ${itemName(ids[4])}`);
    await click('Robô');
    const saved = state.avatar();

    await harness.navigateByUrl('/meu-trabalho');
    expect(page().querySelector('svg[role="img"]')?.getAttribute('aria-label')).toBe(
      'Avatar sem itens',
    );
    await harness.navigateByUrl('/avatar');
    expect(unsaved()).toBe(false);
    expect(pressed('avatar-tipo')).toEqual(['Pessoa']);
    expect(preview()).toBe('Prévia do avatar sem itens');

    await click(`Vestir: ${itemName(ids[4])}`);
    await harness.navigateByUrl('/perfil');
    expect(page().querySelector('svg[role="img"]')?.getAttribute('aria-label')).toBe(
      'Avatar sem itens',
    );
    expect(state.avatar()).toBe(saved);

    await harness.navigateByUrl('/avatar');
    await click(`Vestir: ${itemName(ids[4])}`);
    await click('Salvar avatar');
    await harness.navigateByUrl('/meu-trabalho');
    expect(page().querySelector('svg[role="img"]')?.getAttribute('aria-label')).toBe(
      `Avatar com ${itemName(ids[4])}`,
    );
  });

  it('"Usar modelo pronto" volta ao avatar inicial e tira os itens, só no rascunho', async () => {
    approve(ids[1]);
    await reopen();
    await click('Robô');
    await click('Óculos');
    await click('Neutro');
    await click(`Vestir: ${itemName(ids[1])}`);
    await click('Salvar avatar');
    const saved = state.avatar();

    await click('Usar modelo pronto');
    expect(pressed('avatar-tipo')).toEqual(['Pessoa']);
    expect(pressed('avatar-cabelo')).toEqual(['Curto']);
    expect(pressed('avatar-acessorio')).toEqual(['Nenhum']);
    expect(pressed('avatar-expressao')).toEqual(['Sorriso']);
    expect(preview()).toBe('Prévia do avatar sem itens');
    expect(unsaved()).toBe(true);
    expect(state.avatar()).toBe(saved);
  });

  it('"Sortear" volta para Pessoa e mantém acessório e itens, só no rascunho', async () => {
    approve(ids[3]);
    await reopen();
    await click('Robô');
    await click('Aparelho auditivo');
    await click(`Vestir: ${itemName(ids[3])}`);
    vi.spyOn(Math, 'random').mockReturnValue(0.999);
    await click('Sortear');
    expect(pressed('avatar-tipo')).toEqual(['Pessoa']);
    expect(pressed('avatar-cabelo')).toEqual(['Dreads']);
    expect(pressed('avatar-pele')).toEqual(['Tom 6']);
    expect(pressed('avatar-cor-cabelo')).toEqual(['Roxo']);
    expect(pressed('avatar-olhos')).toEqual(['Cinza']);
    expect(pressed('avatar-expressao')).toEqual(['Neutro']);
    expect(pressed('avatar-roupa')).toEqual(['Petróleo']);
    expect(pressed('avatar-acessorio')).toEqual(['Aparelho auditivo']);
    expect(preview()).toBe(`Prévia do avatar com ${itemName(ids[3])}`);
    expect(state.avatar()).toEqual(INITIAL_AVATAR);
  });

  it('salvamento rejeitado avisa no status e não altera nada', async () => {
    approve(ids[0]);
    await reopen();
    await click('Grisalho');
    await click('Salvar avatar');
    const saved = state.avatar();
    await click(`Vestir: ${itemName(ids[0])}`);
    // O item volta a ficar bloqueado enquanto o rascunho o tem.
    state.reset();
    expect(state.saveAvatar({ ...saved, items: [ids[0]] })).toBe('locked-item');
    await click('Salvar avatar');
    expect(status()).toBe('Não foi possível salvar o avatar. Confira os itens escolhidos.');
    expect(state.avatar()).toEqual(INITIAL_AVATAR);
    expect(unsaved()).toBe(true);
  });

  it('"Sair" mantém o avatar salvo', async () => {
    await click('Ruivo');
    await click('Salvar avatar');
    const saved = state.avatar();
    const sair = Array.from(
      page().ownerDocument.querySelectorAll<HTMLButtonElement>('nav button'),
    ).find((b) => b.textContent?.trim() === 'Sair')!;
    sair.click();
    await stable();
    expect(router.url).toBe('/entrar');
    expect(state.avatar()).toBe(saved);
    state.signIn();
    await harness.navigateByUrl('/avatar');
    expect(heading('avatar-cor-cabelo')).toBe('Cor do cabelo: Ruivo');
  });

  it('desenhos: a prévia tem nome acessível; miniaturas e ícones são decorativos; sem ids repetidos', async () => {
    ids.forEach(approve);
    await reopen();
    const doc = page().ownerDocument;
    const drawings = Array.from(page().querySelectorAll('svg'));
    expect(drawings.filter((s) => s.getAttribute('role') === 'img')).toHaveLength(1);
    drawings
      .filter((s) => s.getAttribute('role') !== 'img')
      .forEach((s) => expect(s.getAttribute('aria-hidden')).toBe('true'));
    expect(page().querySelectorAll('svg [id], svg[id]')).toHaveLength(0);
    const all = Array.from(doc.querySelectorAll('[id]')).map((e) => e.id);
    expect(new Set(all).size).toBe(all.length);
  });

  it('o avatar tem cores fixas, inclusive o fundo', () => {
    const svg = page().querySelector('.avatar-preview svg[role="img"]') as SVGElement;
    expect(svg.outerHTML).not.toContain('var(');
    expect(svg.style.background).toMatch(/#e5e7fa|rgb\(229, 231, 250\)/i);
  });

  it('o status existe vazio antes de salvar, para o anúncio funcionar', () => {
    const region = page().querySelector('[role="status"]');
    expect(region).not.toBeNull();
    expect(region?.textContent?.trim()).toBe('');
  });
});
