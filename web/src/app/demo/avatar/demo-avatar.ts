import { Component, computed, input } from '@angular/core';
import { demoContent } from '../demo-content';
import {
  AVATAR_BACKGROUND,
  AVATAR_EXPRESSIONS,
  AVATAR_EYES,
  AVATAR_HAIRS,
  AVATAR_HAIR_COLORS,
  AVATAR_HEAD,
  AVATAR_OUTFITS,
  AVATAR_ROBOT_HEAD,
  AVATAR_ROBOT_SKIN,
  AVATAR_SKINS,
  AvatarItemDrawing,
  DemoAvatar,
  drawingFor,
  optionOf,
} from './avatar-parts';

const NO_HAIR = { back: '', front: '', shine: '' };

/** Junta nomes como na fala: "A", "A e B", "A, B e C". */
const joinNames = (names: readonly string[]) =>
  names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' e ' + names.at(-1);

/** Nome do item de cada desafio, vindo do conteúdo (reward.avatarItem). */
export const avatarItemName = (challengeId: string): string =>
  demoContent.challenges.find((c) => c.id === challengeId)?.reward.avatarItem ?? '';

/**
 * Único desenho do avatar: prévia do editor, Meu trabalho e Perfil. Cores fixas em todos os temas.
 * Não usa ids no SVG, para poder aparecer várias vezes na mesma página. O nome acessível cita só os
 * itens vestidos, sem descrever a aparência.
 */
@Component({
  selector: 'app-demo-avatar',
  templateUrl: './demo-avatar.html',
  host: { class: 'avatar-drawing' },
})
export class DemoAvatarDrawing {
  readonly avatar = input.required<DemoAvatar>();
  /** Começo do nome acessível, como "Avatar" ou "Prévia do avatar". */
  readonly label = input('Avatar');

  protected readonly background = AVATAR_BACKGROUND;
  protected readonly robot = computed(() => this.avatar().kind === 'robot');
  protected readonly skin = computed(() =>
    this.robot() ? AVATAR_ROBOT_SKIN : optionOf(AVATAR_SKINS, this.avatar().skin).color,
  );
  protected readonly head = computed(() => (this.robot() ? AVATAR_ROBOT_HEAD : AVATAR_HEAD));
  protected readonly hair = computed(() =>
    this.robot() ? NO_HAIR : optionOf(AVATAR_HAIRS, this.avatar().hair),
  );
  protected readonly hairColor = computed(
    () => optionOf(AVATAR_HAIR_COLORS, this.avatar().hairColor).color,
  );
  protected readonly eyeColor = computed(() => optionOf(AVATAR_EYES, this.avatar().eyes).color);
  protected readonly mouth = computed(() => optionOf(AVATAR_EXPRESSIONS, this.avatar().expression));
  protected readonly outfit = computed(() => optionOf(AVATAR_OUTFITS, this.avatar().outfit).color);
  protected readonly worn = computed(
    () =>
      new Set(
        this.avatar()
          .items.map(drawingFor)
          .filter((d): d is AvatarItemDrawing => !!d),
      ),
  );
  protected readonly name = computed(() => {
    const names = this.avatar().items.map(avatarItemName).filter(Boolean);
    return names.length ? `${this.label()} com ${joinNames(names)}` : `${this.label()} sem itens`;
  });
}
