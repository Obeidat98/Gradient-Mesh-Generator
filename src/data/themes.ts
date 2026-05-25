import type { Theme } from '../types';

export const LIBRARY_THEMES: Theme[] = [
  // ─── COSMIC ──────────────────────────────────────────────────────────────────
  {
    id: 'aurora-borealis',
    name: 'Aurora Borealis',
    category: 'Cosmic',
    tags: ['greens', 'purples', 'blues', 'ethereal', 'space'],
    settings: {
      colors: ['#a855f7', '#ec4899', '#3b82f6', '#10b981', '#f59e0b'],
      blur: 70, intensity: 0.9, radius: 0.85, speed: 0.3, seed: 42,
      bgColor: '#03080f',
    },
  },
  {
    id: 'nebula-core',
    name: 'Nebula Core',
    category: 'Cosmic',
    tags: ['purple', 'magenta', 'gold', 'deep'],
    settings: {
      colors: ['#9b27af', '#e91e8c', '#ffc107', '#7b1fa2', '#f44336'],
      blur: 90, intensity: 1.1, radius: 1.0, speed: 0.2, seed: 137,
      bgColor: '#08030f',
    },
  },
  {
    id: 'galaxy-spiral',
    name: 'Galaxy Spiral',
    category: 'Cosmic',
    tags: ['blue', 'indigo', 'pink', 'deep space'],
    settings: {
      colors: ['#1a237e', '#7b1fa2', '#e91e63', '#ff5722', '#3f51b5'],
      blur: 80, intensity: 1.0, radius: 0.9, speed: 0.25, seed: 256,
      bgColor: '#050510',
    },
  },
  {
    id: 'supernova-burst',
    name: 'Supernova Burst',
    category: 'Cosmic',
    tags: ['yellow', 'white', 'orange', 'bright', 'explosive'],
    settings: {
      colors: ['#fff176', '#ff6f00', '#ffffff', '#f57f17', '#ffeb3b'],
      blur: 60, intensity: 1.3, radius: 1.1, speed: 0.5, seed: 88,
      bgColor: '#0a0520',
    },
  },
  {
    id: 'pulsar-wave',
    name: 'Pulsar Wave',
    category: 'Cosmic',
    tags: ['cyan', 'white', 'electric', 'fast', 'blue'],
    settings: {
      colors: ['#00e5ff', '#0050ff', '#ffffff', '#18ffff', '#40c4ff'],
      blur: 50, intensity: 1.2, radius: 0.75, speed: 0.6, seed: 314,
      bgColor: '#000814',
    },
  },
  {
    id: 'cosmic-drift',
    name: 'Cosmic Drift',
    category: 'Cosmic',
    tags: ['purple', 'teal', 'dark', 'slow', 'deep'],
    settings: {
      colors: ['#4a148c', '#006064', '#0d47a1', '#880e4f', '#1a237e'],
      blur: 100, intensity: 0.85, radius: 1.1, speed: 0.15, seed: 512,
      bgColor: '#020210',
    },
  },
  {
    id: 'stardust-trail',
    name: 'Stardust Trail',
    category: 'Cosmic',
    tags: ['soft', 'purple', 'gold', 'pink', 'dreamy'],
    settings: {
      colors: ['#e8b4b8', '#b39ddb', '#ffe082', '#f48fb1', '#c5e1a5'],
      blur: 75, intensity: 0.8, radius: 0.9, speed: 0.2, seed: 177,
      bgColor: '#0c0a1e',
    },
  },
  {
    id: 'event-horizon',
    name: 'Event Horizon',
    category: 'Cosmic',
    tags: ['cyan', 'purple', 'red', 'vivid', 'dark'],
    settings: {
      colors: ['#00e5ff', '#7c4dff', '#ff1744', '#00bcd4', '#651fff'],
      blur: 45, intensity: 1.4, radius: 0.7, speed: 0.35, seed: 666,
      bgColor: '#000000',
    },
  },
  {
    id: 'andromeda-glow',
    name: 'Andromeda Glow',
    category: 'Cosmic',
    tags: ['pink', 'blue', 'silver', 'gentle', 'galaxy'],
    settings: {
      colors: ['#f8bbd0', '#90caf9', '#e1bee7', '#b3e5fc', '#fce4ec'],
      blur: 95, intensity: 0.75, radius: 1.05, speed: 0.18, seed: 731,
      bgColor: '#050318',
    },
  },

  // ─── NATURE ──────────────────────────────────────────────────────────────────
  {
    id: 'forest-canopy',
    name: 'Forest Canopy',
    category: 'Nature',
    tags: ['green', 'lime', 'emerald', 'organic'],
    settings: {
      colors: ['#1b5e20', '#76ff03', '#33691e', '#b8f5a0', '#4caf50'],
      blur: 80, intensity: 0.9, radius: 0.9, speed: 0.2, seed: 101,
      bgColor: '#071a05',
    },
  },
  {
    id: 'tropical-sunset',
    name: 'Tropical Sunset',
    category: 'Nature',
    tags: ['orange', 'pink', 'coral', 'warm', 'vibrant'],
    settings: {
      colors: ['#ff5722', '#ff9800', '#e91e63', '#ff6f00', '#ffc107'],
      blur: 65, intensity: 1.0, radius: 0.85, speed: 0.35, seed: 200,
      bgColor: '#1a0a05',
    },
  },
  {
    id: 'ocean-depths',
    name: 'Ocean Depths',
    category: 'Nature',
    tags: ['blue', 'teal', 'cyan', 'deep', 'water'],
    settings: {
      colors: ['#0652dd', '#1289a7', '#12cbc4', '#c4e538', '#006266'],
      blur: 85, intensity: 0.85, radius: 0.95, speed: 0.25, seed: 300,
      bgColor: '#010e1a',
    },
  },
  {
    id: 'desert-dunes',
    name: 'Desert Dunes',
    category: 'Nature',
    tags: ['tan', 'orange', 'brown', 'earth', 'warm'],
    settings: {
      colors: ['#c9a227', '#e07c24', '#d4875f', '#f5c843', '#b87333'],
      blur: 70, intensity: 0.95, radius: 0.8, speed: 0.15, seed: 400,
      bgColor: '#120a04',
    },
  },
  {
    id: 'cherry-blossom',
    name: 'Cherry Blossom',
    category: 'Nature',
    tags: ['pink', 'lavender', 'soft', 'spring'],
    settings: {
      colors: ['#f8b4c8', '#e8a0bf', '#c9b8d4', '#f7cad0', '#d4a7c7'],
      blur: 90, intensity: 0.8, radius: 1.0, speed: 0.2, seed: 500,
      bgColor: '#1a0f18',
    },
  },
  {
    id: 'northern-lights',
    name: 'Northern Lights',
    category: 'Nature',
    tags: ['teal', 'green', 'purple', 'aurora', 'night'],
    settings: {
      colors: ['#00ff88', '#00e5ff', '#7c4dff', '#64ffda', '#1de9b6'],
      blur: 75, intensity: 0.95, radius: 1.0, speed: 0.3, seed: 600,
      bgColor: '#011107',
    },
  },
  {
    id: 'autumn-forest',
    name: 'Autumn Forest',
    category: 'Nature',
    tags: ['red', 'orange', 'yellow', 'brown', 'fall'],
    settings: {
      colors: ['#d32f2f', '#f57c00', '#fdd835', '#8d6e63', '#ff8f00'],
      blur: 70, intensity: 0.95, radius: 0.85, speed: 0.2, seed: 700,
      bgColor: '#130800',
    },
  },
  {
    id: 'misty-mountain',
    name: 'Misty Mountain',
    category: 'Nature',
    tags: ['gray', 'lavender', 'white', 'soft', 'fog'],
    settings: {
      colors: ['#b0bec5', '#90a4ae', '#ce93d8', '#e0e0e0', '#b39ddb'],
      blur: 110, intensity: 0.65, radius: 1.1, speed: 0.15, seed: 800,
      bgColor: '#0c0c14',
    },
  },

  // ─── NEON ─────────────────────────────────────────────────────────────────────
  {
    id: 'neon-city-rain',
    name: 'Neon City Rain',
    category: 'Neon',
    tags: ['hot pink', 'cyan', 'purple', 'vivid', 'electric'],
    settings: {
      colors: ['#ff0090', '#00ffff', '#7700ff', '#ff00ff', '#00ff44'],
      blur: 55, intensity: 1.3, radius: 0.7, speed: 0.5, seed: 901,
      bgColor: '#000508',
    },
  },
  {
    id: 'synthwave-drive',
    name: 'Synthwave Drive',
    category: 'Neon',
    tags: ['purple', 'magenta', 'blue', '80s', 'retro'],
    settings: {
      colors: ['#cc00ff', '#ff006e', '#0044ff', '#ff44cc', '#0099ff'],
      blur: 60, intensity: 1.2, radius: 0.8, speed: 0.4, seed: 1001,
      bgColor: '#06001a',
    },
  },
  {
    id: 'blade-runner',
    name: 'Blade Runner',
    category: 'Neon',
    tags: ['blue', 'orange', 'amber', 'dark', 'cinematic'],
    settings: {
      colors: ['#0044ff', '#ff6600', '#ffaa00', '#0088ff', '#ff3300'],
      blur: 65, intensity: 1.1, radius: 0.75, speed: 0.35, seed: 1100,
      bgColor: '#03020a',
    },
  },
  {
    id: 'cyberpunk-2077',
    name: 'Cyberpunk 2077',
    category: 'Neon',
    tags: ['yellow', 'cyan', 'magenta', 'electric', 'urban'],
    settings: {
      colors: ['#ffee00', '#00aaff', '#ff00aa', '#44ffdd', '#ffaa00'],
      blur: 50, intensity: 1.3, radius: 0.7, speed: 0.55, seed: 1200,
      bgColor: '#010610',
    },
  },
  {
    id: 'vaporwave-dream',
    name: 'Vaporwave Dream',
    category: 'Neon',
    tags: ['pink', 'purple', 'teal', 'retro', 'pastel neon'],
    settings: {
      colors: ['#ff71ce', '#b967ff', '#01cdfe', '#05ffa1', '#fffb96'],
      blur: 80, intensity: 0.9, radius: 0.9, speed: 0.3, seed: 1300,
      bgColor: '#0e0018',
    },
  },
  {
    id: 'matrix-cascade',
    name: 'Matrix Cascade',
    category: 'Neon',
    tags: ['green', 'dark', 'hacker', 'monochrome'],
    settings: {
      colors: ['#00ff41', '#008f11', '#39ff14', '#0d7a0d', '#76ff03'],
      blur: 55, intensity: 1.2, radius: 0.65, speed: 0.7, seed: 1400,
      bgColor: '#001a00',
    },
  },
  {
    id: 'tron-grid',
    name: 'Tron Grid',
    category: 'Neon',
    tags: ['electric blue', 'white', 'cyan', 'sci-fi'],
    settings: {
      colors: ['#00e5ff', '#0099cc', '#ffffff', '#0055aa', '#00bbff'],
      blur: 45, intensity: 1.4, radius: 0.65, speed: 0.6, seed: 1500,
      bgColor: '#000c15',
    },
  },
  {
    id: 'neon-pulse',
    name: 'Neon Pulse',
    category: 'Neon',
    tags: ['multi', 'bright', 'vivid', 'rgb'],
    settings: {
      colors: ['#ff00ff', '#00ffff', '#ff0090', '#7700ff', '#00ff88'],
      blur: 50, intensity: 1.35, radius: 0.72, speed: 0.5, seed: 1600,
      bgColor: '#020005',
    },
  },

  // ─── PASTEL ───────────────────────────────────────────────────────────────────
  {
    id: 'cotton-candy',
    name: 'Cotton Candy',
    category: 'Pastel',
    tags: ['pink', 'blue', 'lavender', 'soft', 'sweet'],
    settings: {
      colors: ['#ffb3d1', '#b3d9ff', '#e8b3ff', '#b3ffda', '#ffd9b3'],
      blur: 90, intensity: 0.7, radius: 1.1, speed: 0.2, seed: 1700,
      bgColor: '#0f0c16',
    },
  },
  {
    id: 'dreamy-clouds',
    name: 'Dreamy Clouds',
    category: 'Pastel',
    tags: ['white', 'lilac', 'blue', 'gentle', 'airy'],
    settings: {
      colors: ['#e8f4f8', '#c5e8f0', '#d8c5f0', '#f0e8c5', '#c5f0e8'],
      blur: 110, intensity: 0.6, radius: 1.2, speed: 0.15, seed: 1800,
      bgColor: '#0d1020',
    },
  },
  {
    id: 'spring-garden',
    name: 'Spring Garden',
    category: 'Pastel',
    tags: ['pink', 'green', 'yellow', 'fresh', 'floral'],
    settings: {
      colors: ['#ffb3c6', '#b3ffb3', '#ffe0b3', '#b3e0ff', '#ffb3ff'],
      blur: 85, intensity: 0.75, radius: 1.0, speed: 0.22, seed: 1900,
      bgColor: '#0e1208',
    },
  },
  {
    id: 'bubblegum-pop',
    name: 'Bubblegum Pop',
    category: 'Pastel',
    tags: ['pink', 'magenta', 'orchid', 'fun', 'playful'],
    settings: {
      colors: ['#ff69b4', '#da70d6', '#ff9fd8', '#ee82ee', '#ffaad4'],
      blur: 80, intensity: 0.85, radius: 0.95, speed: 0.28, seed: 2100,
      bgColor: '#130a18',
    },
  },
  {
    id: 'morning-dew',
    name: 'Morning Dew',
    category: 'Pastel',
    tags: ['green', 'blue', 'white', 'calm', 'fresh'],
    settings: {
      colors: ['#c8e6c9', '#b2ebf2', '#e8eaf6', '#f3e5f5', '#e0f7fa'],
      blur: 100, intensity: 0.65, radius: 1.15, speed: 0.15, seed: 2200,
      bgColor: '#0a1010',
    },
  },
  {
    id: 'lavender-fields',
    name: 'Lavender Fields',
    category: 'Pastel',
    tags: ['purple', 'lavender', 'lilac', 'floral', 'soft'],
    settings: {
      colors: ['#ce93d8', '#ba68c8', '#9c27b0', '#e1bee7', '#b39ddb'],
      blur: 85, intensity: 0.8, radius: 1.0, speed: 0.22, seed: 2300,
      bgColor: '#0e0814',
    },
  },
  {
    id: 'macaron-pastels',
    name: 'Macaron Pastels',
    category: 'Pastel',
    tags: ['multi', 'soft', 'balanced', 'dessert'],
    settings: {
      colors: ['#ffc5e0', '#c5e0ff', '#c5ffc5', '#ffe0c5', '#e0c5ff'],
      blur: 95, intensity: 0.72, radius: 1.05, speed: 0.18, seed: 2000,
      bgColor: '#101018',
    },
  },
  {
    id: 'pastel-haze',
    name: 'Pastel Haze',
    category: 'Pastel',
    tags: ['rose', 'peach', 'mint', 'sky', 'gentle'],
    settings: {
      colors: ['#ffb3ba', '#ffdfba', '#ffffba', '#baffc9', '#bae1ff'],
      blur: 100, intensity: 0.68, radius: 1.1, speed: 0.18, seed: 2400,
      bgColor: '#0c0c10',
    },
  },

  // ─── FIRE ─────────────────────────────────────────────────────────────────────
  {
    id: 'ember-glow',
    name: 'Ember Glow',
    category: 'Fire',
    tags: ['red', 'orange', 'yellow', 'heat', 'warm'],
    settings: {
      colors: ['#ff4500', '#ff8c00', '#ffd700', '#ff6347', '#ff0000'],
      blur: 70, intensity: 1.2, radius: 0.9, speed: 0.5, seed: 2500,
      bgColor: '#100500',
    },
  },
  {
    id: 'lava-flow',
    name: 'Lava Flow',
    category: 'Fire',
    tags: ['dark red', 'orange', 'slow', 'molten'],
    settings: {
      colors: ['#b71c1c', '#e64a19', '#ff5722', '#ff6f00', '#880e4f'],
      blur: 75, intensity: 1.1, radius: 0.95, speed: 0.3, seed: 2600,
      bgColor: '#0a0000',
    },
  },
  {
    id: 'golden-hour',
    name: 'Golden Hour',
    category: 'Fire',
    tags: ['gold', 'amber', 'orange', 'warm', 'sunset'],
    settings: {
      colors: ['#ffd700', '#ff8c00', '#ff4500', '#ffa500', '#ffec8b'],
      blur: 65, intensity: 1.05, radius: 0.85, speed: 0.25, seed: 2700,
      bgColor: '#140800',
    },
  },
  {
    id: 'inferno-core',
    name: 'Inferno Core',
    category: 'Fire',
    tags: ['red', 'yellow', 'white', 'intense', 'fast'],
    settings: {
      colors: ['#ff0000', '#ff8800', '#ffff00', '#ff4400', '#ffffff'],
      blur: 55, intensity: 1.4, radius: 0.8, speed: 0.6, seed: 2800,
      bgColor: '#080000',
    },
  },
  {
    id: 'phoenix-rise',
    name: 'Phoenix Rise',
    category: 'Fire',
    tags: ['orange', 'red', 'gold', 'dramatic', 'mythic'],
    settings: {
      colors: ['#ff6600', '#cc2200', '#ffaa00', '#ff9900', '#dd5500'],
      blur: 70, intensity: 1.15, radius: 0.9, speed: 0.4, seed: 2900,
      bgColor: '#100300',
    },
  },
  {
    id: 'sunset-blaze',
    name: 'Sunset Blaze',
    category: 'Fire',
    tags: ['pink', 'orange', 'coral', 'vibrant', 'evening'],
    settings: {
      colors: ['#ff6b6b', '#feca57', '#ff9ff3', '#ee5a24', '#ff9f43'],
      blur: 80, intensity: 1.0, radius: 1.0, speed: 0.3, seed: 3000,
      bgColor: '#140808',
    },
  },

  // ─── ICE ──────────────────────────────────────────────────────────────────────
  {
    id: 'arctic-dawn',
    name: 'Arctic Dawn',
    category: 'Ice',
    tags: ['white', 'light blue', 'cyan', 'cold', 'pure'],
    settings: {
      colors: ['#e3f2fd', '#90caf9', '#29b6f6', '#b3e5fc', '#e1f5fe'],
      blur: 100, intensity: 0.7, radius: 1.1, speed: 0.18, seed: 3100,
      bgColor: '#03101a',
    },
  },
  {
    id: 'glacier-drift',
    name: 'Glacier Drift',
    category: 'Ice',
    tags: ['deep blue', 'cyan', 'teal', 'cool', 'flowing'],
    settings: {
      colors: ['#0288d1', '#00acc1', '#006064', '#80deea', '#b2ebf2'],
      blur: 85, intensity: 0.9, radius: 0.95, speed: 0.2, seed: 3200,
      bgColor: '#010e18',
    },
  },
  {
    id: 'frozen-midnight',
    name: 'Frozen Midnight',
    category: 'Ice',
    tags: ['indigo', 'slate', 'periwinkle', 'night', 'cold'],
    settings: {
      colors: ['#1a237e', '#283593', '#7986cb', '#9fa8da', '#5c6bc0'],
      blur: 90, intensity: 0.8, radius: 1.0, speed: 0.15, seed: 3300,
      bgColor: '#040614',
    },
  },
  {
    id: 'crystal-cave',
    name: 'Crystal Cave',
    category: 'Ice',
    tags: ['teal', 'cyan', 'aqua', 'gem', 'vivid'],
    settings: {
      colors: ['#00bcd4', '#00acc1', '#00838f', '#4dd0e1', '#80deea'],
      blur: 70, intensity: 1.0, radius: 0.85, speed: 0.25, seed: 3400,
      bgColor: '#010810',
    },
  },
  {
    id: 'ice-storm',
    name: 'Ice Storm',
    category: 'Ice',
    tags: ['gray', 'silver', 'blue', 'cold', 'turbulent'],
    settings: {
      colors: ['#78909c', '#b0bec5', '#cfd8dc', '#90a4ae', '#eceff1'],
      blur: 80, intensity: 0.75, radius: 1.05, speed: 0.35, seed: 3500,
      bgColor: '#080c10',
    },
  },
  {
    id: 'polar-mist',
    name: 'Polar Mist',
    category: 'Ice',
    tags: ['white', 'pale blue', 'silver', 'barely-there', 'serene'],
    settings: {
      colors: ['#e8f4f8', '#b3d9f0', '#8ec8e8', '#d0eaf5', '#a8d8f0'],
      blur: 110, intensity: 0.6, radius: 1.2, speed: 0.12, seed: 3600,
      bgColor: '#050c14',
    },
  },

  // ─── DARK ─────────────────────────────────────────────────────────────────────
  {
    id: 'midnight-elegance',
    name: 'Midnight Elegance',
    category: 'Dark',
    tags: ['deep purple', 'indigo', 'dark', 'moody', 'premium'],
    settings: {
      colors: ['#4a148c', '#1a237e', '#880e4f', '#0d47a1', '#311b92'],
      blur: 95, intensity: 0.9, radius: 1.05, speed: 0.2, seed: 3700,
      bgColor: '#020108',
    },
  },
  {
    id: 'shadow-play',
    name: 'Shadow Play',
    category: 'Dark',
    tags: ['gray', 'purple', 'red', 'dark', 'mysterious'],
    settings: {
      colors: ['#424242', '#6a1b9a', '#b71c1c', '#37474f', '#4a148c'],
      blur: 90, intensity: 0.8, radius: 1.0, speed: 0.18, seed: 3800,
      bgColor: '#050505',
    },
  },
  {
    id: 'gothic-rose',
    name: 'Gothic Rose',
    category: 'Dark',
    tags: ['dark red', 'black', 'dark purple', 'dramatic'],
    settings: {
      colors: ['#880e4f', '#4a148c', '#b71c1c', '#6a1b9a', '#c62828'],
      blur: 85, intensity: 0.95, radius: 0.9, speed: 0.22, seed: 3900,
      bgColor: '#030007',
    },
  },
  {
    id: 'noir-haze',
    name: 'Noir Haze',
    category: 'Dark',
    tags: ['near-black', 'blue-gray', 'minimal', 'subtle'],
    settings: {
      colors: ['#263238', '#37474f', '#455a64', '#546e7a', '#607d8b'],
      blur: 110, intensity: 0.7, radius: 1.15, speed: 0.12, seed: 4000,
      bgColor: '#030507',
    },
  },
  {
    id: 'dark-abyss',
    name: 'Dark Abyss',
    category: 'Dark',
    tags: ['dark teal', 'deep green', 'void', 'deep'],
    settings: {
      colors: ['#003333', '#004444', '#006666', '#002222', '#005555'],
      blur: 100, intensity: 0.85, radius: 1.0, speed: 0.15, seed: 4100,
      bgColor: '#010808',
    },
  },
  {
    id: 'dusk-horizon',
    name: 'Dusk Horizon',
    category: 'Dark',
    tags: ['navy', 'rose', 'peach', 'evening', 'cinematic'],
    settings: {
      colors: ['#2d3561', '#c05c7e', '#f3826f', '#ffb961', '#a8d8ea'],
      blur: 85, intensity: 0.88, radius: 0.95, speed: 0.22, seed: 4200,
      bgColor: '#07070f',
    },
  },
  {
    id: 'void-bloom',
    name: 'Void Bloom',
    category: 'Dark',
    tags: ['dark purple', 'green', 'mysterious', 'alien'],
    settings: {
      colors: ['#1b0033', '#2a0052', '#003d0a', '#1a1a3d', '#3d0066'],
      blur: 95, intensity: 0.95, radius: 1.0, speed: 0.2, seed: 4300,
      bgColor: '#010104',
    },
  },
];

export const CATEGORY_COLORS: Record<string, string> = {
  Cosmic: '#7c3aed',
  Nature: '#16a34a',
  Neon: '#db2777',
  Pastel: '#9333ea',
  Fire: '#ea580c',
  Ice: '#0284c7',
  Dark: '#475569',
  Custom: '#d97706',
};
