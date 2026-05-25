import { useEffect, useRef, useState, useCallback } from 'react';
import { X, Play, Pause, RotateCcw, Infinity } from 'lucide-react';
import { buildSeamlessPoints, renderFrame } from '../utils/canvas';
import type { ThemeSettings } from '../types';

interface VideoPlayerProps {
  isOpen: boolean;
  onClose: () => void;
  settings: ThemeSettings;
  duration: number;
  W: number;
  H: number;
  themeName: string;
}

// Fit the render canvas inside the modal without upscaling
const MAX_DISPLAY_W = 860;
const MAX_DISPLAY_H = 520;

function computeDisplaySize(W: number, H: number) {
  const scale = Math.min(MAX_DISPLAY_W / W, MAX_DISPLAY_H / H);
  return {
    displayW: Math.round(W * scale),
    displayH: Math.round(H * scale),
    scale,
  };
}

function formatTime(seconds: number): string {
  const s = Math.floor(seconds);
  const d = Math.floor((seconds - s) * 10);
  return `${s}.${d}s`;
}

export function VideoPlayer({
  isOpen,
  onClose,
  settings,
  duration,
  W,
  H,
  themeName,
}: VideoPlayerProps) {
  const { colors, blur, intensity, radius, speed, seed, bgColor } = settings;

  // T = total phase accumulated per loop cycle (matches the export pipeline exactly)
  const T = Math.max(0.01, duration * speed);

  const { displayW, displayH } = computeDisplaySize(W, H);

  // Canvas and animation refs
  const canvasRef      = useRef<HTMLCanvasElement>(null);
  const animRef        = useRef<number | null>(null);
  const tRef           = useRef(0);
  const lastRef        = useRef(performance.now());
  const pointsRef      = useRef(
    buildSeamlessPoints(colors, seed, displayW, displayH, duration, speed)
  );

  // Direct DOM refs so progress / time update at 60 fps without React re-renders
  const progressBarRef = useRef<HTMLDivElement>(null);
  const timeDisplayRef = useRef<HTMLSpanElement>(null);

  // React state only for things that change infrequently (button clicks, loop count)
  const [isPaused, setIsPaused]     = useState(false);
  const [loopCount, setLoopCount]   = useState(0);
  const isPausedRef = useRef(false); // mirror for use inside rAF closure

  // ── Rebuild points when key settings change ───────────────────────────────
  useEffect(() => {
    pointsRef.current = buildSeamlessPoints(
      colors, seed, displayW, displayH, duration, speed
    );
    tRef.current = 0;
    setLoopCount(0);
  }, [colors, seed, displayW, displayH, duration, speed]);

  // Keep the isPausedRef in sync
  useEffect(() => { isPausedRef.current = isPaused; }, [isPaused]);

  // ── Main animation loop ───────────────────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    lastRef.current = performance.now();

    const loop = (now: number) => {
      // Cap dt to avoid large jumps when the tab regains focus
      const dt = Math.min((now - lastRef.current) / 1000, 0.05);
      lastRef.current = now;

      if (!isPausedRef.current) {
        tRef.current += dt * speed;

        // Seamless reset — position(T) === position(0) by construction
        if (tRef.current >= T) {
          tRef.current -= T;
          setLoopCount((c) => c + 1);
        }

        // Update progress bar and time display directly (no React re-render)
        const progress = (tRef.current / T) * 100;
        if (progressBarRef.current) {
          progressBarRef.current.style.width = `${progress}%`;
        }
        if (timeDisplayRef.current) {
          timeDisplayRef.current.textContent =
            `${formatTime(tRef.current / speed)} / ${duration}s`;
        }
      }

      // Blur must be scaled to the display resolution
      renderFrame(ctx, pointsRef.current, tRef.current, displayW, displayH, {
        blur: blur * (displayW / W),
        intensity,
        radius,
        bgColor,
      });

      animRef.current = requestAnimationFrame(loop);
    };

    animRef.current = requestAnimationFrame(loop);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [isOpen, speed, blur, intensity, radius, bgColor, T, displayW, displayH, W, duration]);

  // ── Keyboard shortcuts (scoped to player) ────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); }
      if (e.key === ' ') { e.preventDefault(); setIsPaused((p) => !p); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  const restart = useCallback(() => {
    tRef.current = 0;
    setLoopCount(0);
    setIsPaused(false);
  }, []);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/85 backdrop-blur-md"
        onClick={onClose}
      />

      {/* Player card */}
      <div
        className="relative z-10 flex flex-col rounded-2xl overflow-hidden border border-white/10 bg-[#07070f] shadow-2xl shadow-black/80"
        style={{ width: displayW }}
      >
        {/* ── Header ─────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-[#09090f] border-b border-white/5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0 animate-pulse" />
            <span className="text-xs font-semibold text-slate-200 truncate">{themeName}</span>
            <span className="text-[10px] font-mono text-slate-600 flex-shrink-0">
              {W}×{H} · {duration}s
            </span>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0 ml-3">
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
              <Infinity className="w-3 h-3 text-emerald-400" />
              <span className="text-[9px] font-mono text-emerald-400">
                {loopCount > 0 ? `${loopCount}×` : 'loop'}
              </span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/12 border border-white/5 text-slate-400 hover:text-white transition-all"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* ── Canvas ─────────────────────────────────────────────────────── */}
        <canvas
          ref={canvasRef}
          width={displayW}
          height={displayH}
          className="block bg-black"
        />

        {/* ── Controls ───────────────────────────────────────────────────── */}
        <div className="px-4 pt-2.5 pb-3 bg-[#09090f] border-t border-white/5 space-y-2">
          {/* Progress bar */}
          <div className="h-1 bg-white/8 rounded-full overflow-hidden">
            <div
              ref={progressBarRef}
              className="h-full rounded-full bg-gradient-to-r from-purple-500 to-pink-500"
              style={{ width: '0%', transition: 'none' }}
            />
          </div>

          {/* Buttons + time */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsPaused((p) => !p)}
                className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center transition-all active:scale-90"
              >
                {isPaused
                  ? <Play className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400/20" />
                  : <Pause className="w-3.5 h-3.5 text-slate-300" />}
              </button>

              <button
                onClick={restart}
                className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/12 flex items-center justify-center text-slate-500 hover:text-slate-200 transition-all"
                title="Restart"
              >
                <RotateCcw className="w-3 h-3" />
              </button>

              <span
                ref={timeDisplayRef}
                className="text-[10px] font-mono text-slate-400 tabular-nums"
              >
                0.0s / {duration}s
              </span>
            </div>

            <span className="text-[9px] font-mono text-slate-600">
              {speed.toFixed(2)}x speed · Seamless · Press Space
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
