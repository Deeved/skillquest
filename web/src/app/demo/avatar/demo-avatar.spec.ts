import { ComponentFixture, TestBed } from '@angular/core/testing';
import rawContent from '../content/demo-content.json';
import { DemoAvatar, INITIAL_AVATAR } from './avatar-parts';
import { DemoAvatarDrawing } from './demo-avatar';

const ids = rawContent.challenges.map((c) => c.id);
const itemName = (id: string) => rawContent.challenges.find((c) => c.id === id)!.reward.avatarItem;
/** Cor característica de cada desenho de item (de referencia/B-Avatar-itens), pelo id do desafio. */
const ITEM_MARK: Record<string, string> = {
  back: '#20243F',
  front: '#12A594',
  mobile: '#8A4B12',
  qa: '#C0392B',
  po: '#E0455A',
};

describe('DemoAvatarDrawing', () => {
  let fixture: ComponentFixture<DemoAvatarDrawing>;

  const svg = () => fixture.nativeElement.querySelector('svg') as SVGSVGElement;
  const has = (selector: string) => svg().querySelector(selector) !== null;
  const draw = async (avatar: DemoAvatar, label?: string) => {
    fixture.componentRef.setInput('avatar', avatar);
    if (label) fixture.componentRef.setInput('label', label);
    await fixture.whenStable();
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(DemoAvatarDrawing);
  });

  it('é uma imagem com nome acessível que cita só os itens vestidos', async () => {
    await draw({ ...INITIAL_AVATAR, accessory: 'hearing-aid', kind: 'robot' });
    expect(svg().getAttribute('role')).toBe('img');
    expect(svg().getAttribute('aria-label')).toBe('Avatar sem itens');
    await draw({ ...INITIAL_AVATAR, items: [ids[2]] });
    expect(svg().getAttribute('aria-label')).toBe(`Avatar com ${itemName(ids[2])}`);
    await draw({ ...INITIAL_AVATAR, accessory: 'glasses', items: ids }, 'Prévia do avatar');
    const names = ids.map(itemName);
    expect(svg().getAttribute('aria-label')).toBe(
      `Prévia do avatar com ${names.slice(0, -1).join(', ')} e ${names.at(-1)}`,
    );
    expect(svg().getAttribute('aria-label')).not.toMatch(/óculos|aparelho|robô|pessoa|tom|cabelo/i);
  });

  it('desenha cada item vestido, e só os vestidos', async () => {
    for (const id of ids) {
      await draw({ ...INITIAL_AVATAR, items: [id] });
      for (const other of ids) {
        expect(has(`[fill="${ITEM_MARK[other]}"], [stroke="${ITEM_MARK[other]}"]`)).toBe(
          other === id,
        );
      }
    }
  });

  it('segue a ordem das camadas: mochila atrás da roupa, boné por último', async () => {
    await draw({ ...INITIAL_AVATAR, items: ids });
    const elements = Array.from(svg().querySelectorAll('*'));
    const index = (sel: string) => elements.indexOf(svg().querySelector(sel)!);
    const outfit = index('path[d^="M40 240c3-40 34-60"]');
    const head = index('path[d^="M74 100c0-32"]');
    expect(index('[fill="#8A4B12"]')).toBeLessThan(outfit); // mochila (atrás)
    expect(index('[fill="#20243F"]')).toBeGreaterThan(outfit); // jaqueta
    expect(index('[fill="#C97A2B"][stroke]')).toBeGreaterThan(index('[fill="#20243F"]')); // alças
    expect(index('[stroke="#E0455A"]')).toBeLessThan(head); // crachá
    expect(index('[fill="#12A594"]')).toBeGreaterThan(head); // fone
    expect(index('[fill="#C0392B"]')).toBeGreaterThan(index('[fill="#12A594"]')); // boné
  });

  it('esconde o brilho da gola quando a jaqueta está vestida', async () => {
    const collar = 'path[d="M101 183c8 17 30 17 38 0"]';
    await draw(INITIAL_AVATAR);
    expect(has(collar)).toBe(true);
    await draw({ ...INITIAL_AVATAR, items: ['back'] });
    expect(has(collar)).toBe(false);
  });

  it('robô: sem orelhas nem cabelo, com antena e cor própria', async () => {
    await draw({ ...INITIAL_AVATAR, kind: 'robot', hair: 'afro' });
    expect(has('circle[cx="74"][cy="112"]')).toBe(false);
    expect(has('path[d="M120 50V30M120 30a4 4 0 1 0 .1 0"]')).toBe(true);
    expect(has('[fill="#B8C0D0"]')).toBe(true);
    expect(has('[fill="#3F2619"]')).toBe(false);
    await draw({ ...INITIAL_AVATAR, hair: 'afro' });
    expect(has('circle[cx="74"][cy="112"]')).toBe(true);
    expect(has('[fill="#3F2619"]')).toBe(true);
    expect(has('[fill="#CF9468"]')).toBe(true);
  });

  it('acessório: óculos ou aparelho auditivo', async () => {
    const glasses = 'rect[x="87"][y="96"]';
    const aid = 'circle[cx="167"][cy="115"]';
    await draw(INITIAL_AVATAR);
    expect([has(glasses), has(aid)]).toEqual([false, false]);
    await draw({ ...INITIAL_AVATAR, accessory: 'glasses' });
    expect([has(glasses), has(aid)]).toEqual([true, false]);
    await draw({ ...INITIAL_AVATAR, accessory: 'hearing-aid' });
    expect([has(glasses), has(aid)]).toEqual([false, true]);
  });

  it('não usa ids nem variáveis de tema', async () => {
    await draw({ ...INITIAL_AVATAR, accessory: 'glasses', items: ids });
    expect(svg().querySelectorAll('[id]')).toHaveLength(0);
    expect(svg().outerHTML).not.toContain('var(');
  });
});
