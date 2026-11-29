import { TestBed } from '@angular/core/testing';
import rawContent from './content/demo-content.json';
import { DEMO_READY_CHALLENGES, DemoStateService } from './demo-state.service';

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

  it('encontra um desafio pelo id e devolve undefined para id desconhecido', () => {
    const first = rawContent.challenges[0];
    expect(state.challenge(first.id)?.title).toBe(first.title);
    expect(state.challenge('nao-existe')).toBeUndefined();
    expect(state.challenge(null)).toBeUndefined();
  });
});

describe('DemoStateService: desafio', () => {
  let state: DemoStateService;
  const id = DEMO_READY_CHALLENGES[0];
  const c = rawContent.challenges.find((x) => x.id === id)!;
  const p = () => state.progress(id);

  beforeEach(() => {
    state = TestBed.inject(DemoStateService);
  });

  it('habilita só os desafios prontos', () => {
    expect(state.isReady(id)).toBe(true);
    expect(state.isReady('nao-existe')).toBe(false);
    rawContent.challenges
      .filter((x) => !DEMO_READY_CHALLENGES.includes(x.id))
      .forEach((x) => expect(state.isReady(x.id)).toBe(false));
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
