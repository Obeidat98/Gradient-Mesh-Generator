export interface Point {
  color: string;
  x: number;
  y: number;
  freqX: number;
  freqY: number;
  phaseX: number;
  phaseY: number;
  rangeX: number;
  rangeY: number;
  ampMod: number;
}

export interface RenderOpts {
  blur: number;
  intensity: number;
  radius: number;
  bgColor: string;
}

export type ThemeCategory = 'Cosmic' | 'Nature' | 'Neon' | 'Pastel' | 'Fire' | 'Ice' | 'Dark' | 'Custom';

export interface ThemeSettings {
  colors: string[];
  blur: number;
  intensity: number;
  radius: number;
  speed: number;
  seed: number;
  bgColor: string;
}

export interface Theme {
  id: string;
  name: string;
  category: ThemeCategory;
  settings: ThemeSettings;
  tags?: string[];
}

export interface CustomTheme extends Theme {
  category: 'Custom';
  savedAt: string;
}
