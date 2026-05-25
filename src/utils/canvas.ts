import type { Point, RenderOpts, EasingCurve } from '../types';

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

// ── Easing helper ─────────────────────────────────────────────────────────────
// Applied to the raw sine/cosine output (x ∈ [-1, 1]).
// strength ∈ [0, 1]: at 0 the effect blends away; at 1 it's full.
function applyEasing(x: number, curve: EasingCurve, strength: number): number {
  if (strength === 0 || curve === 'sine') return x;

  switch (curve) {
    case 'smooth': {
      // Ease-in-out — slow at peaks, snappy through the center
      const u = (x + 1) * 0.5;
      const s = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
      return x + (s * 2 - 1 - x) * strength;
    }
    case 'elastic': {
      // Overshoot: dips slightly past ±1 then snaps back
      return x + Math.sin(x * Math.PI) * strength * 0.45;
    }
    case 'bounce': {
      // Choppy triple-frequency ripple
      return x + Math.sin(x * Math.PI * 3) * strength * 0.2;
    }
    default: return x;
  }
}

// ── buildPoints ───────────────────────────────────────────────────────────────
// No seamless constraints.
// variance ∈ [0, 1]: spreads per-point speedMult around 1.0.
// speedMult is derived from existing phase values (no extra RNG call → seed-stable).
export function buildPoints(
  colors: string[],
  seed: number,
  w: number,
  h: number,
  variance: number = 0
): Point[] {
  const rng = seededRandom(seed);
  return colors.map((color) => {
    const x      = rng() * w;
    const y      = rng() * h;
    const freqX  = 0.3 + rng() * 0.7;
    const freqY  = 0.3 + rng() * 0.7;
    const phaseX = rng() * Math.PI * 2;
    const phaseY = rng() * Math.PI * 2;
    const rangeX = 0.2 + rng() * 0.35;
    const rangeY = 0.2 + rng() * 0.35;
    const ampMod = 0.85 + rng() * 0.3;

    // Derive speedMult from phase values so no extra RNG call is needed.
    // sin(phaseX * 7.3 + phaseY * 3.1) is pseudo-random ∈ [-1, 1] per point.
    const speedMult = variance > 0
      ? Math.max(0.15, Math.min(2.5, 1 + Math.sin(phaseX * 7.3 + phaseY * 3.1) * variance))
      : 1;

    return { color, x, y, freqX, freqY, phaseX, phaseY, rangeX, rangeY, ampMod, speedMult };
  });
}

// ── buildSeamlessPoints ───────────────────────────────────────────────────────
// Frequencies are snapped to harmonics of T = duration × speed so that
// position(T) === position(0) by construction.
//
// variance ∈ [0, 1]: folds into the harmonic n-selection so different points
// choose different harmonic numbers while remaining individually seamless.
// speedMult is always 1 here (variance is baked into frequency instead).
export function buildSeamlessPoints(
  colors: string[],
  seed: number,
  w: number,
  h: number,
  duration: number,
  speed: number,
  variance: number = 0
): Point[] {
  const T = Math.max(0.01, duration * speed);

  const rng = seededRandom(seed);
  return colors.map((color) => {
    const x      = rng() * w;
    const y      = rng() * h;
    const rawFX  = 0.3 + rng() * 0.7;
    const rawFY  = 0.3 + rng() * 0.7;
    const phaseX = rng() * Math.PI * 2;
    const phaseY = rng() * Math.PI * 2;
    const rangeX = 0.2 + rng() * 0.35;
    const rangeY = 0.2 + rng() * 0.35;
    const ampMod = 0.85 + rng() * 0.3;

    // Fold variance into harmonic selection (each point picks a different n).
    // Reuses phaseX/Y for pseudo-randomness — no extra RNG call.
    const vMult = variance > 0
      ? Math.max(0.2, Math.min(2.5, 1 + Math.sin(phaseX * 7.3 + phaseY * 3.1) * variance))
      : 1;

    // Round to nearest harmonic — minimum 1 so blobs always move
    const n = Math.max(1, Math.round((rawFX * vMult * T) / (2 * Math.PI)));
    const m = Math.max(1, Math.round((rawFY * vMult * T) / (2 * Math.PI)));

    return {
      color, x, y,
      freqX: (n * 2 * Math.PI) / T,
      freqY: (m * 2 * Math.PI) / T,
      phaseX, phaseY, rangeX, rangeY, ampMod,
      speedMult: 1, // variance is baked into freq; no render-time multiplier needed
    };
  });
}

// ── renderFrame ───────────────────────────────────────────────────────────────
export function renderFrame(
  ctx: CanvasRenderingContext2D,
  points: Point[],
  t: number,
  w: number,
  h: number,
  opts: RenderOpts
) {
  const { blur, intensity, radius, bgColor, directionLock, easing, pulse, fadeAlpha, fadeColor } = opts;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.filter = blur > 0 ? `blur(${blur}px)` : 'none';

  for (const p of points) {
    const sm = p.speedMult ?? 1;

    // Raw oscillation values ∈ [-1, 1]
    const rawSinX = Math.sin(t * p.freqX * sm + p.phaseX);
    const rawCosY = Math.cos(t * p.freqY * sm + p.phaseY);

    // Apply easing (transforms shape of motion within the same period)
    const easedX = easing ? applyEasing(rawSinX, easing.curve, easing.strength) : rawSinX;
    const easedY = easing ? applyEasing(rawCosY, easing.curve, easing.strength) : rawCosY;

    // ── Direction Lock ──────────────────────────────────────────────────────
    let px: number, py: number;

    switch (directionLock) {
      case 'horizontal':
        // Move only left/right; each blob anchored to its own "lane" via phaseY
        px = w / 2 + easedX * (p.rangeX * w);
        py = (0.1 + (p.phaseY / (2 * Math.PI)) * 0.8) * h;
        break;

      case 'vertical':
        // Move only up/down; each blob anchored to its own "lane" via phaseX
        px = (0.1 + (p.phaseX / (2 * Math.PI)) * 0.8) * w;
        py = h / 2 + easedY * (p.rangeY * h);
        break;

      case 'circular': {
        // All motion on a single frequency → perfect circular orbit
        const angle    = t * p.freqX * sm + p.phaseX;
        const avgRange = (p.rangeX + p.rangeY) / 2;
        const orbitR   = avgRange * Math.min(w, h) * 0.7;
        px = w / 2 + Math.cos(angle) * orbitR;
        py = h / 2 + Math.sin(angle) * orbitR;
        break;
      }

      case 'diagonal': {
        // All blobs slide along a 45-degree line (aspect-corrected)
        const diag = easedX * (p.rangeX * w);
        px = w / 2 + diag;
        py = h / 2 + diag * (h / w);
        break;
      }

      default: // 'free' — fully independent X/Y motion (original behavior)
        px = w / 2 + easedX * (p.rangeX * w);
        py = h / 2 + easedY * (p.rangeY * h);
        break;
    }

    // ── Blob radius with optional pulse/breathe ─────────────────────────────
    let blobR = radius * Math.min(w, h) * p.ampMod;
    if (pulse?.enabled && pulse.T > 0) {
      const pulseFreq  = (pulse.rateN * 2 * Math.PI) / pulse.T;
      // Offset each blob's pulse phase so they don't all pulse in sync
      const pulseFactor = 1 + pulse.size * Math.sin(t * pulseFreq + p.phaseX * 0.37);
      blobR *= Math.max(0.01, pulseFactor);
    }

    // ── Draw radial gradient blob ───────────────────────────────────────────
    const [rr, gg, bb] = hexToRgb(p.color);
    const grad = ctx.createRadialGradient(px, py, 0, px, py, blobR);
    grad.addColorStop(0,   `rgba(${rr},${gg},${bb},${intensity})`);
    grad.addColorStop(0.5, `rgba(${rr},${gg},${bb},${intensity * 0.4})`);
    grad.addColorStop(1,   `rgba(${rr},${gg},${bb},0)`);
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.restore();

  // ── Fade overlay — rendered after ctx.restore() so blur doesn't affect it ──
  if (fadeAlpha && fadeAlpha > 0) {
    const [fr, fg, fb] = hexToRgb(fadeColor || '#000000');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgba(${fr},${fg},${fb},${Math.min(1, fadeAlpha)})`;
    ctx.fillRect(0, 0, w, h);
  }
}

// ── CSS approximation of the gradient mesh — used for theme card thumbnails ──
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
