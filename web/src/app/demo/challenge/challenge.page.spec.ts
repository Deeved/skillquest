import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { DemoAvatarDrawing } from '../avatar/demo-avatar';
import rawContent from '../content/demo-content.json';
import { DemoStateService } from '../demo-state.service';
import { demoRoutes } from '../demo.routes';

// Os textos vêm sempre de content/; nada de desafio é copiado aqui.
// Os detalhes são testados no primeiro desafio; os cinco estão em challenge.roles.spec.ts.
const readyId = rawContent.challenges[0].id;
const c = rawContent.challenges.find((x) => x.id === readyId)!;
const otherIds = rawContent.challenges.map((x) => x.id).filter((id) => id !== readyId);
const decisionLabel = (id: string) => rawContent.decisions.find((d) => d.id === id)!.label;
const reassessment = (id: string) => rawContent.reassessments.find((r) => r.id === id)!.label;
const KEEP = 'keep';
const CHANGE = 'change';

describe('ChallengePage', () => {
  let harness: RouterTestingHarness;
  let state: DemoStateService;

  const page = () => harness.routeNativeElement!;
  const text = () => page().textContent ?? '';
  const html = () => page().innerHTML;
  const stable = () => harness.fixture.whenStable();
  const buttons = () => Array.from(page().querySelectorAll('button'));
  const button = (label: string) => {
    const found = buttons().find((b) => b.textContent?.replace(/\s+/g, ' ').trim().includes(label));
    if (!found) throw new Error(`Botão não encontrado: ${label}`);
    return found;
  };
  const click = async (label: string) => {
    button(label).click();
    await stable();
  };
  const stepButton = (n: number) =>
    Array.from(page().querySelectorAll<HTMLButtonElement>('.step-button'))[n - 1];
  const goStep = async (n: number) => {
    stepButton(n).click();
    await stable();
  };
  const type = async (selector: string, value: string) => {
    const el = page().querySelector<HTMLTextAreaElement>(selector)!;
    el.value = value;
    el.dispatchEvent(new Event('input'));
    await stable();
  };
  const pick = async (label: string) => {
    const option = Array.from(page().querySelectorAll('label.option')).find(
      (l) => l.textContent?.trim() === label,
    );
    if (!option) throw new Error(`Opção não encontrada: ${label}`);
    option.querySelector('input')!.click();
    await stable();
  };
  const optionLabels = (legend: string) => {
    const fieldset = Array.from(page().querySelectorAll('fieldset')).find((f) =>
      f.querySelector('legend')?.textContent?.includes(legend),
    );
    return Array.from(fieldset?.querySelectorAll('label.option') ?? []).map((l) =>
      l.textContent?.trim(),
    );
  };
  const alertText = () => page().querySelector('[role="alert"]')?.textContent?.trim() ?? '';
  const fill = (key: 'incomplete' | 'complete') => click(`Preencher: ${c.examples[key].label}`);
  const saveFirstDecision = async () => {
    await goStep(4);
    await click('Salvar primeira decisão');
  };
  const progress = () => state.progress(readyId);

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(demoRoutes)] });
    state = TestBed.inject(DemoStateService);
    state.signIn();
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(`/desafio/${readyId}`);
  });

  describe('material, etapas e aviso', () => {
    it('mostra o título, o aviso de dados fictícios e o material em três partes', async () => {
      expect(page().querySelector('h2')?.textContent?.trim()).toBe(c.title);
      expect(text()).toContain('Use apenas dados fictícios e nenhum código da empresa.');
      expect(text()).toContain(c.request);
      expect(text()).toContain(c.scenario);
      await click('Solução da IA');
      expect(text()).toContain(c.aiSolution);
      expect(button('Solução da IA').getAttribute('aria-pressed')).toBe('true');
      await click('Evidências');
      c.evidence.forEach((e) => expect(text()).toContain(e));
    });

    it('mostra o nome e a orientação de cada etapa, lidos do conteúdo', async () => {
      for (let n = 1; n <= 4; n++) {
        await goStep(n);
        const title = page().querySelector('#etapa-titulo')?.textContent?.trim();
        expect(title).toBe(`${n}. ${rawContent.steps[n - 1].name}`);
        expect(text()).toContain(rawContent.steps[n - 1].guide);
      }
    });

    it('antes de salvar, navega livremente entre 1 e 4, e a etapa 5 fica fechada', async () => {
      await goStep(4);
      await goStep(2);
      expect(progress().step).toBe(2);
      expect(stepButton(5).disabled).toBe(true);
      expect(stepButton(5).textContent).toContain('(fechada)');
      state.goToStep(readyId, 5);
      expect(progress().step).toBe(2);
    });

    it('leva o foco ao título da etapa ao trocar de etapa', async () => {
      await goStep(3);
      expect(document.activeElement?.id).toBe('etapa-titulo');
      await click('Próxima etapa');
      expect(document.activeElement?.id).toBe('etapa-titulo');
      expect(document.activeElement?.textContent).toContain(rawContent.steps[3].name);
    });

    it('não tem assistente nem botão de salvar rascunho', () => {
      expect(text()).not.toContain('Assistente');
      expect(text()).not.toContain('Salvar rascunho');
    });
  });

  describe('informação nova e primeira decisão', () => {
    it('a informação nova não existe no DOM antes de salvar a primeira decisão', async () => {
      for (let n = 1; n <= 4; n++) {
        await goStep(n);
        expect(html()).not.toContain(c.newInformation);
      }
      // Mesmo com o exemplo preenchido (que também preenche a etapa 5 em memória).
      await fill('complete');
      for (let n = 1; n <= 4; n++) {
        await goStep(n);
        expect(html()).not.toContain(c.newInformation);
        expect(html()).not.toContain(c.examples.complete.response.rejust);
      }
      await click('Salvar primeira decisão');
      expect(progress().step).toBe(5);
      expect(text()).toContain(c.newInformation);
      expect(document.activeElement?.id).toBe('etapa-titulo');
    });

    it('para salvar, exige decisão e justificativa, com erro anunciado', async () => {
      await saveFirstDecision();
      expect(progress().saved).toBe(false);
      expect(alertText()).toContain('escolha uma decisão e escreva a justificativa');

      await goStep(3);
      expect(page().querySelector('#f-just')?.getAttribute('aria-invalid')).toBe('true');
      await pick(decisionLabel(rawContent.decisions[0].id));
      expect(alertText()).toBe('');
      await type('#f-just', '   ');
      await saveFirstDecision();
      expect(progress().saved).toBe(false);
      expect(alertText()).not.toBe('');

      await goStep(3);
      await type('#f-just', 'Justificativa de teste.');
      await saveFirstDecision();
      expect(progress().saved).toBe(true);
    });

    it('depois de salvar, as etapas 1 a 4 podem ser consultadas, mas não alteradas', async () => {
      await fill('incomplete');
      await saveFirstDecision();
      for (let n = 1; n <= 4; n++) {
        await goStep(n);
        expect(stepButton(n).textContent).toContain('(salva)');
        expect(page().querySelectorAll('.step-panel textarea, .step-panel input').length).toBe(0);
        expect(text()).toContain('não podem mais ser alteradas');
      }
      await goStep(1);
      expect(text()).toContain(c.examples.incomplete.response.invest);
      await goStep(3);
      expect(text()).toContain(decisionLabel(c.examples.incomplete.response.choice));

      // Nem pelo serviço.
      const before = progress().response;
      state.setText(readyId, 'invest', 'outro');
      state.setChoice(readyId, 'reject');
      state.toggleCheck(readyId, 0);
      state.addConcern(readyId);
      state.toggleConcernItem(readyId, 0, 1);
      expect(progress().response).toEqual(before);
    });
  });

  describe('etapas de preenchimento', () => {
    it('limita os campos de texto a 2000 caracteres e mostra o contador', async () => {
      const field = page().querySelector<HTMLTextAreaElement>('#f-invest')!;
      expect(field.getAttribute('maxlength')).toBe('2000');
      await type('#f-invest', 'a'.repeat(2100));
      expect(progress().response.invest.length).toBe(2000);
      expect(text()).toContain('2.000 de 2.000 caracteres');
    });

    it('aceita até 5 riscos', async () => {
      await goStep(2);
      for (let i = 0; i < 6; i++) {
        const add = button('Adicionar outro risco');
        if (!add.disabled) await click('Adicionar outro risco');
      }
      expect(progress().response.concerns.length).toBe(5);
      expect(button('Adicionar outro risco').disabled).toBe(true);
      state.addConcern(readyId);
      expect(progress().response.concerns.length).toBe(5);
    });

    it('cada risco guarda seus itens, risco e consequência', async () => {
      await goStep(2);
      await pick(c.items[1]);
      await type('#f-risk', 'R1');
      await click('Adicionar outro risco');
      expect(document.activeElement?.id).toBe('f-risk');
      await type('#f-risk', 'R2');
      await click('Risco 1');
      expect(page().querySelector<HTMLTextAreaElement>('#f-risk')!.value).toBe('R1');
      expect(progress().response.concerns.map((x) => x.risk)).toEqual(['R1', 'R2']);
      expect(progress().response.concerns.map((x) => x.ids)).toEqual([[1], []]);
    });

    it('libera as dicas uma a uma, até 3', async () => {
      expect(c.hints.length).toBe(3);
      c.hints.forEach((h) => expect(html()).not.toContain(h));
      await click('Ver dica 1 de 3');
      expect(text()).toContain(c.hints[0]);
      expect(text()).not.toContain(c.hints[1]);
      await click('Ver dica 2 de 3');
      await click('Ver dica 3 de 3');
      c.hints.forEach((h) => expect(text()).toContain(h));
      expect(buttons().some((b) => b.textContent?.includes('Ver dica'))).toBe(false);
      state.revealHint(readyId);
      expect(progress().hints).toBe(3);
    });
  });

  describe('etapa 5 e envio', () => {
    beforeEach(async () => {
      await fill('complete');
      await saveFirstDecision();
    });

    it('para enviar, exige manter ou mudar e a justificativa; se mudar, a nova decisão', async () => {
      await type('#f-rejust', '');
      await click('Enviar');
      expect(progress().phase).toBe('answering');
      expect(alertText()).toContain('Diga se a decisão muda');
      expect(page().querySelector('#f-rejust')?.getAttribute('aria-invalid')).toBe('true');

      await pick(reassessment(CHANGE));
      await type('#f-rejust', 'Justificativa.');
      await click('Enviar');
      expect(progress().phase).toBe('answering');
      expect(alertText()).toContain('escolha a nova decisão');

      await pick(optionLabels('nova decisão')[0]!);
      await click('Enviar');
      expect(progress().phase).toBe('choosing');
    });

    it('o relato de uso de IA é opcional', async () => {
      await type('#f-ai', '');
      await click('Enviar');
      expect(progress().phase).toBe('choosing');
    });

    it('em "Mudar", oferece só decisões diferentes da primeira, e o envio recusa uma igual', async () => {
      const first = progress().response.choice;
      await pick(reassessment(CHANGE));
      const offered = optionLabels('nova decisão');
      expect(offered).not.toContain(decisionLabel(first));
      expect(offered).toEqual(
        rawContent.decisions.filter((d) => d.id !== first).map((d) => d.label),
      );

      // A interface não oferece; o serviço também não aceita nem envia.
      state.setNewChoice(readyId, first);
      expect(progress().response.newChoice).toBe('');
      state['progressState'].update((all) => ({
        ...all,
        [readyId]: {
          ...all[readyId],
          response: { ...all[readyId].response, newChoice: first },
        },
      }));
      expect(state.submit(readyId)).toBe('same-decision');
      expect(progress().phase).toBe('answering');
    });

    it('voltar para "Manter" limpa a nova decisão, e o exemplo continua reconhecido', async () => {
      await pick(reassessment(CHANGE));
      await pick(optionLabels('nova decisão')[0]!);
      expect(progress().response.newChoice).not.toBe('');
      await pick(reassessment(KEEP));
      expect(progress().response.newChoice).toBe('');
      await click('Enviar');
      expect(progress().phase).toBe('result');
      expect(progress().shown).toBe('complete');
    });
  });

  describe('avaliação simulada', () => {
    it.each(['incomplete', 'complete'] as const)(
      'o exemplo %s leva ao seu retorno, com a marca "Exemplo simulado"',
      async (key) => {
        await fill(key);
        await saveFirstDecision();
        await click('Enviar');
        expect(text()).toContain('Exemplo simulado');
        expect(page().querySelector('#resultado-titulo')?.textContent).toContain(
          c.examples[key].result,
        );
        expect(text()).toContain(c.examples[key].feedback);
        expect(document.activeElement?.id).toBe('resultado-titulo');
      },
    );

    it('reconhece o exemplo com as marcações em outra ordem', async () => {
      const ex = c.examples.complete.response;
      await fill('complete');
      await goStep(2);
      for (const i of ex.concern.ids) await pick(c.items[i]);
      for (const i of [...ex.concern.ids].reverse()) await pick(c.items[i]);
      await goStep(4);
      for (const i of ex.vids) await pick(c.checks[i]);
      for (const i of [...ex.vids].reverse()) await pick(c.checks[i]);
      expect(progress().response.vids).toEqual([...ex.vids].reverse());
      await click('Salvar primeira decisão');
      await click('Enviar');
      expect(progress().shown).toBe('complete');
    });

    it('depois de salvar, o exemplo preenche só a etapa 5 e o relato de IA', async () => {
      await fill('incomplete');
      await saveFirstDecision();
      await fill('complete');
      const r = progress().response;
      expect(r.invest).toBe(c.examples.incomplete.response.invest);
      expect(r.vids).toEqual(c.examples.incomplete.response.vids);
      expect(r.rejust).toBe(c.examples.complete.response.rejust);
      expect(r.ai).toBe(c.examples.complete.response.ai);
      // Mistura dos dois exemplos: pede a escolha.
      await click('Enviar');
      expect(progress().phase).toBe('choosing');
    });

    it('resposta alterada pede a escolha, sem escolher nada, e permite voltar sem enviar', async () => {
      await fill('complete');
      await type('#f-invest', c.examples.complete.response.invest + ' ');
      await saveFirstDecision();
      await click('Enviar');
      expect(progress().phase).toBe('choosing');
      expect(progress().shown).toBeNull();
      expect(text()).toContain('o texto não é analisado');
      expect(text()).not.toContain('Exemplo simulado');
      expect(document.activeElement?.id).toBe('escolha-titulo');
      expect(state.status(readyId)).toBe('in-progress');

      await click('Voltar à resposta');
      expect(progress().phase).toBe('answering');
      expect(progress().step).toBe(5);
      expect(page().querySelector('#f-rejust')).not.toBeNull();

      await click('Enviar');
      await click(`Ver o retorno “${c.examples.incomplete.result}”`);
      expect(progress().shown).toBe('incomplete');
      expect(text()).toContain(c.examples.incomplete.feedback);
    });

    it('texto escrito à mão pede a escolha, e escolher "Aprovado" registra a recompensa', async () => {
      await goStep(3);
      await pick(decisionLabel(rawContent.decisions[0].id));
      await type('#f-just', 'Minha justificativa.');
      await saveFirstDecision();
      await pick(reassessment(KEEP));
      await type('#f-rejust', 'Mantenho.');
      await click('Enviar');
      expect(progress().phase).toBe('choosing');
      await click(`Ver o retorno “${c.examples.complete.result}”`);
      expect(text()).toContain(c.reward.competency);
      expect(state.approvals()[readyId]).toEqual(c.reward);
    });

    it('"Ajustar" → nova tentativa vazia com as dicas mantidas → "Aprovado" com recompensa', async () => {
      await click('Ver dica 1 de 3');
      await fill('incomplete');
      await saveFirstDecision();
      await click('Enviar');
      expect(text()).not.toContain(c.reward.competency);
      expect(state.approvals()[readyId]).toBeUndefined();

      await click('Fazer nova tentativa');
      expect(progress().saved).toBe(false);
      expect(progress().step).toBe(1);
      expect(progress().phase).toBe('answering');
      expect(document.activeElement?.id).toBe('etapa-titulo');
      expect(page().querySelector<HTMLTextAreaElement>('#f-invest')!.value).toBe('');
      expect(progress().response).toEqual(state.progress('nao-existe').response);
      expect(text()).toContain(c.hints[0]);
      expect(progress().hints).toBe(1);
      expect(state.status(readyId)).toBe('incomplete');

      await fill('complete');
      await saveFirstDecision();
      await click('Enviar');
      expect(page().querySelector('#resultado-titulo')?.textContent).toContain(
        c.examples.complete.result,
      );
      expect(text()).toContain(c.reward.competency);
      expect(text()).toContain(c.reward.avatarItem);
      expect(text()).toContain('Exemplo simulado');
      expect(buttons().some((b) => b.textContent?.includes('nova tentativa'))).toBe(false);
      expect(state.approvals()[readyId]).toEqual(c.reward);
      expect(state.status(readyId)).toBe('complete');
      state.retry(readyId);
      expect(progress().phase).toBe('result');
    });

    it('o resultado não tem contestação, avatar, prazo nem próximo desafio', async () => {
      await fill('complete');
      await saveFirstDecision();
      await click('Enviar');
      const t = text();
      ['Contestar', 'Personalizar avatar', 'prazo', 'próximo desafio'].forEach((s) =>
        expect(t).not.toContain(s),
      );
    });

    it('só o resultado "Aprovado" tem o link "Ver no meu perfil"', async () => {
      const profileLinks = () =>
        Array.from(page().querySelectorAll('a')).filter(
          (a) => a.textContent?.trim() === 'Ver no meu perfil',
        );
      await fill('incomplete');
      await saveFirstDecision();
      await click('Enviar');
      expect(profileLinks()).toHaveLength(0);
      await click('Fazer nova tentativa');
      await fill('complete');
      await saveFirstDecision();
      await click('Enviar');
      expect(profileLinks().map((a) => a.getAttribute('href'))).toEqual(['/perfil']);
    });
  });

  describe('estado e segurança', () => {
    it('mantém respostas, etapa e dicas ao navegar para outra tela e voltar', async () => {
      await type('#f-invest', 'Anotação.');
      await click('Ver dica 1 de 3');
      await goStep(3);
      await pick(decisionLabel(rawContent.decisions[1].id));
      await harness.navigateByUrl('/trilhas');
      await harness.navigateByUrl('/meu-trabalho');
      await harness.navigateByUrl(`/desafio/${readyId}`);
      expect(page().querySelector('#etapa-titulo')?.textContent).toContain(
        rawContent.steps[2].name,
      );
      const checked = page().querySelector<HTMLInputElement>('input[name="choice"]:checked');
      expect(checked?.value).toBe(rawContent.decisions[1].id);
      expect(text()).toContain(c.hints[0]);
      await goStep(1);
      expect(page().querySelector<HTMLTextAreaElement>('#f-invest')!.value).toBe('Anotação.');
    });

    it('mantém o resultado ao navegar e voltar', async () => {
      await fill('incomplete');
      await saveFirstDecision();
      await click('Enviar');
      await harness.navigateByUrl('/trilhas');
      await harness.navigateByUrl(`/desafio/${readyId}`);
      expect(text()).toContain(c.examples.incomplete.feedback);
    });

    it('texto com marcação HTML aparece como texto', async () => {
      const markup = '<b id="injetado">negrito</b><img src="x" onerror="alert(1)"><script>x</script>';
      await type('#f-invest', markup);
      await goStep(2);
      await type('#f-risk', markup);
      await goStep(3);
      await pick(decisionLabel(rawContent.decisions[0].id));
      await type('#f-just', markup);
      await saveFirstDecision();
      await pick(reassessment(KEEP));
      await type('#f-rejust', markup);
      for (const n of [1, 2, 3]) {
        await goStep(n);
        expect(text()).toContain(markup);
        expect(page().querySelector('#injetado, img, script')).toBeNull();
      }
      await goStep(5);
      expect(page().querySelector<HTMLTextAreaElement>('#f-rejust')!.value).toBe(markup);
      expect(page().querySelector('#injetado, img, script')).toBeNull();
    });
  });

  describe('outros desafios e erros', () => {
    it.each(otherIds)('o desafio %s abre com as etapas, sem aviso provisório', async (id) => {
      await harness.navigateByUrl(`/desafio/${id}`);
      const ch = rawContent.challenges.find((x) => x.id === id)!;
      expect(page().querySelector('h2')?.textContent?.trim()).toBe(ch.title);
      expect(text()).not.toContain('chegam na próxima parte da demonstração');
      expect(page().querySelectorAll('.step-button')).toHaveLength(rawContent.steps.length);
      expect(page().querySelector('#f-invest')).not.toBeNull();
      expect(html()).not.toContain(ch.newInformation);
      state.setText(id, 'invest', 'x');
      expect(state.progress(id).response.invest).toBe('x');
      expect(state.progress(readyId).response.invest).toBe('');
    });

    it('avisa quando o desafio não existe', async () => {
      await harness.navigateByUrl('/desafio/nao-existe');
      expect(text()).toContain('Desafio não encontrado');
      expect(page().querySelector('.page-body a')?.getAttribute('href')).toBe('/meu-trabalho');
    });
  });

  // T-19: layout conforme referencia/B-Desafio. O comportamento é o mesmo; aqui só o novo.
  describe('cabeçalho e colunas', () => {
    it('mostra o caminho Meu trabalho / papel, com a ilustração fora da leitura de tela', () => {
      const hero = page().querySelector('header.challenge-hero')!;
      const crumb = hero.querySelector('.crumb')!;
      expect(crumb.textContent?.replace(/\s+/g, ' ').trim()).toBe(`Meu trabalho / ${c.role}`);
      expect(crumb.querySelector('a')?.getAttribute('href')).toBe('/meu-trabalho');
      expect(hero.querySelector('h2')?.textContent?.trim()).toBe(c.title);
      expect(hero.querySelector('.challenge-hero-art')?.getAttribute('aria-hidden')).toBe('true');
    });

    it('o aviso de dados fictícios vem logo depois do cabeçalho, antes do material', () => {
      const warn = page().querySelector('.warn')!;
      const material = page().querySelector('.material-col')!;
      expect(warn.textContent).toContain('Use apenas dados fictícios');
      const follows = (a: Element, b: Element) =>
        !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      expect(follows(page().querySelector('header.challenge-hero')!, warn)).toBe(true);
      expect(follows(warn, material)).toBe(true);
    });

    it('lê o material antes da resposta', () => {
      const material = page().querySelector('.material-col')!;
      const answer = page().querySelector('.answer-col')!;
      expect(material.parentElement).toBe(answer.parentElement);
      expect(
        material.compareDocumentPosition(answer) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(answer.getAttribute('aria-labelledby')).toBe('etapa-titulo');
    });

    it('as abas do material seguem com aria-pressed e ícones decorativos', async () => {
      const tabs = Array.from(page().querySelectorAll<HTMLButtonElement>('.material-tab'));
      expect(tabs.map((t) => t.textContent?.trim())).toEqual([
        'Pedido e cenário',
        'Solução da IA',
        'Evidências',
      ]);
      expect(tabs.map((t) => t.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false']);
      tabs.forEach((t) => expect(t.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true'));
      await click('Evidências');
      const items = Array.from(page().querySelectorAll('.evidence-list li'));
      expect(items).toHaveLength(c.evidence.length);
      items.forEach((li, i) => {
        expect(li.textContent).toContain(`Evidência ${i + 1}`);
        expect(li.textContent).toContain(c.evidence[i]);
        expect(li.querySelector('.evidence-icon')?.getAttribute('aria-hidden')).toBe('true');
      });
    });

    it.each(rawContent.challenges.map((x) => x.id))(
      'o quadro "O que será observado" é igual no desafio %s, em cada etapa',
      async (id) => {
        await harness.navigateByUrl(`/desafio/${id}`);
        for (let n = 1; n <= 4; n++) {
          state.goToStep(id, n);
          await stable();
          const box = page().querySelector('.observed')!;
          expect(box.textContent?.replace(/\s+/g, ' ').trim()).toBe(
            `O que será observado: ${rawContent.steps[n - 1].guide}`,
          );
          expect(box.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
        }
      },
    );

    it('cada etapa tem ícone decorativo, título e subtítulo', async () => {
      await goStep(2);
      const head = page().querySelector('.step-head')!;
      expect(head.querySelector('.step-icon')?.getAttribute('aria-hidden')).toBe('true');
      expect(head.querySelector('h3')?.id).toBe('etapa-titulo');
      expect(head.querySelector('p')?.textContent).toContain('Um risco já permite avançar');
    });

    it('as opções em cartões mantêm rádio e caixa de marcar, com o nome acessível do texto', async () => {
      await goStep(3);
      const tiles = Array.from(page().querySelectorAll('label.option-tile'));
      expect(tiles).toHaveLength(rawContent.decisions.length);
      tiles.forEach((tile, i) => {
        const input = tile.querySelector('input')!;
        expect(input.type).toBe('radio');
        expect(input.name).toBe('choice');
        expect(input.hasAttribute('hidden')).toBe(false);
        expect(tile.textContent?.trim()).toBe(rawContent.decisions[i].label);
        tile
          .querySelectorAll('.tile-icon, .tile-check')
          .forEach((el) => expect(el.getAttribute('aria-hidden')).toBe('true'));
      });
      await pick(decisionLabel(rawContent.decisions[0].id));
      expect(page().querySelector<HTMLInputElement>('input[name="choice"]:checked')?.value).toBe(
        rawContent.decisions[0].id,
      );

      await goStep(4);
      const cards = Array.from(page().querySelectorAll('label.option-card'));
      expect(cards).toHaveLength(c.checks.length);
      cards.forEach((card) => expect(card.querySelector('input')?.type).toBe('checkbox'));
    });

    it('mantém os rótulos dos botões e não tem "Salvar rascunho"', async () => {
      await goStep(2);
      expect(button('Etapa anterior')).toBeTruthy();
      expect(button('Próxima etapa')).toBeTruthy();
      await goStep(4);
      expect(button('Salvar primeira decisão')).toBeTruthy();
      expect(text()).not.toContain('Salvar rascunho');
      expect(text()).not.toContain('Enviar para revisão');
      page()
        .querySelectorAll('.step-nav svg')
        .forEach((svg) => expect(svg.getAttribute('aria-hidden')).toBe('true'));
    });
  });

  describe('painel de dicas', () => {
    const helpButton = () => page().querySelector<HTMLButtonElement>('#botao-dicas')!;
    const panel = () => page().querySelector<HTMLElement>('#painel-ajuda')!;
    const openHelp = async () => {
      helpButton().click();
      await stable();
    };
    const pressEscape = async (target: Element) => {
      target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await stable();
    };

    it('o botão "Dicas (n de 3)" controla o painel, que começa fechado e oculto', () => {
      expect(helpButton().textContent?.trim()).toBe(`Dicas (0 de ${c.hints.length})`);
      expect(helpButton().getAttribute('aria-expanded')).toBe('false');
      expect(helpButton().getAttribute('aria-controls')).toBe('painel-ajuda');
      expect(helpButton().querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
      expect(panel().hidden).toBe(true);
    });

    it('fica logo depois do cabeçalho e antes do conteúdo, sem ser modal', () => {
      const hero = page().querySelector('header.challenge-hero')!;
      expect(hero.nextElementSibling).toBe(panel());
      expect(panel().tagName).toBe('ASIDE');
      expect(panel().getAttribute('aria-modal')).toBeNull();
      expect(panel().getAttribute('role')).toBeNull();
    });

    it('ao abrir, o foco vai para o painel; "Fechar ajuda" fecha e devolve o foco ao botão', async () => {
      await openHelp();
      expect(helpButton().getAttribute('aria-expanded')).toBe('true');
      expect(panel().hidden).toBe(false);
      expect(document.activeElement?.id).toBe('ajuda-titulo');
      expect(panel().contains(document.activeElement)).toBe(true);
      expect(panel().getAttribute('aria-labelledby')).toBe('ajuda-titulo');

      await click('Fechar ajuda');
      expect(panel().hidden).toBe(true);
      expect(helpButton().getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement).toBe(helpButton());
    });

    it('o botão também fecha o painel aberto', async () => {
      await openHelp();
      await openHelp();
      expect(panel().hidden).toBe(true);
      expect(document.activeElement).toBe(helpButton());
    });

    it('Esc com o foco dentro do painel fecha e devolve o foco; fora dele, não faz nada', async () => {
      await openHelp();
      await pressEscape(page().querySelector('#f-invest')!);
      expect(panel().hidden).toBe(false);

      await pressEscape(document.activeElement!);
      expect(panel().hidden).toBe(true);
      expect(document.activeElement).toBe(helpButton());
    });

    it('só tem dicas: sem assistente e sem abas', async () => {
      await openHelp();
      expect(panel().textContent).not.toContain('Assistente');
      expect(panel().querySelector('[role="group"], [role="tablist"], textarea')).toBeNull();
      expect(panel().textContent).toContain(
        `0 de ${c.hints.length} abertas. Pedir dica não reduz a recompensa.`,
      );
    });

    it('libera as dicas no painel e atualiza o contador; depois da última, o foco vai ao título', async () => {
      await openHelp();
      await click(`Ver dica 1 de ${c.hints.length}`);
      expect(panel().querySelector('.hint-list')?.textContent).toContain(`Dica 1. ${c.hints[0]}`);
      expect(helpButton().textContent?.trim()).toBe(`Dicas (1 de ${c.hints.length})`);
      await click(`Ver dica 2 de ${c.hints.length}`);
      await click(`Ver dica 3 de ${c.hints.length}`);
      expect(panel().querySelectorAll('.hint-list li')).toHaveLength(3);
      expect(document.activeElement?.id).toBe('ajuda-titulo');
      expect(panel().textContent).toContain('3 de 3 abertas.');
    });

    it('as dicas fora do painel saíram da tela', () => {
      expect(page().querySelector('.hints')).toBeNull();
      expect(page().querySelectorAll('.hint-list')).toHaveLength(1);
      expect(page().querySelector('.hint-list')?.closest('#painel-ajuda')).toBe(panel());
    });

    it('as dicas abertas ficam guardadas por desafio, e trocar de desafio fecha o painel', async () => {
      const other = otherIds[0];
      await openHelp();
      await click('Ver dica 1 de 3');
      await harness.navigateByUrl(`/desafio/${other}`);
      expect(panel().hidden).toBe(true);
      expect(helpButton().getAttribute('aria-expanded')).toBe('false');
      expect(helpButton().textContent?.trim()).toBe('Dicas (0 de 3)');
      await harness.navigateByUrl(`/desafio/${readyId}`);
      expect(helpButton().textContent?.trim()).toBe('Dicas (1 de 3)');
      expect(panel().textContent).toContain(c.hints[0]);
    });

    it('sair da tela fecha o painel', async () => {
      await openHelp();
      await harness.navigateByUrl('/trilhas');
      await harness.navigateByUrl(`/desafio/${readyId}`);
      expect(panel().hidden).toBe(true);
    });

    it('só aparece na fase de resposta: ao enviar, o painel fecha e o botão sai', async () => {
      await fill('complete');
      await saveFirstDecision();
      await openHelp();
      await click('Enviar');
      expect(progress().phase).toBe('result');
      expect(page().querySelector('#botao-dicas')).toBeNull();
      expect(page().querySelector('#painel-ajuda')).toBeNull();
    });
  });

  describe('trilha de progresso', () => {
    const name = (n: number) => stepButton(n).textContent?.replace(/\s+/g, ' ').trim();
    const trail = () => page().querySelector('nav.trail')!;

    it('continua com os nomes "N. Nome", e a etapa 5 fechada até salvar', () => {
      expect([1, 2, 3, 4].map(name)).toEqual(
        rawContent.steps.slice(0, 4).map((s, i) => `${i + 1}. ${s.name}`),
      );
      expect(name(5)).toBe(`5. ${rawContent.steps[4].name} (fechada)`);
      expect(stepButton(5).disabled).toBe(true);
      expect(stepButton(1).getAttribute('aria-current')).toBe('step');
      expect(page().querySelectorAll('[aria-current="step"]')).toHaveLength(1);
      expect(stepButton(5).querySelector('.trail-node path')?.getAttribute('d')).toContain(
        'M6 11h12v9H6z',
      );
      expect(trail().querySelectorAll('.trail-check')).toHaveLength(0);
    });

    it('depois de salvar, 1 a 4 ficam "(salva)" com marca, e o portão abre sem cadeado', async () => {
      await fill('complete');
      await saveFirstDecision();
      expect([1, 2, 3, 4].map(name)).toEqual(
        rawContent.steps.slice(0, 4).map((s, i) => `${i + 1}. ${s.name} (salva)`),
      );
      expect(name(5)).toBe(`5. ${rawContent.steps[4].name}`);
      expect(stepButton(5).disabled).toBe(false);
      expect(stepButton(5).classList).toContain('open');
      expect(stepButton(5).getAttribute('aria-current')).toBe('step');
      expect(stepButton(5).querySelector('.trail-node path')?.getAttribute('d')).not.toContain(
        'M6 11h12v9H6z',
      );
      expect(trail().querySelectorAll('.trail-check')).toHaveLength(4);
      [1, 2, 3, 4].forEach((n) =>
        expect(stepButton(n).querySelector('.trail-check')).not.toBeNull(),
      );
    });

    it('navega pelos botões da trilha, que marcam a etapa atual', async () => {
      await goStep(3);
      expect(progress().step).toBe(3);
      expect(stepButton(3).getAttribute('aria-current')).toBe('step');
      expect(stepButton(1).getAttribute('aria-current')).toBeNull();
      expect(document.activeElement?.id).toBe('etapa-titulo');
      stepButton(5).click();
      await stable();
      expect(progress().step).toBe(3);
    });

    it('ícones, linha e avatar ficam fora da leitura de tela', () => {
      trail()
        .querySelectorAll('svg')
        .forEach((svg) => expect(svg.closest('[aria-hidden="true"]')).not.toBeNull());
      expect(trail().querySelector('.trail-line')?.getAttribute('aria-hidden')).toBe('true');
    });

    it('o avatar salvo fica só sobre a etapa atual e acompanha a troca de etapa', async () => {
      expect(state.saveAvatar({ ...state.avatar(), kind: 'robot' })).toBe('saved');
      await stable();
      const avatars = () => Array.from(trail().querySelectorAll('.trail-avatar'));
      expect(avatars()).toHaveLength(1);
      expect(avatars()[0].closest('button')).toBe(stepButton(1));
      expect(avatars()[0].getAttribute('aria-hidden')).toBe('true');
      const drawing = harness.fixture.debugElement.query(By.directive(DemoAvatarDrawing));
      expect(drawing.componentInstance.avatar()).toEqual(state.avatar());
      expect(drawing.nativeElement.closest('[aria-hidden="true"]')).not.toBeNull();

      await goStep(2);
      expect(avatars()).toHaveLength(1);
      expect(avatars()[0].closest('button')).toBe(stepButton(2));
      // O nome da etapa continua sem o nome do avatar.
      expect(name(2)).toBe(`2. ${rawContent.steps[1].name}`);
    });
  });
});
