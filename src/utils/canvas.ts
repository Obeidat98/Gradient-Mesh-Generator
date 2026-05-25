import type { Point, RenderOpts } from '../types';

export function hexToRgb(hex: string): [number, number, number] {
  const fullHex =
    hex.length === 4
      ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
      : hex;
  const r = parseInt(fullHex.slice(1, 3), 16) || 0;
  const g = parseInt(fullHex.slice(3, 5), 16) || 0;
  const b = parseInt(fullHex.slice(5, 7), 16) || 0;
  return [r, g, b];
}

export function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

export function buildPoints(
  colors: string[],
  seed: number,
  w: number,
  h: number
): Point[] {
  const rng = seededRandom(seed);
  return colors.map((color) => ({
    color,
    x: rng() * w,
    y: rng() * h,
    freqX: 0.3 + rng() * 0.7,
    freqY: 0.3 + rng() * 0.7,
    phaseX: rng() * Math.PI * 2,
    phaseY: rng() * Math.PI * 2,
    rangeX: 0.2 + rng() * 0.35,
    rangeY: 0.2 + rng() * 0.35,
    ampMod: 0.85 + rng() * 0.3,
  }));
}

// Build points whose frequencies are mathematically guaranteed to produce a seamless loop.
//
// Why `T = duration * speed` and not just `duration`:
//   The export pipeline increments `t` by (speed / fps) each frame.
//   After (duration * fps) frames the accumulated time is:
//     t_final = duration × fps × (speed / fps) = duration × speed  ← the real period T
//
// For a seamless loop we need every point to complete exactly N full oscillation
// cycles over T so that position(T) == position(0):
//   sin(T × freqX + phaseX) = sin(phaseX)  →  T × freqX = 2π × n
//   freqX = 2π × n / T   (n is the nearest positive integer to rawFreqX × T / 2π)
//
// The phase terms (phaseX, phaseY) are irrelevant to periodicity — they only shift
// *when* within the cycle the peak occurs, not whether the loop closes.
export function buildSeamlessPoints(
  colors: string[],
  seed: number,
  w: number,
  h: number,
  duration: number,
  speed: number
): Point[] {
  // T = total phase accumulated by `t` over the full export
  const T = duration * speed;

  const rng = seededRandom(seed);
  return colors.map((color) => {
    const x       = rng() * w;
    const y       = rng() * h;
    const rawFX   = 0.3 + rng() * 0.7;
    const rawFY   = 0.3 + rng() * 0.7;
    const phaseX  = rng() * Math.PI * 2;
    const phaseY  = rng() * Math.PI * 2;
    const rangeX  = 0.2 + rng() * 0.35;
    const rangeY  = 0.2 + rng() * 0.35;
    const ampMod  = 0.85 + rng() * 0.3;

    // Round to nearest harmonic — minimum 1 so blobs always move
    const n = Math.max(1, Math.round((rawFX * T) / (2 * Math.PI)));
    const m = Math.max(1, Math.round((rawFY * T) / (2 * Math.PI)));

    return {
      color, x, y,
      freqX: (n * 2 * Math.PI) / T,
      freqY: (m * 2 * Math.PI) / T,
      phaseX, phaseY, rangeX, rangeY, ampMod,
    };
  });
}

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  points: Point[],
  t: number,
  w: number,
  h: number,
  opts: RenderOpts
) {
  const { blur, intensity, radius, bgColor } = opts;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.filter = blur > 0 ? `blur(${blur}px)` : 'none';

  for (const p of points) {
    const px = w / 2 + Math.sin(t * p.freqX + p.phaseX) * (p.rangeX * w);
    const py = h / 2 + Math.cos(t * p.freqY + p.phaseY) * (p.rangeY * h);
    const r = radius * Math.min(w, h) * p.ampMod;
    const [rr, gg, bb] = hexToRgb(p.color);
    const grad = ctx.createRadialGradient(px, py, 0, px, py, r);
    grad.addColorStop(0, `rgba(${rr},${gg},${bb},${intensity})`);
    grad.addColorStop(0.5, `rgba(${rr},${gg},${bb},${intensity * 0.4})`);
    grad.addColorStop(1, `rgba(${rr},${gg},${bb},0)`);
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.restore();
}

// CSS approximation of the gradient mesh — used for theme card thumbnails
export function themeGradientCSS(colors: string[], bgColor: string): string {
  const positions = [
    [28, 38], [72, 32], [55, 68], [18, 62], [82, 58],
    [42, 18], [65, 82], [12, 78], [88, 22], [50, 50],
  ];
  const stops = colors.slice(0, 6).map((color, i) => {
    const [x, y] = positions[i % positions.length];
    return `radial-gradient(ellipse at ${x}% ${y}%, ${color}cc 0%, transparent 62%)`;
  });
  return [...stops, bgColor].join(', ');
}
