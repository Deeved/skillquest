// Tipos do conteúdo fictício da demonstração. O texto fica só em content/.
import rawContent from './content/demo-content.json';

export interface DemoTrack {
  technology: string;
  whatItDoes: string;
  howYouTakePart: string;
  topicsNote: string;
  topics: string[];
}

export interface DemoReward {
  competency: string;
  avatarItem: string;
}

export interface DemoChallenge {
  id: string;
  role: string;
  title: string;
  request: string;
  track: DemoTrack;
  reward: DemoReward;
}

export interface DemoContent {
  notice: string;
  challenges: DemoChallenge[];
}

export const demoContent: DemoContent = rawContent;
