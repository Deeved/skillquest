import { TestBed } from '@angular/core/testing';
import { AVATAR_ITEM_DRAWINGS, DemoAvatar, INITIAL_AVATAR } from './avatar/avatar-parts';
import rawContent from './content/demo-content.json';
import { DEMO_THEMES, DemoStateService } from './demo-state.service';

describe('DemoStateService', () => {
  let state: DemoStateService;

  beforeEach(() => {
    state = TestBed.inject(DemoStateService);
  });

  it('começa sem entrada', () => {
    expect(state.signedIn()).toBe(false);
    expect(state.accountName()).toBe('');
  });

  it('entra e sai', () => {
    state.signIn();
    expect(state.signedIn()).toBe(true);
    expect(state.accountName()).not.toBe('');
    state.signOut();
    expect(state.signedIn()).toBe(false);
  });

  it('oferece os cinco desafios do conteúdo, na mesma ordem', () => {
    expect(state.challenges.length).toBe(5);
    expect(state.challenges.map((c) => c.id)).toEqual(rawContent.challenges.map((c) => c.id));
  });

  it('começa na primeira trilha do conteúdo e troca só para trilhas existentes', () => {
    const ids = rawContent.challenges.map((c) => c.id);
    expect(state.selectedTrack()).toBe(ids[0]);
    state.selectTrack(ids[2]);
    expect(state.selectedTrack()).toBe(ids[2]);
    state.selectTrack('inexistente');
    state.selectTrack('');
    expect(state.selectedTrack()).toBe(ids[2]);
  });

  it('mantém a trilha e a pausa depois de sair', () => {
    const id = rawContent.challenges[4].id;
    state.signIn();
    state.selectTrack(id);
    state.toggleAnimations();
    state.signOut();
    expect(state.selectedTrack()).toBe(id);
    expect(state.animationsPaused()).toBe(true);
  });

  it('pausa e retoma as animações', () => {
    expect(state.animationsPaused()).toBe(false);
    state.toggleAnimations();
    expect(state.animationsPaused()).toBe(true);
    state.toggleAnimations();
    expect(state.animationsPaused()).toBe(false);
  });

  it('reiniciar apaga respostas, dicas, resultados, aprovações, trilha e pausa, mas mantém a entrada', () => {
    const ids = rawContent.challenges.map((c) => c.id);
    state.signIn();
    for (const id of ids) {
      state.revealHint(id);
      state.selectTab(id, 'solution');
      state.fillExample(id, 'complete');
      state.saveDecision(id);
      state.submit(id);
    }
    state.selectTrack(ids[4]);
    state.toggleAnimations();
    expect(Object.keys(state.approvals())).toHaveLength(ids.length);

    state.reset();

    expect(state.signedIn()).toBe(true);
    expect(state.approvals()).toEqual({});
    expect(state.selectedTrack()).toBe(ids[0]);
    expect(state.animationsPaused()).toBe(false);
    for (const id of ids) {
      expect(state.status(id)).toBe('none');
      expect(state.progress(id)).toEqual(state.progress('nao-existe'));
    }
    // Depois de reiniciar, tudo funciona de novo do começo.
    state.fillExample(ids[0], 'complete');
    expect(state.saveDecision(ids[0])).toBe('saved');
  });

  it('começa no tema Padrão e troca só para temas existentes', () => {
    expect(state.theme()).toBe('default');
    expect(DEMO_THEMES.map((t) => t.name)).toEqual(['Padrão', 'Noturno', 'Alto contraste']);
    state.setTheme('night');
    expect(state.theme()).toBe('night');
    for (const invalid of ['', 'noturno', 'contraste', 'Padrão', 'escuro']) state.setTheme(invalid);
    expect(state.theme()).toBe('night');
    state.setTheme('high-contrast');
    expect(state.theme()).toBe('high-contrast');
  });

  it('aplica o tema na raiz do documento', () => {
    const root = document.documentElement;
    TestBed.tick();
    expect(root.getAttribute('data-theme')).toBe('default');
    state.setTheme('high-contrast');
    TestBed.tick();
    expect(root.getAttribute('data-theme')).toBe('high-contrast');
    state.setTheme('inexistente');
    TestBed.tick();
    expect(root.getAttribute('data-theme')).toBe('high-contrast');
  });

  it('mantém o tema depois de sair', () => {
    state.signIn();
    state.setTheme('night');
    state.signOut();
    TestBed.tick();
    expect(state.theme()).toBe('night');
    expect(document.documentElement.getAttribute('data-theme')).toBe('night');
  });

  it('reiniciar volta ao tema Padrão, também na raiz do documento', () => {
    state.signIn();
    state.setTheme('high-contrast');
    TestBed.tick();
    state.reset();
    TestBed.tick();
    expect(state.theme()).toBe('default');
    expect(document.documentElement.getAttribute('data-theme')).toBe('default');
    expect(state.signedIn()).toBe(true);
  });

  it('reiniciar sem entrada não entra', () => {
    state.reset();
    expect(state.signedIn()).toBe(false);
  });

  it('encontra um desafio pelo id e devolve undefined para id desconhecido', () => {
    const first = rawContent.challenges[0];
    expect(state.challenge(first.id)?.title).toBe(first.title);
    expect(state.challenge('nao-existe')).toBeUndefined();
    expect(state.challenge(null)).toBeUndefined();
  });
});

describe('DemoStateService: desafio', () => {
  let state: DemoStateService;
  const id = rawContent.challenges[0].id;
  const c = rawContent.challenges.find((x) => x.id === id)!;
  const p = () => state.progress(id);

  beforeEach(() => {
    state = TestBed.inject(DemoStateService);
  });

  it('habilita os cinco desafios do conteúdo e ignora id desconhecido', () => {
    for (const x of rawContent.challenges) {
      state.setText(x.id, 'invest', x.id);
      expect(state.progress(x.id).response.invest).toBe(x.id);
    }
    state.setText('nao-existe', 'invest', 'x');
    state.revealHint('nao-existe');
    expect(state.progress('nao-existe').response.invest).toBe('');
    expect(state.progress('nao-existe').hints).toBe(0);
    expect(state.status('nao-existe')).toBe('none');
  });

  it('a situação vai de sem entrega a em andamento, Ajustar e Aprovado', () => {
    expect(state.status(id)).toBe('none');
    state.revealHint(id);
    expect(state.status(id)).toBe('in-progress');
    state.fillExample(id, 'incomplete');
    expect(state.saveDecision(id)).toBe('saved');
    expect(state.submit(id)).toBe('result');
    expect(state.status(id)).toBe('incomplete');
    state.retry(id);
    expect(state.status(id)).toBe('incomplete');
    state.fillExample(id, 'complete');
    state.saveDecision(id);
    expect(state.submit(id)).toBe('result');
    expect(state.status(id)).toBe('complete');
    expect(state.approvals()).toEqual({ [id]: c.reward });
  });

  it('responder um desafio não altera os outros', () => {
    const others = rawContent.challenges.filter((x) => x.id !== id);
    const before = others.map((x) => state.progress(x.id));
    state.revealHint(id);
    state.fillExample(id, 'complete');
    state.saveDecision(id);
    state.submit(id);
    expect(others.map((x) => state.progress(x.id))).toEqual(before);
    others.forEach((x) => expect(state.status(x.id)).toBe('none'));
    expect(Object.keys(state.approvals())).toEqual([id]);
  });

  it('não salva duas vezes nem envia antes de salvar', () => {
    state.fillExample(id, 'complete');
    expect(state.submit(id)).toBeUndefined();
    expect(state.saveDecision(id)).toBe('saved');
    expect(state.saveDecision(id)).toBeUndefined();
  });

  it('não edita a etapa 5 antes de salvar nem aceita opções fora do conteúdo', () => {
    state.setText(id, 'rejust', 'x');
    state.setOutcome(id, 'keep');
    expect(p().response.rejust).toBe('');
    expect(p().response.outcome).toBe('');
    state.setChoice(id, 'inventada');
    expect(p().response.choice).toBe('');
    state.goToStep(id, 0);
    state.goToStep(id, 6);
    state.goToStep(id, 2.5);
    expect(p().step).toBe(1);
  });

  it('só aceita nova decisão ao mudar, diferente da primeira', () => {
    state.fillExample(id, 'complete');
    state.saveDecision(id);
    const other = rawContent.decisions.find((d) => d.id !== p().response.choice)!.id;
    state.setNewChoice(id, other);
    expect(p().response.newChoice).toBe('');
    state.setOutcome(id, 'change');
    state.setNewChoice(id, p().response.choice);
    expect(p().response.newChoice).toBe('');
    state.setNewChoice(id, other);
    expect(p().response.newChoice).toBe(other);
    state.setOutcome(id, 'keep');
    expect(p().response.newChoice).toBe('');
  });

  it('não altera a resposta enquanto escolhe o retorno nem depois do resultado', () => {
    state.fillExample(id, 'complete');
    state.saveDecision(id);
    state.setText(id, 'rejust', 'outra');
    expect(state.submit(id)).toBe('choose');
    state.setText(id, 'rejust', 'mais outra');
    state.fillExample(id, 'complete');
    expect(p().response.rejust).toBe('outra');
    state.chooseResult(id, 'incomplete');
    state.chooseResult(id, 'complete');
    expect(p().shown).toBe('incomplete');
    expect(state.approvals()[id]).toBeUndefined();
  });
});

describe('DemoStateService: avatar', () => {
  let state: DemoStateService;
  const ids = rawContent.challenges.map((c) => c.id);
  const approve = (id: string) => {
    state.fillExample(id, 'complete');
    state.saveDecision(id);
    state.submit(id);
  };

  beforeEach(() => {
    state = TestBed.inject(DemoStateService);
  });

  it('começa no avatar inicial, sem itens, e com os cinco itens bloqueados', () => {
    expect(state.avatar()).toEqual(INITIAL_AVATAR);
    expect(state.avatar().items).toEqual([]);
    expect(state.unlockedItems()).toEqual([]);
    ids.forEach((id) => expect(state.isItemUnlocked(id)).toBe(false));
  });

  it('cada desafio do conteúdo tem um desenho de item', () => {
    expect(Object.keys(AVATAR_ITEM_DRAWINGS).sort()).toEqual([...ids].sort());
  });

  it('a aprovação libera o item do desafio, mas não veste', () => {
    approve(ids[2]);
    expect(state.unlockedItems()).toEqual([ids[2]]);
    expect(state.isItemUnlocked(ids[2])).toBe(true);
    expect(state.avatar().items).toEqual([]);
    // "Ajustar" não libera.
    state.fillExample(ids[0], 'incomplete');
    state.saveDecision(ids[0]);
    state.submit(ids[0]);
    expect(state.isItemUnlocked(ids[0])).toBe(false);
  });

  it('salva aparência e vários itens liberados, na ordem do conteúdo, numa cópia própria', () => {
    approve(ids[4]);
    approve(ids[1]);
    const avatar = {
      ...INITIAL_AVATAR,
      hair: 'afro',
      accessory: 'glasses',
      items: [ids[4], ids[1]],
    };
    expect(state.saveAvatar(avatar)).toBe('saved');
    expect(state.avatar()).toEqual({ ...avatar, items: [ids[1], ids[4]] });
    expect(state.avatar()).not.toBe(avatar);
    // Tirar: salvar sem o item.
    expect(state.saveAvatar({ ...state.avatar(), items: [ids[4]] })).toBe('saved');
    expect(state.avatar().items).toEqual([ids[4]]);
  });

  it('item bloqueado não é vestido, nem por chamada direta: o salvamento inteiro é rejeitado', () => {
    approve(ids[0]);
    expect(state.saveAvatar({ ...INITIAL_AVATAR, hair: 'bun', items: [ids[0]] })).toBe('saved');
    const before = state.avatar();
    const attempt = { ...INITIAL_AVATAR, hair: 'braids', outfit: 'teal', items: [ids[0], ids[3]] };
    expect(state.saveAvatar(attempt)).toBe('locked-item');
    expect(state.avatar()).toBe(before);
    expect(state.saveAvatar({ ...INITIAL_AVATAR, items: [ids[3]] })).toBe('locked-item');
    expect(state.avatar()).toBe(before);
  });

  it('opção ou item fora da lista rejeita o salvamento e não altera nada', () => {
    approve(ids[0]);
    const before = state.avatar();
    const unlocked = state.unlockedItems();
    const invalid: unknown[] = [
      { ...INITIAL_AVATAR, kind: 'alien' },
      { ...INITIAL_AVATAR, hair: '' },
      { ...INITIAL_AVATAR, skin: '#000000' },
      { ...INITIAL_AVATAR, hairColor: 'Preto' },
      { ...INITIAL_AVATAR, eyes: 'violet' },
      { ...INITIAL_AVATAR, expression: 'sad' },
      { ...INITIAL_AVATAR, outfit: 'indigo ' },
      { ...INITIAL_AVATAR, accessory: 'hat' },
      { ...INITIAL_AVATAR, items: ['nao-existe'] },
      { ...INITIAL_AVATAR, items: [ids[0], ids[0]] },
      { ...INITIAL_AVATAR, items: [1] },
      { ...INITIAL_AVATAR, items: ids[0] },
      { ...INITIAL_AVATAR, items: undefined },
      null,
    ];
    for (const a of invalid) expect(state.saveAvatar(a as DemoAvatar)).toBe('invalid');
    expect(state.avatar()).toBe(before);
    expect(state.unlockedItems()).toEqual(unlocked);
  });

  it('"Sair" mantém o avatar salvo e os itens liberados', () => {
    state.signIn();
    approve(ids[1]);
    state.saveAvatar({ ...INITIAL_AVATAR, kind: 'robot', items: [ids[1]] });
    const saved = state.avatar();
    state.signOut();
    expect(state.avatar()).toBe(saved);
    expect(state.unlockedItems()).toEqual([ids[1]]);
  });

  it('reiniciar volta ao avatar inicial e bloqueia os itens', () => {
    state.signIn();
    ids.forEach(approve);
    state.saveAvatar({ ...INITIAL_AVATAR, hair: 'dreads', items: ids });
    state.reset();
    expect(state.avatar()).toEqual(INITIAL_AVATAR);
    expect(state.unlockedItems()).toEqual([]);
    expect(state.saveAvatar({ ...INITIAL_AVATAR, items: [ids[0]] })).toBe('locked-item');
    expect(state.signedIn()).toBe(true);
  });
});
