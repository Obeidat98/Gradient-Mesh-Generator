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
  speedMult: number; // per-point speed multiplier (1.0 = normal)
}

export type DirectionLock = 'free' | 'horizontal' | 'vertical' | 'circular' | 'diagonal';
export type EasingCurve   = 'sine' | 'smooth' | 'elastic' | 'bounce';

export interface RenderOpts {
  blur: number;
  intensity: number;
  radius: number;
  bgColor: string;
  // Animation controls
  directionLock?: DirectionLock;
  easing?: { curve: EasingCurve; strength: number };
  pulse?: { enabled: boolean; size: number; rateN: number; T: number };
  fadeAlpha?: number;   // 0..1 overlay opacity
  fadeColor?: string;   // hex color for fade overlay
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
