import { Component, computed, inject, signal } from '@angular/core';
import { DemoStateService } from '../demo-state.service';
import {
  AVATAR_ACCESSORIES,
  AVATAR_EXPRESSIONS,
  AVATAR_EYES,
  AVATAR_FIELDS,
  AVATAR_HAIRS,
  AVATAR_HAIR_COLORS,
  AVATAR_HEAD,
  AVATAR_KINDS,
  AVATAR_OUTFITS,
  AVATAR_SKINS,
  AvatarColor,
  AvatarField,
  AvatarOption,
  DemoAvatar,
  INITIAL_AVATAR,
  drawingFor,
  optionOf,
  sameAvatar,
} from './avatar-parts';
import { DemoAvatarDrawing, avatarItemName } from './demo-avatar';

interface SwatchGroup {
  readonly field: AvatarField;
  readonly name: string;
  readonly titleId: string;
  readonly options: readonly AvatarColor[];
}

interface ChoiceGroup {
  readonly field: AvatarField;
  readonly name: string;
  readonly titleId: string;
  readonly options: readonly AvatarOption[];
}

/** Campos que "Sortear" muda, como na referência; acessório e itens ficam. */
const RANDOM_FIELDS: readonly AvatarField[] = [
  'skin',
  'hair',
  'hairColor',
  'eyes',
  'expression',
  'outfit',
];

/**
 * Editor de avatar da demonstração. Trabalha num rascunho próprio, com prévia; só "Salvar avatar"
 * aplica. Sair da tela sem salvar descarta o rascunho. Nada é gravado no navegador.
 */
@Component({
  selector: 'app-avatar-page',
  imports: [DemoAvatarDrawing],
  templateUrl: './avatar.page.html',
})
export class AvatarPage {
  private readonly state = inject(DemoStateService);

  protected readonly draft = signal<DemoAvatar>(this.state.avatar());
  protected readonly dirty = computed(() => !sameAvatar(this.draft(), this.state.avatar()));
  protected readonly saveStatus = signal('');
  protected readonly robot = computed(() => this.draft().kind === 'robot');

  protected readonly hairs = AVATAR_HAIRS;
  protected readonly head = AVATAR_HEAD;
  protected readonly hairName = computed(() => optionOf(AVATAR_HAIRS, this.draft().hair).label);
  protected readonly hairColor = computed(
    () => optionOf(AVATAR_HAIR_COLORS, this.draft().hairColor).color,
  );
  protected readonly thumbSkin = computed(() => optionOf(AVATAR_SKINS, this.draft().skin).color);

  protected readonly swatchGroups: readonly SwatchGroup[] = [
    {
      field: 'hairColor',
      name: 'Cor do cabelo',
      titleId: 'avatar-cor-cabelo',
      options: AVATAR_HAIR_COLORS,
    },
    { field: 'skin', name: 'Tom de pele', titleId: 'avatar-pele', options: AVATAR_SKINS },
    { field: 'eyes', name: 'Cor dos olhos', titleId: 'avatar-olhos', options: AVATAR_EYES },
    { field: 'outfit', name: 'Cor da roupa', titleId: 'avatar-roupa', options: AVATAR_OUTFITS },
  ];
  protected readonly choiceGroups: readonly ChoiceGroup[] = [
    { field: 'kind', name: 'Tipo', titleId: 'avatar-tipo', options: AVATAR_KINDS },
    {
      field: 'expression',
      name: 'Expressão',
      titleId: 'avatar-expressao',
      options: AVATAR_EXPRESSIONS,
    },
    {
      field: 'accessory',
      name: 'Acessório',
      titleId: 'avatar-acessorio',
      options: AVATAR_ACCESSORIES,
    },
  ];

  /** Os cinco itens, sempre visíveis, na ordem do conteúdo. Nome e desafio vêm do conteúdo. */
  protected readonly items = computed(() => {
    const worn = this.draft().items;
    return this.state.challenges
      .filter((c) => drawingFor(c.id))
      .map((c) => ({
        id: c.id,
        name: avatarItemName(c.id),
        challengeTitle: c.title,
        unlocked: this.state.isItemUnlocked(c.id),
        worn: worn.includes(c.id),
      }));
  });

  protected selectedLabel(field: AvatarField): string {
    return optionOf(AVATAR_FIELDS[field], this.draft()[field]).label;
  }

  protected isSelected(field: AvatarField, id: string): boolean {
    return this.draft()[field] === id;
  }

  /** Escolhe uma opção; escolher um cabelo volta para Pessoa. Id fora da lista é ignorado. */
  protected choose(field: AvatarField, id: string): void {
    if (!AVATAR_FIELDS[field].some((o) => o.id === id)) return;
    this.edit((a) => ({ ...a, [field]: id, ...(field === 'hair' ? { kind: 'person' } : {}) }));
  }

  /** Veste ou tira um item. Item bloqueado não é vestido. */
  protected toggleItem(id: string): void {
    this.edit((a) => {
      if (a.items.includes(id)) return { ...a, items: a.items.filter((i) => i !== id) };
      return this.state.isItemUnlocked(id) ? { ...a, items: [...a.items, id] } : a;
    });
  }

  /** Sorteia a aparência como Pessoa; mantém acessório e itens. Só muda o rascunho. */
  protected randomize(): void {
    this.edit((a) => {
      const next: Record<string, unknown> = { ...a, kind: 'person' };
      for (const f of RANDOM_FIELDS) {
        const list = AVATAR_FIELDS[f];
        next[f] = list[Math.floor(Math.random() * list.length)].id;
      }
      return next as unknown as DemoAvatar;
    });
  }

  /** Volta ao avatar inicial, sem itens. Só muda o rascunho. */
  protected usePreset(): void {
    this.edit(() => INITIAL_AVATAR);
  }

  protected save(): void {
    if (this.state.saveAvatar(this.draft()) === 'saved') {
      this.draft.set(this.state.avatar());
      this.saveStatus.set('Avatar salvo.');
    } else {
      this.saveStatus.set('Não foi possível salvar o avatar. Confira os itens escolhidos.');
    }
  }

  private edit(fn: (a: DemoAvatar) => DemoAvatar): void {
    this.draft.update(fn);
    this.saveStatus.set('');
  }
}
