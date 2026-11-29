import { TestBed } from '@angular/core/testing';
import rawContent from './content/demo-content.json';
import { DemoStateService } from './demo-state.service';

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

  it('encontra um desafio pelo id e devolve undefined para id desconhecido', () => {
    const first = rawContent.challenges[0];
    expect(state.challenge(first.id)?.title).toBe(first.title);
    expect(state.challenge('nao-existe')).toBeUndefined();
    expect(state.challenge(null)).toBeUndefined();
  });
});
