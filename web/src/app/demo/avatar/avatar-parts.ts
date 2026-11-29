// Opções e traçados do avatar, copiados de content/referencia/B-Avatar e B-Avatar-itens.
// Coordenadas no viewBox 0 0 240 240. Cores fixas em todos os temas.

export interface AvatarOption {
  readonly id: string;
  readonly label: string;
}

export interface AvatarColor extends AvatarOption {
  readonly color: string;
}

export interface AvatarHair extends AvatarOption {
  readonly back: string;
  readonly front: string;
  readonly shine: string;
}

export interface AvatarMouth extends AvatarOption {
  readonly d: string;
  readonly fill: string;
}

const dot = (x: number, y: number, r: number) =>
  'M' +
  (x - r) +
  ' ' +
  y +
  'a' +
  r +
  ' ' +
  r +
  ' 0 1 1 ' +
  2 * r +
  ' 0a' +
  r +
  ' ' +
  r +
  ' 0 1 1 ' +
  -2 * r +
  ' 0z';
const dots = (list: readonly (readonly [number, number, number])[]) =>
  list.map((p) => dot(p[0], p[1], p[2])).join('');

const CAP =
  'M72 108C64 66 88 42 120 42s56 24 48 66c-3-8-5-16-8-26-24 2-56-2-74-14-5 12-11 20-14 40z';
const PULLED = 'M72 108C66 64 90 44 120 44s54 20 48 64c-6-24-20-44-48-44s-42 20-48 44z';
const PARTED = 'M72 112C62 64 90 42 120 42s58 22 48 70c-8-26-24-44-50-54-8 22-24 36-46 54z';

export const AVATAR_KINDS: readonly AvatarOption[] = [
  { id: 'person', label: 'Pessoa' },
  { id: 'robot', label: 'Robô' },
];

export const AVATAR_HAIRS: readonly AvatarHair[] = [
  { id: 'none', label: 'Sem cabelo', back: '', front: '', shine: '' },
  {
    id: 'shaved',
    label: 'Raspado',
    back: '',
    front: 'M74 100C74 66 94 49 120 49s46 17 46 51c-8-20-22-32-46-32s-38 12-46 32z',
    shine: '',
  },
  { id: 'short', label: 'Curto', back: '', front: CAP, shine: 'M96 54q14-8 32-6' },
  {
    id: 'side-part',
    label: 'Risco lateral',
    back: '',
    front:
      'M72 110C62 62 90 40 124 42c32 2 52 26 44 68-3-12-6-22-12-30-22 2-48-6-58-20-2 14-12 24-20 28-3 7-5 14-6 22z',
    shine: 'M112 54q22 12 42 14',
  },
  {
    id: 'quiff',
    label: 'Topete',
    back: '',
    front:
      'M72 108C68 76 78 58 94 52c0-22 30-34 52-24 12 5 14 16 6 22 16 10 22 30 16 58-4-10-5-20-9-28-24 4-54 0-70-12-8 10-13 22-17 40z',
    shine: 'M104 46q14-16 36-12',
  },
  {
    id: 'curly',
    label: 'Cacheado',
    back: '',
    front:
      CAP +
      dots([
        [78, 90, 13],
        [82, 70, 15],
        [97, 56, 16],
        [119, 50, 17],
        [142, 56, 16],
        [157, 70, 15],
        [162, 90, 13],
      ]),
    shine: 'M92 52q6-6 12-3M130 46q8-2 12 4',
  },
  {
    id: 'afro',
    label: 'Black power',
    back: dots([
      [120, 80, 56],
      [76, 74, 25],
      [164, 74, 25],
      [74, 108, 22],
      [166, 108, 22],
      [94, 40, 24],
      [146, 40, 24],
      [120, 32, 24],
    ]),
    front: 'M74 100C74 66 92 48 120 48s46 18 46 52c-10-18-24-28-46-28s-36 10-46 28z',
    shine: 'M84 38q12-12 28-14',
  },
  {
    id: 'bob',
    label: 'Chanel',
    back: 'M66 100C62 58 88 40 120 40s58 18 54 60l4 56c-12 8-26 8-34 2H96c-8 6-22 6-34-2z',
    front: 'M72 110C66 62 92 44 120 44s54 18 48 66c-4-14-6-24-10-30H82c-5 8-7 18-10 30z',
    shine: 'M94 56q16-9 38-6',
  },
  {
    id: 'long-straight',
    label: 'Longo liso',
    back: 'M66 104C60 58 88 40 120 40s60 18 54 64l8 96c-14 8-30 8-42 0h-40c-12 8-28 8-42 0z',
    front: PARTED,
    shine: 'M130 50q20 8 28 26',
  },
  {
    id: 'wavy',
    label: 'Ondulado',
    back: 'M66 100C60 56 88 40 120 40s60 16 54 60c14 18-6 30 6 48s-4 28 4 46c-16 14-34 8-42-2h-44c-8 10-26 16-42 2 8-18-8-28 4-46s-8-30 6-48z',
    front: PARTED,
    shine: 'M130 50q20 8 28 26',
  },
  {
    id: 'ponytail',
    label: 'Rabo de cavalo',
    back: 'M146 56c34-6 52 22 42 52-6 20 2 34 10 44-24 6-46-14-40-40 6-24 0-36-18-42z',
    front: PULLED,
    shine: 'M96 56q14-8 30-7',
  },
  { id: 'bun', label: 'Coque', back: dot(120, 38, 22), front: PULLED, shine: 'M108 26q10-6 20 0' },
  {
    id: 'braids',
    label: 'Tranças',
    back: dots([
      [72, 122, 12],
      [69, 140, 11],
      [67, 157, 10],
      [66, 173, 9],
      [66, 187, 7],
      [168, 122, 12],
      [171, 140, 11],
      [173, 157, 10],
      [174, 173, 9],
      [174, 187, 7],
    ]),
    front: PARTED,
    shine: 'M130 50q20 8 28 26',
  },
  {
    id: 'dreads',
    label: 'Dreads',
    back:
      'M68 96C64 58 90 40 120 40s56 18 52 56v70a7 7 0 0 1-14 0v8a7 7 0 0 1-14 0v-14H96v14a7 7 0 0 1-14 0v-8a7 7 0 0 1-14 0z' +
      dots([
        [70, 100, 8],
        [170, 100, 8],
      ]),
    front:
      CAP +
      dots([
        [88, 62, 10],
        [104, 50, 10],
        [122, 46, 10],
        [140, 52, 10],
        [155, 66, 10],
      ]),
    shine: 'M100 48q6-5 12-3',
  },
];

export const AVATAR_HAIR_COLORS: readonly AvatarColor[] = [
  { id: 'black', label: 'Preto', color: '#1F1714' },
  { id: 'dark-brown', label: 'Castanho escuro', color: '#3F2619' },
  { id: 'brown', label: 'Castanho', color: '#6E4326' },
  { id: 'blond', label: 'Loiro', color: '#D7A545' },
  { id: 'red', label: 'Ruivo', color: '#A8441F' },
  { id: 'gray', label: 'Grisalho', color: '#9A9CA6' },
  { id: 'blue', label: 'Azul', color: '#2F55B8' },
  { id: 'purple', label: 'Roxo', color: '#6B3FA0' },
];

export const AVATAR_SKINS: readonly AvatarColor[] = [
  { id: 'tone-1', label: 'Tom 1', color: '#F6D3B8' },
  { id: 'tone-2', label: 'Tom 2', color: '#E8B58F' },
  { id: 'tone-3', label: 'Tom 3', color: '#CF9468' },
  { id: 'tone-4', label: 'Tom 4', color: '#AD7450' },
  { id: 'tone-5', label: 'Tom 5', color: '#8A5738' },
  { id: 'tone-6', label: 'Tom 6', color: '#5E3A28' },
];

export const AVATAR_EYES: readonly AvatarColor[] = [
  { id: 'dark-brown', label: 'Castanho escuro', color: '#4A2A17' },
  { id: 'brown', label: 'Castanho', color: '#8A5226' },
  { id: 'hazel', label: 'Mel', color: '#B9821F' },
  { id: 'green', label: 'Verde', color: '#3E8E4F' },
  { id: 'blue', label: 'Azul', color: '#3B7DD8' },
  { id: 'gray', label: 'Cinza', color: '#7E8A99' },
];

export const AVATAR_OUTFITS: readonly AvatarColor[] = [
  { id: 'indigo', label: 'Índigo', color: '#3B3FB5' },
  { id: 'green', label: 'Verde', color: '#1E6B45' },
  { id: 'graphite', label: 'Grafite', color: '#3A3F55' },
  { id: 'wine', label: 'Vinho', color: '#7C2D48' },
  { id: 'teal', label: 'Petróleo', color: '#12606B' },
];

export const AVATAR_EXPRESSIONS: readonly AvatarMouth[] = [
  { id: 'smile', label: 'Sorriso', d: 'M106 137q14 12 28 0', fill: 'none' },
  {
    id: 'open-smile',
    label: 'Sorriso aberto',
    d: 'M105 135h30q-3 17-15 17t-15-17z',
    fill: '#FFFFFF',
  },
  { id: 'neutral', label: 'Neutro', d: 'M109 141h22', fill: 'none' },
];

export const AVATAR_ACCESSORIES: readonly AvatarOption[] = [
  { id: 'none', label: 'Nenhum' },
  { id: 'glasses', label: 'Óculos' },
  { id: 'hearing-aid', label: 'Aparelho auditivo' },
];

export const AVATAR_HEAD = 'M74 100c0-32 18-50 46-50s46 18 46 50v12c0 28-22 50-46 50s-46-22-46-50z';
export const AVATAR_ROBOT_HEAD =
  'M92 50h56a18 18 0 0 1 18 18v76a18 18 0 0 1-18 18H92a18 18 0 0 1-18-18V68a18 18 0 0 1 18-18z';
export const AVATAR_ROBOT_SKIN = '#B8C0D0';
/** Fundo do avatar, fixo em todos os temas. */
export const AVATAR_BACKGROUND = '#E5E7FA';

/** Desenho de cada item, pelo id do desafio que o libera. O nome vem do conteúdo. */
export const AVATAR_ITEM_DRAWINGS = {
  back: 'jacket',
  front: 'headphones',
  mobile: 'backpack',
  qa: 'cap',
  po: 'badge',
} as const satisfies Record<string, string>;
export type AvatarItemDrawing = (typeof AVATAR_ITEM_DRAWINGS)[keyof typeof AVATAR_ITEM_DRAWINGS];

export const drawingFor = (challengeId: string): AvatarItemDrawing | undefined =>
  Object.hasOwn(AVATAR_ITEM_DRAWINGS, challengeId)
    ? AVATAR_ITEM_DRAWINGS[challengeId as keyof typeof AVATAR_ITEM_DRAWINGS]
    : undefined;

/** Aparência escolhida no editor. `items` são ids dos desafios cujos itens estão vestidos. */
export interface DemoAvatar {
  readonly kind: string;
  readonly hair: string;
  readonly hairColor: string;
  readonly skin: string;
  readonly eyes: string;
  readonly expression: string;
  readonly outfit: string;
  readonly accessory: string;
  readonly items: readonly string[];
}

/** Avatar inicial e "modelo pronto", como o START da referência. */
export const INITIAL_AVATAR: DemoAvatar = {
  kind: 'person',
  hair: 'short',
  hairColor: 'dark-brown',
  skin: 'tone-3',
  eyes: 'dark-brown',
  expression: 'smile',
  outfit: 'indigo',
  accessory: 'none',
  items: [],
};

/** Listas de opções de cada campo, para validar e sortear. */
export const AVATAR_FIELDS = {
  kind: AVATAR_KINDS,
  hair: AVATAR_HAIRS,
  hairColor: AVATAR_HAIR_COLORS,
  skin: AVATAR_SKINS,
  eyes: AVATAR_EYES,
  expression: AVATAR_EXPRESSIONS,
  outfit: AVATAR_OUTFITS,
  accessory: AVATAR_ACCESSORIES,
} as const satisfies Record<Exclude<keyof DemoAvatar, 'items'>, readonly AvatarOption[]>;
export type AvatarField = keyof typeof AVATAR_FIELDS;

export const optionOf = <T extends AvatarOption>(list: readonly T[], id: string): T =>
  list.find((o) => o.id === id) ?? list[0];

export const sameAvatar = (a: DemoAvatar, b: DemoAvatar): boolean =>
  (Object.keys(AVATAR_FIELDS) as AvatarField[]).every((k) => a[k] === b[k]) &&
  a.items.length === b.items.length &&
  a.items.every((i) => b.items.includes(i));
