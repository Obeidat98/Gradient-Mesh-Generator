import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Play, Pause, Layers, Download, Sparkles, RotateCcw,
  Plus, Trash2, Video, Monitor, Loader2, CheckCircle,
  AlertTriangle, BookOpen, Save, Image, Infinity, Film,
  PanelLeft, PanelRight, ChevronDown, Zap,
} from 'lucide-react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { toBlobURL } from '@ffmpeg/util';
import { buildPoints, buildSeamlessPoints, renderFrame } from './utils/canvas';
import { useCustomThemes } from './hooks/useCustomThemes';
import { ThemeLibrary } from './components/ThemeLibrary';
import { LIBRARY_THEMES } from './data/themes';
import type { Theme, ThemeSettings, DirectionLock, EasingCurve } from './types';

// ── Resolution Options ────────────────────────────────────────────────────────
const RESOLUTIONS = [
  { label: '720p', sublabel: 'HD 16:9', val: '1280x720' },
  { label: '1080p', sublabel: 'FHD 16:9', val: '1920x1080' },
  { label: '4K', sublabel: 'UHD 16:9', val: '3840x2160' },
  { label: 'Square', sublabel: '1:1', val: '1080x1080' },
  { label: 'Vertical', sublabel: '9:16 Reel', val: '1080x1920' },
  { label: 'Ultrawide', sublabel: '21:9', val: '2560x1080' },
  { label: 'Custom', sublabel: 'W × H', val: 'custom' },
];

const FPS_OPTIONS = [
  { label: '24fps', val: 24, sublabel: 'Cinematic' },
  { label: '30fps', val: 30, sublabel: 'Standard' },
  { label: '60fps', val: 60, sublabel: 'Smooth' },
];

// ── Default state ─────────────────────────────────────────────────────────────
const DEFAULT: ThemeSettings = {
  colors: ['#a855f7', '#ec4899', '#3b82f6', '#10b981', '#f59e0b'],
  blur: 60,
  intensity: 0.85,
  radius: 0.7,
  speed: 0.4,
  seed: 42,
  bgColor: '#05050a',
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number | null>(null);
  const tRef = useRef<number>(0);
  const pointsRef = useRef(buildPoints(DEFAULT.colors, DEFAULT.seed, 1280, 720));
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  // Direct DOM refs for 60 fps progress/time updates without React re-renders
  const progressBarRef = useRef<HTMLDivElement>(null);
  const timeDisplayRef = useRef<HTMLSpanElement>(null);

  // FFmpeg
  const ffmpegRef = useRef<FFmpeg | null>(null);
  const [ffmpegLoaded, setFfmpegLoaded] = useState(false);
  const [ffmpegLoading, setFfmpegLoading] = useState(false);
  const [ffmpegError, setFfmpegError] = useState<string | null>(null);

  // Mesh settings
  const [colors, setColors] = useState<string[]>(DEFAULT.colors);
  const [blur, setBlur] = useState(DEFAULT.blur);
  const [intensity, setIntensity] = useState(DEFAULT.intensity);
  const [radius, setRadius] = useState(DEFAULT.radius);
  const [speed, setSpeed] = useState(DEFAULT.speed);
  const [seed, setSeed] = useState(DEFAULT.seed);
  const [bgColor, setBgColor] = useState(DEFAULT.bgColor);

  // Export settings
  const [duration, setDuration] = useState(10);
  const [resolution, setResolution] = useState('1280x720');
  const [customW, setCustomW] = useState(1920);
  const [customH, setCustomH] = useState(1080);
  const [fps, setFps] = useState(30);
  const [seamlessLoop, setSeamlessLoop] = useState(false);

  // Animation controls — Motion System
  const [motionVariance, setMotionVariance]   = useState(0);
  const [directionLock, setDirectionLock]     = useState<DirectionLock>('free');
  const [easingCurve, setEasingCurve]         = useState<EasingCurve>('sine');
  const [easingStrength, setEasingStrength]   = useState(0.5);

  // Animation controls — Rendering Engine (pulse)
  const [pulseEnabled, setPulseEnabled]       = useState(false);
  const [pulseSize, setPulseSize]             = useState(0.3);
  const [pulseRateN, setPulseRateN]           = useState(2);

  // Animation controls — Timing (fade in/out)
  const [fadeInDuration, setFadeInDuration]   = useState(0);
  const [fadeOutDuration, setFadeOutDuration] = useState(0);
  const [fadeColor, setFadeColor]             = useState('#000000');

  // UI state
  const [isPaused, setIsPaused] = useState(false);
  const [loopCount, setLoopCount] = useState(0);
  const [showExportDropdown, setShowExportDropdown] = useState(false);
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [showLibrary, setShowLibrary] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [activeThemeId, setActiveThemeId] = useState<string | null>('aurora-borealis');

  // Pipeline — mp4 and gif share the same status so only one can run at a time
  const [recordingStatus, setRecordingStatus] = useState<
    'idle' | 'capturing' | 'transcoding' | 'capturing_gif' | 'encoding_gif' | 'done'
  >('idle');
  const [captureProgress, setCaptureProgress] = useState(0);
  const [transcodeProgress, setTranscodeProgress] = useState(0);

  // Custom themes
  const { customThemes, saveTheme, deleteTheme, exportThemes, importThemes } = useCustomThemes();

  // Derived dimensions
  const W = useMemo(() => {
    if (resolution === 'custom') return Math.max(100, customW);
    return parseInt(resolution.split('x')[0]);
  }, [resolution, customW]);
  const H = useMemo(() => {
    if (resolution === 'custom') return Math.max(100, customH);
    return parseInt(resolution.split('x')[1]);
  }, [resolution, customH]);

  // Load FFmpeg WASM
  useEffect(() => {
    const load = async () => {
      setFfmpegLoading(true);
      try {
        const ffmpeg = new FFmpeg();
        ffmpegRef.current = ffmpeg;
        ffmpeg.on('progress', ({ progress }) => setTranscodeProgress(Math.round(progress * 100)));
        const base = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
        await ffmpeg.load({
          coreURL: await toBlobURL(`${base}/ffmpeg-core.js`, 'text/javascript'),
          wasmURL: await toBlobURL(`${base}/ffmpeg-core.wasm`, 'application/wasm'),
        });
        setFfmpegLoaded(true);
      } catch {
        setFfmpegError('SharedArrayBuffer unavailable — exporting as WebM fallback.');
      } finally {
        setFfmpegLoading(false);
      }
    };
    load();
  }, []);

  // Rebuild points — use seamless harmonics when the seamless loop mode is active
  useEffect(() => {
    pointsRef.current = seamlessLoop
      ? buildSeamlessPoints(colors, seed, W, H, duration, speed, motionVariance)
      : buildPoints(colors, seed, W, H, motionVariance);
  }, [colors, seed, W, H, seamlessLoop, duration, speed, motionVariance]);

  // Reset loop counter when the loop period changes
  useEffect(() => {
    tRef.current = 0;
    setLoopCount(0);
    if (progressBarRef.current) progressBarRef.current.style.width = '0%';
    if (timeDisplayRef.current) timeDisplayRef.current.textContent =
      seamlessLoop ? `0.0s / ${duration}s` : '0.0s';
  }, [seamlessLoop, duration, speed]);

  // Live preview loop — time-aware with seamless reset and DOM-ref updates
  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas || isPaused || recordingStatus === 'capturing' || recordingStatus === 'capturing_gif') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let last = performance.now();

    const loop = (now: number) => {
      // Cap dt so a background tab regaining focus doesn't jump the animation
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      tRef.current += dt * speed;

      const T = duration * speed;

      if (seamlessLoop) {
        if (tRef.current >= T) {
          tRef.current -= T;
          setLoopCount((c) => c + 1);
        }
        if (progressBarRef.current)
          progressBarRef.current.style.width = `${(tRef.current / T) * 100}%`;
      }

      if (timeDisplayRef.current) {
        const elapsed = (tRef.current / speed).toFixed(1);
        timeDisplayRef.current.textContent = seamlessLoop
          ? `${elapsed}s / ${duration}s`
          : `${elapsed}s`;
      }

      // Compute fade-overlay alpha for the current playhead position
      const realSecs = tRef.current / speed;
      const loopPhase = seamlessLoop ? realSecs % duration : realSecs;
      let fa = 0;
      if (fadeInDuration > 0 && loopPhase < fadeInDuration) {
        fa = Math.max(fa, 1 - loopPhase / fadeInDuration);
      }
      if (fadeOutDuration > 0 && seamlessLoop) {
        const sp = realSecs % duration;
        if (sp > duration - fadeOutDuration) {
          fa = Math.max(fa, (sp - (duration - fadeOutDuration)) / fadeOutDuration);
        }
      }

      renderFrame(ctx, pointsRef.current, tRef.current, canvas.width, canvas.height, {
        blur: blur * (canvas.width / W),
        intensity,
        radius,
        bgColor,
        directionLock: directionLock !== 'free' ? directionLock : undefined,
        easing: easingCurve !== 'sine' ? { curve: easingCurve, strength: easingStrength } : undefined,
        pulse: pulseEnabled ? { enabled: true, size: pulseSize, rateN: pulseRateN, T } : undefined,
        fadeAlpha: Math.min(1, fa),
        fadeColor,
      });
      animRef.current = requestAnimationFrame(loop);
    };

    animRef.current = requestAnimationFrame(loop);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [
    blur, intensity, radius, speed, bgColor, W, H, isPaused, recordingStatus,
    seamlessLoop, duration,
    directionLock, easingCurve, easingStrength,
    pulseEnabled, pulseSize, pulseRateN,
    fadeInDuration, fadeOutDuration, fadeColor,
  ]);

  // Force render single frame when paused (also refreshes the time display)
  const forcePreviewRender = useCallback(() => {
    const canvas = previewRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const T = duration * speed;
    const realSecs = tRef.current / speed;
    const loopPhase = seamlessLoop ? realSecs % duration : realSecs;
    let fa = 0;
    if (fadeInDuration > 0 && loopPhase < fadeInDuration) {
      fa = Math.max(fa, 1 - loopPhase / fadeInDuration);
    }
    if (fadeOutDuration > 0 && seamlessLoop) {
      const sp = realSecs % duration;
      if (sp > duration - fadeOutDuration) {
        fa = Math.max(fa, (sp - (duration - fadeOutDuration)) / fadeOutDuration);
      }
    }

    renderFrame(ctx, pointsRef.current, tRef.current, canvas.width, canvas.height, {
      blur: blur * (canvas.width / W),
      intensity, radius, bgColor,
      directionLock: directionLock !== 'free' ? directionLock : undefined,
      easing: easingCurve !== 'sine' ? { curve: easingCurve, strength: easingStrength } : undefined,
      pulse: pulseEnabled ? { enabled: true, size: pulseSize, rateN: pulseRateN, T } : undefined,
      fadeAlpha: Math.min(1, fa),
      fadeColor,
    });
    if (timeDisplayRef.current) {
      const elapsed = (tRef.current / speed).toFixed(1);
      timeDisplayRef.current.textContent = seamlessLoop
        ? `${elapsed}s / ${duration}s`
        : `${elapsed}s`;
    }
  }, [
    blur, intensity, radius, bgColor, W, speed, seamlessLoop, duration,
    directionLock, easingCurve, easingStrength,
    pulseEnabled, pulseSize, pulseRateN,
    fadeInDuration, fadeOutDuration, fadeColor,
  ]);

  useEffect(() => { if (isPaused) forcePreviewRender(); }, [isPaused, forcePreviewRender]);

  // ── Apply theme from library ────────────────────────────────────────────────
  const applyTheme = useCallback((theme: Theme) => {
    const s = theme.settings;
    setColors(s.colors);
    setBlur(s.blur);
    setIntensity(s.intensity);
    setRadius(s.radius);
    setSpeed(s.speed);
    setSeed(s.seed);
    setBgColor(s.bgColor);
    setActiveThemeId(theme.id);
    setShowLibrary(false);
  }, []);

  // ── Save custom theme ───────────────────────────────────────────────────────
  const handleSaveTheme = useCallback(() => {
    const theme = saveTheme(saveName, { colors, blur, intensity, radius, speed, seed, bgColor });
    setActiveThemeId(theme.id);
    setShowSaveModal(false);
    setSaveName('');
  }, [saveName, colors, blur, intensity, radius, speed, seed, bgColor, saveTheme]);

  // ── Export file naming ──────────────────────────────────────────────────────
  // Returns: aethermesh_{theme-slug}_{dims}.{ext}
  const getExportName = useCallback((ext: string, dims: string): string => {
    const allThemes = [...LIBRARY_THEMES, ...customThemes];
    const match = allThemes.find((t) => t.id === activeThemeId);
    const rawName = match ? match.name : 'custom';
    const slug = rawName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    return `aethermesh_${slug}_${dims}.${ext}`;
  }, [activeThemeId, customThemes]);

  // ── PNG still export ────────────────────────────────────────────────────────
  const exportPNG = useCallback(() => {
    const offscreen = document.createElement('canvas');
    offscreen.width = W;
    offscreen.height = H;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return;
    const pts = buildPoints(colors, seed, W, H, motionVariance);

    // Compute any active fade at the current playhead position
    const realSecs = tRef.current / speed;
    const loopPhase = seamlessLoop ? realSecs % duration : realSecs;
    let fa = 0;
    if (fadeInDuration > 0 && loopPhase < fadeInDuration) fa = 1 - loopPhase / fadeInDuration;
    if (fadeOutDuration > 0 && seamlessLoop) {
      const sp = realSecs % duration;
      if (sp > duration - fadeOutDuration)
        fa = Math.max(fa, (sp - (duration - fadeOutDuration)) / fadeOutDuration);
    }

    renderFrame(ctx, pts, tRef.current, W, H, {
      blur, intensity, radius, bgColor,
      directionLock: directionLock !== 'free' ? directionLock : undefined,
      easing: easingCurve !== 'sine' ? { curve: easingCurve, strength: easingStrength } : undefined,
      pulse: pulseEnabled ? { enabled: true, size: pulseSize, rateN: pulseRateN, T: duration * speed } : undefined,
      fadeAlpha: Math.min(1, fa),
      fadeColor,
    });
    offscreen.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = getExportName('png', `${W}x${H}_still`);
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  }, [
    colors, seed, motionVariance, blur, intensity, radius, bgColor, W, H,
    speed, seamlessLoop, duration,
    directionLock, easingCurve, easingStrength,
    pulseEnabled, pulseSize, pulseRateN,
    fadeInDuration, fadeOutDuration, fadeColor,
    getExportName,
  ]);

  // ── MP4 export pipeline ─────────────────────────────────────────────────────
  const startExportPipeline = useCallback(async () => {
    const exportCanvas = canvasRef.current;
    if (!exportCanvas) return;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    exportCanvas.width = W;
    exportCanvas.height = H;

    const pts = seamlessLoop
      ? buildSeamlessPoints(colors, seed, W, H, duration, speed, motionVariance)
      : buildPoints(colors, seed, W, H, motionVariance);

    const totalFrames = duration * fps;
    let currentFrame = 0;
    let t = 0;

    chunksRef.current = [];
    setRecordingStatus('capturing');
    setCaptureProgress(0);
    setTranscodeProgress(0);

    const stream = exportCanvas.captureStream(fps);
    const recorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp9',
      videoBitsPerSecond: 16_000_000,
    });
    recorderRef.current = recorder;

    recorder.ondataavailable = (e) => {
      if (e.data?.size > 0) chunksRef.current.push(e.data);
    };

    recorder.onstop = async () => {
      const webmBlob = new Blob(chunksRef.current, { type: 'video/webm' });
      const fileName = getExportName('mp4', `${W}x${H}_${fps}fps_${duration}s`);

      if (!ffmpegRef.current || !ffmpegLoaded) {
        setRecordingStatus('done');
        const url = URL.createObjectURL(webmBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName.replace('.mp4', '.webm');
        a.click();
        URL.revokeObjectURL(url);
        setTimeout(() => setRecordingStatus('idle'), 1500);
        return;
      }

      try {
        setRecordingStatus('transcoding');
        const ffmpeg = ffmpegRef.current;
        await ffmpeg.writeFile('input.webm', new Uint8Array(await webmBlob.arrayBuffer()));
        await ffmpeg.exec([
          '-i', 'input.webm',
          '-c:v', 'libx264',
          '-pix_fmt', 'yuv420p',
          '-b:v', '12M',
          '-preset', 'medium',
          'output.mp4',
        ]);
        const data = await ffmpeg.readFile('output.mp4');
        const mp4Blob = new Blob([data as any], { type: 'video/mp4' });
        const url = URL.createObjectURL(mp4Blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
        setRecordingStatus('done');
        await ffmpeg.deleteFile('input.webm');
        await ffmpeg.deleteFile('output.mp4');
        setTimeout(() => setRecordingStatus('idle'), 2000);
      } catch (err) {
        console.error('FFmpeg error:', err);
        setRecordingStatus('done');
        const url = URL.createObjectURL(webmBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName.replace('.mp4', '_fallback.webm');
        a.click();
        URL.revokeObjectURL(url);
        setTimeout(() => setRecordingStatus('idle'), 2000);
      }
    };

    const T = duration * speed;
    recorder.start();
    const renderInterval = 1000 / fps;
    const renderNextFrame = () => {
      if (currentFrame >= totalFrames) { recorder.stop(); return; }
      t += speed / fps;

      // Per-frame fade alpha
      const realSecs = t / speed;
      let fa = 0;
      if (fadeInDuration > 0 && realSecs < fadeInDuration)
        fa = Math.max(fa, 1 - realSecs / fadeInDuration);
      if (fadeOutDuration > 0 && realSecs > duration - fadeOutDuration)
        fa = Math.max(fa, (realSecs - (duration - fadeOutDuration)) / fadeOutDuration);

      renderFrame(ctx, pts, t, W, H, {
        blur, intensity, radius, bgColor,
        directionLock: directionLock !== 'free' ? directionLock : undefined,
        easing: easingCurve !== 'sine' ? { curve: easingCurve, strength: easingStrength } : undefined,
        pulse: pulseEnabled ? { enabled: true, size: pulseSize, rateN: pulseRateN, T } : undefined,
        fadeAlpha: Math.min(1, fa),
        fadeColor,
      });
      currentFrame++;
      setCaptureProgress(Math.round((currentFrame / totalFrames) * 100));
      setTimeout(renderNextFrame, renderInterval);
    };
    renderNextFrame();
  }, [
    colors, seed, motionVariance, blur, intensity, radius, speed, bgColor,
    duration, fps, W, H, seamlessLoop, ffmpegLoaded, getExportName,
    directionLock, easingCurve, easingStrength,
    pulseEnabled, pulseSize, pulseRateN,
    fadeInDuration, fadeOutDuration, fadeColor,
  ]);

  // ── GIF export pipeline ─────────────────────────────────────────────────────
  // GIF always loops seamlessly. Uses the same Resolution / FPS / Duration as the video pipeline.
  const startGifExport = useCallback(async () => {
    if (!ffmpegRef.current || !ffmpegLoaded) {
      alert('FFmpeg.wasm is not loaded yet — GIF export requires it. Please wait and try again.');
      return;
    }

    // Dimensions must be even (required by GIF palettegen)
    const gifW = W % 2 === 0 ? W : W - 1;
    const gifH = H % 2 === 0 ? H : H - 1;

    const offscreen = document.createElement('canvas');
    offscreen.width  = gifW;
    offscreen.height = gifH;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return;

    // GIF is always seamless regardless of the seamlessLoop toggle
    const pts = buildSeamlessPoints(colors, seed, gifW, gifH, duration, speed, motionVariance);
    const totalFrames = duration * fps;
    let currentFrame = 0;
    let t = 0;

    chunksRef.current = [];
    setRecordingStatus('capturing_gif');
    setCaptureProgress(0);
    setTranscodeProgress(0);

    const stream = offscreen.captureStream(fps);
    const recorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp9',
      videoBitsPerSecond: 6_000_000,
    });
    recorderRef.current = recorder;

    recorder.ondataavailable = (e) => {
      if (e.data?.size > 0) chunksRef.current.push(e.data);
    };

    recorder.onstop = async () => {
      const webmBlob = new Blob(chunksRef.current, { type: 'video/webm' });
      const fileName = getExportName('gif', `${gifW}x${gifH}_${fps}fps_${duration}s`);

      try {
        setRecordingStatus('encoding_gif');
        const ffmpeg = ffmpegRef.current!;
        await ffmpeg.writeFile('gif_in.webm', new Uint8Array(await webmBlob.arrayBuffer()));

        // Two-pass palettegen for best 256-color quality
        await ffmpeg.exec([
          '-i', 'gif_in.webm',
          '-vf', `fps=${fps},split[s0][s1];[s0]palettegen=max_colors=256:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`,
          '-loop', '0',
          'output.gif',
        ]);

        const data = await ffmpeg.readFile('output.gif');
        const gifBlob = new Blob([data as any], { type: 'image/gif' });
        const url = URL.createObjectURL(gifBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
        setRecordingStatus('done');
        await ffmpeg.deleteFile('gif_in.webm');
        await ffmpeg.deleteFile('output.gif');
        setTimeout(() => setRecordingStatus('idle'), 2000);
      } catch (err) {
        console.error('GIF encoding error:', err);
        setRecordingStatus('done');
        setTimeout(() => setRecordingStatus('idle'), 2000);
      }
    };

    const T = duration * speed;
    recorder.start();
    const renderInterval = 1000 / fps;
    const renderNextFrame = () => {
      if (currentFrame >= totalFrames) { recorder.stop(); return; }
      t += speed / fps;

      // Per-frame fade alpha
      const realSecs = t / speed;
      let fa = 0;
      if (fadeInDuration > 0 && realSecs < fadeInDuration)
        fa = Math.max(fa, 1 - realSecs / fadeInDuration);
      if (fadeOutDuration > 0 && realSecs > duration - fadeOutDuration)
        fa = Math.max(fa, (realSecs - (duration - fadeOutDuration)) / fadeOutDuration);

      renderFrame(ctx, pts, t, gifW, gifH, {
        blur: blur * (gifW / W),
        intensity, radius, bgColor,
        directionLock: directionLock !== 'free' ? directionLock : undefined,
        easing: easingCurve !== 'sine' ? { curve: easingCurve, strength: easingStrength } : undefined,
        pulse: pulseEnabled ? { enabled: true, size: pulseSize, rateN: pulseRateN, T } : undefined,
        fadeAlpha: Math.min(1, fa),
        fadeColor,
      });
      currentFrame++;
      setCaptureProgress(Math.round((currentFrame / totalFrames) * 100));
      setTimeout(renderNextFrame, renderInterval);
    };
    renderNextFrame();
  }, [
    colors, seed, motionVariance, blur, intensity, radius, speed, bgColor,
    duration, fps, W, H, ffmpegLoaded, getExportName,
    directionLock, easingCurve, easingStrength,
    pulseEnabled, pulseSize, pulseRateN,
    fadeInDuration, fadeOutDuration, fadeColor,
  ]);

  // ── Color helpers ───────────────────────────────────────────────────────────
  const addColor = () => { if (colors.length < 10) setColors([...colors, '#a855f7']); };
  const removeColor = (i: number) => { if (colors.length > 2) setColors(colors.filter((_, idx) => idx !== i)); };
  const updateColor = (i: number, val: string) => setColors(colors.map((c, idx) => (idx === i ? val : c)));
  const randomizeAll = useCallback(() => {
    setSeed(Math.floor(Math.random() * 999) + 1);
    const pool = ['#a855f7','#ec4899','#3b82f6','#10b981','#f59e0b','#ff6b6b','#ff9ff3','#54a0ff','#c4e538','#ff0090','#00ffff','#00ff88','#7700ff','#ff6600','#00e5ff'];
    const count = 3 + Math.floor(Math.random() * 4);
    setColors([...pool].sort(() => 0.5 - Math.random()).slice(0, count));
    setActiveThemeId(null);
  }, []);

  // ── Reset all animation controls to defaults ────────────────────────────────
  const resetMotion = useCallback(() => {
    setMotionVariance(0);
    setDirectionLock('free');
    setEasingCurve('sine');
    setEasingStrength(0.5);
    setPulseEnabled(false);
    setPulseSize(0.3);
    setPulseRateN(2);
    setFadeInDuration(0);
    setFadeOutDuration(0);
    setFadeColor('#000000');
  }, []);

  // ── Keyboard shortcuts ──────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (showSaveModal) return;
      switch (e.key) {
        case ' ':
          e.preventDefault();
          setIsPaused((p) => !p);
          break;
        case 'r': case 'R': randomizeAll(); break;
        case 'l': case 'L': setShowLibrary((v) => !v); break;
        case '[': setShowLeftPanel((v) => !v); break;
        case ']': setShowRightPanel((v) => !v); break;
        case 'Escape': setShowLibrary(false); break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [randomizeAll, showSaveModal]);

  return (
    <div className="flex h-screen w-screen bg-[#050508] text-slate-100 font-sans select-none overflow-hidden relative">

      {/* Background Ambience */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-purple-500/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] rounded-full bg-pink-500/5 blur-[120px] pointer-events-none" />

      {/* Hidden high-res export canvas */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Theme Library Modal */}
      <ThemeLibrary
        isOpen={showLibrary}
        activeThemeId={activeThemeId}
        currentSettings={{ colors, blur, intensity, radius, speed, seed, bgColor }}
        customThemes={customThemes}
        onClose={() => setShowLibrary(false)}
        onApply={applyTheme}
        onDeleteCustom={deleteTheme}
        onExportCustom={exportThemes}
        onImportCustom={importThemes}
      />

      {/* Save Custom Theme Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowSaveModal(false)} />
          <div className="relative z-10 w-80 rounded-2xl bg-[#0d0d18] border border-white/10 p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <Save className="w-4 h-4 text-purple-400" />
              <h3 className="font-semibold text-sm text-white">Save to Library</h3>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Theme Name</label>
              <input
                autoFocus
                type="text"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSaveTheme(); }}
                placeholder="e.g. My Dark Nebula..."
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-600 outline-none focus:border-purple-500/50 transition-colors"
              />
            </div>
            {/* Mini preview of current colors */}
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/3 border border-white/5">
              {colors.map((c, i) => (
                <div key={i} className="w-4 h-4 rounded-full border border-black/20" style={{ backgroundColor: c }} />
              ))}
              <span className="text-[10px] text-slate-600 ml-auto font-mono">{colors.length} colors</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => { setShowSaveModal(false); setSaveName(''); }}
                className="flex-1 py-2 rounded-lg bg-white/5 border border-white/8 text-xs text-slate-400 hover:text-slate-200 hover:bg-white/10 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveTheme}
                disabled={!saveName.trim()}
                className="flex-1 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 text-xs text-white font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:from-purple-500 hover:to-pink-500 transition-all"
              >
                Save Theme
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════════ */}
      {/* LEFT SIDEBAR — Mesh Studio                                              */}
      {/* ══════════════════════════════════════════════════════════════════════════ */}
      {showLeftPanel ? (
        <aside className="w-72 h-full border-r border-white/5 bg-[#07070d] flex flex-col flex-shrink-0 z-20">

          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-[#07070d]">
            <div className="flex items-center gap-2">
              <div className="w-1 h-4 rounded-full bg-gradient-to-b from-purple-500 to-violet-600" />
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-300">Mesh Studio</h2>
            </div>
            <button
              onClick={() => setShowLeftPanel(false)}
              className="p-1.5 rounded-lg bg-white/3 hover:bg-white/8 border border-white/5 text-slate-500 hover:text-slate-300 transition-all"
              title="Collapse [ "
            >
              <PanelLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Scrollable content */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">

            {/* ── Active Theme ─────────────────────────────────────────────── */}
            <div className="rounded-xl overflow-hidden border border-purple-500/15 bg-purple-950/10">
              <div className="flex items-center gap-2 px-3 py-2 bg-purple-500/5 border-b border-purple-500/10">
                <Layers className="w-3 h-3 text-purple-400" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-purple-300/80 flex-1">Active Theme</span>
              </div>
              <div className="p-3 space-y-2">
                <button
                  onClick={() => setShowLibrary(true)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-purple-500/8 hover:bg-purple-500/15 border border-purple-500/20 hover:border-purple-500/40 text-xs transition-all group"
                >
                  <span className="text-slate-200 font-semibold truncate">
                    {activeThemeId
                      ? (() => {
                          const all = [...LIBRARY_THEMES, ...customThemes];
                          return all.find((t) => t.id === activeThemeId)?.name ?? 'Custom (Unsaved)';
                        })()
                      : 'Custom (Unsaved)'}
                  </span>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {colors.slice(0, 4).map((c, i) => (
                      <div key={i} className="w-2.5 h-2.5 rounded-full border border-black/30 shadow-sm" style={{ backgroundColor: c }} />
                    ))}
                    <BookOpen className="w-3 h-3 text-purple-400 ml-1 group-hover:scale-110 transition-transform" />
                  </div>
                </button>
                <button
                  onClick={() => { setSaveName(''); setShowSaveModal(true); }}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/3 hover:bg-white/7 border border-white/8 text-[10px] text-slate-400 hover:text-slate-200 transition-all"
                >
                  <Save className="w-3 h-3" />
                  <span>Save as Custom Theme</span>
                </button>
              </div>
            </div>

            {/* ── Mesh Points ──────────────────────────────────────────────── */}
            <div className="rounded-xl overflow-hidden border border-violet-500/15 bg-violet-950/10">
              <div className="flex items-center gap-2 px-3 py-2 bg-violet-500/5 border-b border-violet-500/10">
                <Sparkles className="w-3 h-3 text-violet-400" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-violet-300/80 flex-1">Mesh Points</span>
                <span className="text-[9px] font-mono text-violet-400/60 bg-violet-500/10 px-1.5 py-0.5 rounded-md">{colors.length}</span>
                {colors.length < 10 && (
                  <button
                    onClick={addColor}
                    className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-violet-500/15 border border-violet-500/30 text-[9px] text-violet-300 hover:bg-violet-500/25 transition-all"
                  >
                    <Plus className="w-2.5 h-2.5" />
                    <span>Add</span>
                  </button>
                )}
              </div>
              <div className="p-3">
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                  {colors.map((c, i) => (
                    <div key={i} className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-black/20 border border-white/4 group/color hover:border-white/8 transition-all">
                      <div className="relative w-6 h-6 rounded-md overflow-hidden border border-white/10 flex-shrink-0 shadow-sm">
                        <div className="absolute inset-0" style={{ backgroundColor: c }} />
                        <input
                          type="color"
                          value={c}
                          onChange={(e) => updateColor(i, e.target.value)}
                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full scale-150"
                        />
                      </div>
                      <span className="font-mono text-[10px] text-slate-400 flex-1 uppercase tracking-wider">{c}</span>
                      {colors.length > 2 && (
                        <button
                          onClick={() => removeColor(i)}
                          className="opacity-0 group-hover/color:opacity-100 p-0.5 text-slate-600 hover:text-rose-400 transition-all"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* ── Motion System ─────────────────────────────────────────────── */}
            <div className="rounded-xl overflow-hidden border border-blue-500/15 bg-blue-950/10">
              <div className="flex items-center gap-2 px-3 py-2 bg-blue-500/5 border-b border-blue-500/10">
                <Play className="w-3 h-3 text-blue-400" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-blue-300/80 flex-1">Motion System</span>
                <span className="text-[9px] font-mono text-blue-400/60">{speed.toFixed(2)}x</span>
                <button
                  onClick={resetMotion}
                  className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-white/4 hover:bg-white/10 border border-white/8 text-[9px] text-slate-500 hover:text-slate-200 transition-all"
                  title="Reset all motion settings"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>Reset</span>
                </button>
              </div>
              <div className="p-3 space-y-3">

                {/* Flow Speed */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-mono">
                    <span className="text-slate-400">Flow Speed</span>
                    <span className="text-blue-400 font-semibold">{speed.toFixed(2)}x</span>
                  </div>
                  <input type="range" min="0.05" max="2.00" step="0.05" value={speed} onChange={(e) => setSpeed(parseFloat(e.target.value))} className="w-full" />
                </div>

                {/* Motion Seed */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-mono">
                    <span className="text-slate-400">Motion Seed</span>
                    <span className="text-blue-400 font-semibold">#{seed}</span>
                  </div>
                  <input type="range" min="1" max="999" step="1" value={seed} onChange={(e) => setSeed(parseInt(e.target.value))} className="w-full" />
                </div>

                <div className="h-px bg-white/5" />

                {/* Motion Variance */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-mono">
                    <span className="text-slate-400">Motion Variance</span>
                    <span className={`font-semibold ${motionVariance > 0 ? 'text-blue-400' : 'text-slate-600'}`}>
                      {motionVariance > 0 ? `${Math.round(motionVariance * 100)}%` : 'Off'}
                    </span>
                  </div>
                  <input type="range" min="0" max="1" step="0.05" value={motionVariance} onChange={(e) => setMotionVariance(parseFloat(e.target.value))} className="w-full" />
                  <p className="text-[9px] text-slate-600 leading-tight">Per-point speed spread — each blob moves at its own pace</p>
                </div>

                {/* Direction Lock */}
                <div className="space-y-1.5">
                  <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">Direction Lock</span>
                  <div className="grid grid-cols-5 gap-0.5">
                    {([
                      { val: 'free',       label: '✦', title: 'Free — independent X/Y' },
                      { val: 'horizontal', label: '↔', title: 'Horizontal lanes' },
                      { val: 'vertical',   label: '↕', title: 'Vertical lanes' },
                      { val: 'circular',   label: '⊙', title: 'Orbital circles' },
                      { val: 'diagonal',   label: '↗', title: 'Diagonal streams' },
                    ] as const).map(({ val, label, title }) => (
                      <button
                        key={val}
                        onClick={() => setDirectionLock(val)}
                        title={title}
                        className={`py-1.5 rounded-lg text-xs border transition-all font-mono ${
                          directionLock === val
                            ? 'bg-blue-500/20 border-blue-500/40 text-blue-200'
                            : 'bg-black/20 hover:bg-white/5 border-white/5 text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Easing Curves */}
                <div className="space-y-1.5">
                  <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">Easing</span>
                  <div className="grid grid-cols-4 gap-0.5">
                    {([
                      { val: 'sine',    label: 'Sine' },
                      { val: 'smooth',  label: 'Smooth' },
                      { val: 'elastic', label: 'Elastic' },
                      { val: 'bounce',  label: 'Bounce' },
                    ] as const).map(({ val, label }) => (
                      <button
                        key={val}
                        onClick={() => setEasingCurve(val)}
                        className={`py-1.5 rounded-lg text-[9px] border transition-all font-mono ${
                          easingCurve === val
                            ? 'bg-blue-500/20 border-blue-500/40 text-blue-200'
                            : 'bg-black/20 hover:bg-white/5 border-white/5 text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  {easingCurve !== 'sine' && (
                    <div className="space-y-1 pt-0.5">
                      <div className="flex justify-between text-[10px] font-mono">
                        <span className="text-slate-500">Strength</span>
                        <span className="text-blue-400">{Math.round(easingStrength * 100)}%</span>
                      </div>
                      <input type="range" min="0" max="1" step="0.05" value={easingStrength} onChange={(e) => setEasingStrength(parseFloat(e.target.value))} className="w-full" />
                    </div>
                  )}
                </div>

              </div>
            </div>

            {/* ── Rendering Engine ─────────────────────────────────────────── */}
            <div className="rounded-xl overflow-hidden border border-slate-500/15 bg-slate-900/20">
              <div className="flex items-center gap-2 px-3 py-2 bg-slate-500/5 border-b border-slate-500/10">
                <Monitor className="w-3 h-3 text-slate-400" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400/80 flex-1">Rendering Engine</span>
              </div>
              <div className="p-3 space-y-3">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-mono">
                    <span className="text-slate-400">Blur Radius</span>
                    <span className="text-slate-300 font-semibold">{blur}px</span>
                  </div>
                  <input type="range" min="0" max="200" step="5" value={blur} onChange={(e) => setBlur(parseInt(e.target.value))} className="w-full" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-mono">
                    <span className="text-slate-400">Color Intensity</span>
                    <span className="text-slate-300 font-semibold">{intensity.toFixed(2)}</span>
                  </div>
                  <input type="range" min="0.10" max="1.50" step="0.05" value={intensity} onChange={(e) => setIntensity(parseFloat(e.target.value))} className="w-full" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-mono">
                    <span className="text-slate-400">Blob Scale</span>
                    <span className="text-slate-300 font-semibold">{radius.toFixed(2)}</span>
                  </div>
                  <input type="range" min="0.20" max="1.80" step="0.05" value={radius} onChange={(e) => setRadius(parseFloat(e.target.value))} className="w-full" />
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-black/30 border border-white/5">
                  <div className="flex items-center gap-2">
                    <div className="relative w-6 h-6 rounded-md overflow-hidden border border-white/10 shadow-sm">
                      <div className="absolute inset-0" style={{ backgroundColor: bgColor }} />
                      <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer w-full h-full scale-150" />
                    </div>
                    <span className="text-[10px] text-slate-400">Background</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-500 uppercase">{bgColor}</span>
                </div>

                {/* Pulse / Breathe */}
                <div className={`rounded-lg border transition-all overflow-hidden ${
                  pulseEnabled ? 'bg-purple-500/8 border-purple-500/20' : 'bg-black/20 border-white/5'
                }`}>
                  <button
                    onClick={() => setPulseEnabled((v) => !v)}
                    className="w-full flex items-center justify-between px-2.5 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <Zap className={`w-3 h-3 ${pulseEnabled ? 'text-purple-400' : 'text-slate-500'}`} />
                      <span className={`text-[10px] font-mono ${pulseEnabled ? 'text-purple-300' : 'text-slate-400'}`}>
                        Pulse / Breathe
                      </span>
                    </div>
                    <div className={`w-7 h-3.5 rounded-full transition-all relative flex-shrink-0 ${pulseEnabled ? 'bg-purple-500' : 'bg-white/10'}`}>
                      <div className={`absolute top-0.5 w-2.5 h-2.5 rounded-full bg-white shadow transition-all ${pulseEnabled ? 'left-[14px]' : 'left-0.5'}`} />
                    </div>
                  </button>
                  {pulseEnabled && (
                    <div className="px-2.5 pb-2.5 space-y-2.5 border-t border-purple-500/10">
                      <div className="space-y-1 mt-2">
                        <div className="flex justify-between text-[10px] font-mono">
                          <span className="text-slate-400">Pulse Size</span>
                          <span className="text-purple-400">{Math.round(pulseSize * 100)}%</span>
                        </div>
                        <input type="range" min="0.05" max="0.8" step="0.05" value={pulseSize} onChange={(e) => setPulseSize(parseFloat(e.target.value))} className="w-full" />
                      </div>
                      <div className="space-y-1">
                        <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">Pulse Rate</span>
                        <div className="grid grid-cols-3 gap-1">
                          {([
                            { label: 'Slow',   val: 1 },
                            { label: 'Medium', val: 2 },
                            { label: 'Fast',   val: 4 },
                          ] as const).map(({ label, val }) => (
                            <button
                              key={val}
                              onClick={() => setPulseRateN(val)}
                              className={`py-1 rounded-lg text-[9px] font-mono border transition-all ${
                                pulseRateN === val
                                  ? 'bg-purple-500/15 border-purple-500/40 text-purple-200'
                                  : 'bg-black/20 hover:bg-white/5 border-white/5 text-slate-500 hover:text-slate-300'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

              </div>
            </div>

          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 border-t border-white/5 bg-black/20 flex items-center justify-between">
            <span className="text-[9px] font-mono text-slate-600">Canvas 2D</span>
            <span className="text-[9px] font-mono text-slate-600">{colors.length} points · seed #{seed}</span>
          </div>
        </aside>
      ) : (
        /* ── Left collapsed rail ────────────────────────────────────────────── */
        <div className="w-11 h-full border-r border-white/5 bg-[#07070d] flex flex-col items-center flex-shrink-0 z-20 py-3 gap-3">
          <button
            onClick={() => setShowLeftPanel(true)}
            className="p-2 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 hover:border-purple-500/40 text-purple-400 hover:text-purple-300 transition-all"
            title="Expand Mesh panel [ "
          >
            <PanelLeft className="w-3.5 h-3.5" />
          </button>
          <div className="w-5 h-px bg-white/5" />
          {/* Active colors preview */}
          <div className="flex flex-col gap-1.5">
            {colors.slice(0, 6).map((c, i) => (
              <div key={i} className="w-4 h-4 rounded-full border border-black/30 shadow-sm" style={{ backgroundColor: c }} />
            ))}
          </div>
          <div className="flex-1" />
          {/* Section icons */}
          <div title="Theme"><Layers className="w-3.5 h-3.5 text-slate-700" /></div>
          <div title="Points"><Sparkles className="w-3.5 h-3.5 text-slate-700" /></div>
          <div title="Motion"><Play className="w-3.5 h-3.5 text-slate-700" /></div>
          <div title="Rendering"><Monitor className="w-3.5 h-3.5 text-slate-700" /></div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════════ */}
      {/* STUDIO VIEWPORT — center                                                 */}
      {/* ══════════════════════════════════════════════════════════════════════════ */}
      <div className="flex-1 flex flex-col min-w-0 relative">

        {/* Navbar */}
        <header className="h-14 border-b border-white/5 flex items-center justify-between px-5 bg-[#07070d]/60 backdrop-blur-md z-10">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-purple-600 to-pink-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
              <Sparkles className="w-3.5 h-3.5 text-white animate-pulse" />
            </div>
            <div>
              <span className="font-bold tracking-widest text-sm bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                AETHERM_ESH
              </span>
              <span className="text-[10px] text-purple-400/80 font-mono tracking-wider ml-2 bg-purple-950/40 border border-purple-500/20 px-1.5 py-0.5 rounded uppercase">
                Studio V2.0
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Keyboard hints */}
            <div className="hidden xl:flex items-center gap-1 mr-2">
              {[['Space','Pause'],['R','Random'],['L','Library'],['[','Mesh'],[']','Export']].map(([key, label]) => (
                <span key={key} className="flex items-center gap-1 text-[9px] font-mono text-slate-600 px-1.5 py-0.5 rounded bg-white/3 border border-white/5">
                  <kbd className="text-slate-500">{key}</kbd>
                  <span>{label}</span>
                </span>
              ))}
            </div>

            <button
              onClick={() => setShowLibrary(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 hover:border-purple-500/40 text-xs text-purple-300 transition-all active:scale-95"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Library</span>
            </button>

            <button
              onClick={randomizeAll}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 text-xs text-slate-300 transition-all active:scale-95"
              title="Randomize (R)"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Random</span>
            </button>
          </div>
        </header>

        {/* Canvas stage */}
        <div className="flex-1 flex items-center justify-center p-6 relative">
          <div className="relative">
            {/* Glow */}
            <div className="absolute -inset-0.5 bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl opacity-30 blur-2xl pointer-events-none" />

            {/* Canvas card */}
            <div className="relative rounded-xl overflow-hidden border border-white/10 bg-[#0d0d15] shadow-2xl flex flex-col">
              <canvas
                ref={previewRef}
                width={854}
                height={480}
                className="max-w-[70vw] max-h-[55vh] object-contain block"
              />

              {/* Progress bar — always visible, fills relative to loop period */}
              <div className="h-[2px] bg-white/5">
                <div
                  ref={progressBarRef}
                  className={`h-full transition-none ${seamlessLoop ? 'bg-gradient-to-r from-purple-500 to-pink-500' : 'bg-white/10'}`}
                  style={{ width: seamlessLoop ? '0%' : '100%' }}
                />
              </div>

              {/* Controls bar */}
              <div className="flex items-center justify-between px-3 py-2 bg-[#08080f] border-t border-white/5">
                {/* Left: play/pause + loop badge */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsPaused((p) => !p)}
                    className="w-7 h-7 rounded-full bg-white/6 hover:bg-white/12 flex items-center justify-center transition-all active:scale-90"
                    title="Play / Pause (Space)"
                  >
                    {isPaused
                      ? <Play className="w-3 h-3 text-emerald-400 fill-emerald-400/20" />
                      : <Pause className="w-3 h-3 text-slate-300" />}
                  </button>

                  {seamlessLoop && (
                    <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                      <Infinity className="w-2.5 h-2.5 text-emerald-400" />
                      <span className="text-[9px] font-mono text-emerald-400">
                        {loopCount > 0 ? `${loopCount}×` : 'loop'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Center: timestamp */}
                <span
                  ref={timeDisplayRef}
                  className="text-[10px] font-mono text-slate-500 tabular-nums"
                >
                  {seamlessLoop ? `0.0s / ${duration}s` : '0.0s'}
                </span>

                {/* Right: resolution + ffmpeg indicator */}
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-mono text-slate-700">{W}×{H} · {fps}fps</span>
                  {ffmpegLoaded ? (
                    <div className="w-1.5 h-1.5 rounded-full bg-purple-500" title="FFmpeg H.264" />
                  ) : ffmpegLoading ? (
                    <span title="FFmpeg loading"><Loader2 className="w-2.5 h-2.5 text-amber-500 animate-spin" /></span>
                  ) : (
                    <span title="WebM fallback"><AlertTriangle className="w-2.5 h-2.5 text-rose-500" /></span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════════ */}
      {/* RIGHT SIDEBAR — Export Pipeline                                          */}
      {/* ══════════════════════════════════════════════════════════════════════════ */}
      {showRightPanel ? (
        <aside className="w-72 h-full border-l border-white/5 bg-[#07070d] flex flex-col flex-shrink-0 z-20">

          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-[#07070d]">
            <button
              onClick={() => setShowRightPanel(false)}
              className="p-1.5 rounded-lg bg-white/3 hover:bg-white/8 border border-white/5 text-slate-500 hover:text-slate-300 transition-all"
              title="Collapse ]"
            >
              <PanelRight className="w-3.5 h-3.5" />
            </button>
            <div className="flex items-center gap-2">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-300">Export Pipeline</h2>
              <div className="w-1 h-4 rounded-full bg-gradient-to-b from-pink-500 to-purple-600" />
            </div>
          </div>

          {/* Scrollable settings */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">

            {/* ── Resolution ───────────────────────────────────────────────── */}
            <div className="rounded-xl overflow-hidden border border-purple-500/15 bg-purple-950/10">
              <div className="flex items-center gap-2 px-3 py-2 bg-purple-500/5 border-b border-purple-500/10">
                <Monitor className="w-3 h-3 text-purple-400" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-purple-300/80 flex-1">Resolution</span>
                <span className="text-[9px] font-mono text-purple-400/60">{W}×{H}</span>
              </div>
              <div className="p-3 space-y-2">
                <div className="grid grid-cols-3 gap-1">
                  {RESOLUTIONS.map((r) => (
                    <button
                      key={r.val}
                      onClick={() => setResolution(r.val)}
                      className={`py-1.5 rounded-lg text-[10px] font-mono border transition-all ${
                        resolution === r.val
                          ? 'bg-purple-500/15 border-purple-500/40 text-purple-200'
                          : 'bg-black/20 hover:bg-white/5 border-white/5 text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      <div className="font-bold">{r.label}</div>
                      <div className="text-[8px] opacity-60 mt-0.5">{r.sublabel}</div>
                    </button>
                  ))}
                </div>
                {resolution === 'custom' && (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={customW}
                      onChange={(e) => setCustomW(Math.max(100, parseInt(e.target.value) || 100))}
                      className="flex-1 bg-black/30 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-slate-300 font-mono outline-none focus:border-purple-500/40"
                      placeholder="W"
                    />
                    <span className="text-slate-600 text-xs font-mono">×</span>
                    <input
                      type="number"
                      value={customH}
                      onChange={(e) => setCustomH(Math.max(100, parseInt(e.target.value) || 100))}
                      className="flex-1 bg-black/30 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-slate-300 font-mono outline-none focus:border-purple-500/40"
                      placeholder="H"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* ── Timing ───────────────────────────────────────────────────── */}
            <div className="rounded-xl overflow-hidden border border-emerald-500/15 bg-emerald-950/10">
              <div className="flex items-center gap-2 px-3 py-2 bg-emerald-500/5 border-b border-emerald-500/10">
                <Video className="w-3 h-3 text-emerald-400" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-300/80 flex-1">Timing</span>
                <span className="text-[9px] font-mono text-emerald-400/60">{fps}fps · {duration}s</span>
              </div>
              <div className="p-3 space-y-3">
                {/* FPS */}
                <div className="space-y-1.5">
                  <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">Frame Rate</span>
                  <div className="grid grid-cols-3 gap-1">
                    {FPS_OPTIONS.map((f) => (
                      <button
                        key={f.val}
                        onClick={() => setFps(f.val)}
                        className={`py-1.5 rounded-lg text-[10px] font-mono border transition-all ${
                          fps === f.val
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                            : 'bg-black/20 hover:bg-white/5 border-white/5 text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        <div className="font-bold">{f.label}</div>
                        <div className="text-[8px] opacity-60 mt-0.5">{f.sublabel}</div>
                      </button>
                    ))}
                  </div>
                </div>
                {/* Duration */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-mono">
                    <span className="text-slate-500 uppercase tracking-wider text-[9px]">Duration</span>
                    <span className="text-emerald-400 font-bold">{duration}s</span>
                  </div>
                  <input type="range" min="3" max="60" step="1" value={duration} onChange={(e) => setDuration(parseInt(e.target.value))} className="w-full" />
                </div>
                {/* Seamless loop */}
                <button
                  onClick={() => setSeamlessLoop((v) => !v)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs transition-all ${
                    seamlessLoop
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                      : 'bg-black/20 border-white/8 text-slate-500 hover:text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Infinity className="w-3.5 h-3.5" />
                    <span className="font-mono text-[10px]">Seamless Loop Export</span>
                  </div>
                  <div className={`w-7 h-3.5 rounded-full transition-all relative ${seamlessLoop ? 'bg-emerald-500' : 'bg-white/10'}`}>
                    <div className={`absolute top-0.5 w-2.5 h-2.5 rounded-full bg-white shadow transition-all ${seamlessLoop ? 'left-[14px]' : 'left-0.5'}`} />
                  </div>
                </button>

                <div className="h-px bg-white/5" />

                {/* Fade In */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-mono">
                    <span className="text-slate-500 uppercase tracking-wider text-[9px]">Fade In</span>
                    <span className={`font-bold ${fadeInDuration > 0 ? 'text-emerald-400' : 'text-slate-600'}`}>
                      {fadeInDuration > 0 ? `${fadeInDuration.toFixed(1)}s` : 'Off'}
                    </span>
                  </div>
                  <input type="range" min="0" max="5" step="0.5" value={fadeInDuration} onChange={(e) => setFadeInDuration(parseFloat(e.target.value))} className="w-full" />
                </div>

                {/* Fade Out */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-mono">
                    <span className="text-slate-500 uppercase tracking-wider text-[9px]">Fade Out</span>
                    <span className={`font-bold ${fadeOutDuration > 0 ? 'text-emerald-400' : 'text-slate-600'}`}>
                      {fadeOutDuration > 0 ? `${fadeOutDuration.toFixed(1)}s` : 'Off'}
                    </span>
                  </div>
                  <input type="range" min="0" max="5" step="0.5" value={fadeOutDuration} onChange={(e) => setFadeOutDuration(parseFloat(e.target.value))} className="w-full" />
                </div>

                {/* Fade Color — only visible when fade is active */}
                {(fadeInDuration > 0 || fadeOutDuration > 0) && (
                  <div className="flex items-center justify-between p-2 rounded-lg bg-black/30 border border-white/5">
                    <div className="flex items-center gap-2">
                      <div className="relative w-5 h-5 rounded overflow-hidden border border-white/10 shadow-sm">
                        <div className="absolute inset-0" style={{ backgroundColor: fadeColor }} />
                        <input type="color" value={fadeColor} onChange={(e) => setFadeColor(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer w-full h-full scale-150" />
                      </div>
                      <span className="text-[10px] text-slate-400">Fade Color</span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-500 uppercase">{fadeColor}</span>
                  </div>
                )}

              </div>
            </div>

            {/* FFmpeg error banner */}
            {ffmpegError && (
              <div className="p-3 rounded-xl bg-amber-500/8 border border-amber-500/20 flex gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />
                <span className="text-[10px] text-amber-300/90 leading-relaxed font-mono">{ffmpegError}</span>
              </div>
            )}

          </div>

          {/* ── Sticky export footer ─────────────────────────────────────── */}
          <div className="relative border-t border-white/5 bg-[#07070d] p-3 space-y-2.5">

            {/* Dropdown backdrop */}
            {showExportDropdown && (
              <div className="fixed inset-0 z-10" onClick={() => setShowExportDropdown(false)} />
            )}

            {/* Dropdown menu (opens above) */}
            {showExportDropdown && (
              <div className="absolute bottom-full left-3 right-3 mb-2 rounded-xl overflow-hidden border border-white/10 bg-[#0e0e1a] shadow-2xl shadow-black/70 z-20">
                {/* PNG */}
                <button
                  onClick={() => { exportPNG(); setShowExportDropdown(false); }}
                  disabled={recordingStatus !== 'idle'}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-white/5 transition-all disabled:opacity-40 disabled:cursor-not-allowed border-b border-white/5"
                >
                  <Image className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <div>
                    <div className="text-xs font-semibold font-mono text-slate-200">PNG Still</div>
                    <div className="text-[9px] font-mono text-slate-500">{W}×{H} · current frame</div>
                  </div>
                </button>
                {/* GIF */}
                <button
                  onClick={() => { startGifExport(); setShowExportDropdown(false); }}
                  disabled={recordingStatus !== 'idle' || !ffmpegLoaded}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-white/5 transition-all disabled:opacity-40 disabled:cursor-not-allowed border-b border-white/5"
                >
                  <Film className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <div>
                    <div className="text-xs font-semibold font-mono text-slate-200">Animated GIF</div>
                    <div className="text-[9px] font-mono text-slate-500">{W}×{H} · {fps}fps · {duration}s · seamless loop</div>
                  </div>
                </button>
                {/* MP4 */}
                <button
                  onClick={() => { startExportPipeline(); setShowExportDropdown(false); }}
                  disabled={recordingStatus !== 'idle'}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-white/5 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Download className="w-4 h-4 text-purple-400 flex-shrink-0" />
                  <div>
                    <div className="text-xs font-semibold font-mono text-slate-200">H.264 MP4</div>
                    <div className="text-[9px] font-mono text-slate-500">{W}×{H} · {fps}fps · {duration}s{seamlessLoop ? ' · seamless' : ''}</div>
                  </div>
                </button>
              </div>
            )}

            {/* Split export button */}
            <div className={`flex rounded-xl overflow-hidden border transition-all ${
              recordingStatus !== 'idle' && recordingStatus !== 'done'
                ? 'border-purple-500/20'
                : 'border-purple-500/25 hover:border-purple-400/50'
            }`}>
              {/* Main action — MP4 */}
              <button
                onClick={startExportPipeline}
                disabled={recordingStatus !== 'idle'}
                className="flex-1 py-3 px-4 flex items-center justify-center gap-2 text-xs font-bold font-mono bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white disabled:opacity-70 disabled:cursor-not-allowed transition-all active:scale-[0.99]"
              >
                {recordingStatus === 'capturing' ? (
                  <><Loader2 className="w-3.5 h-3.5 animate-spin" /><span>Capturing {captureProgress}%</span></>
                ) : recordingStatus === 'transcoding' ? (
                  <><Loader2 className="w-3.5 h-3.5 animate-spin" /><span>Encoding {transcodeProgress}%</span></>
                ) : recordingStatus === 'capturing_gif' ? (
                  <><Loader2 className="w-3.5 h-3.5 animate-spin" /><span>GIF Frames {captureProgress}%</span></>
                ) : recordingStatus === 'encoding_gif' ? (
                  <><Loader2 className="w-3.5 h-3.5 animate-spin" /><span>GIF Encode {transcodeProgress}%</span></>
                ) : recordingStatus === 'done' ? (
                  <><CheckCircle className="w-3.5 h-3.5 text-emerald-300" /><span>Download Ready!</span></>
                ) : (
                  <><Download className="w-3.5 h-3.5" /><span>Export MP4</span></>
                )}
              </button>
              {/* Chevron — opens format picker */}
              <button
                onClick={() => setShowExportDropdown((v) => !v)}
                disabled={recordingStatus !== 'idle'}
                className="px-3 bg-purple-700/40 hover:bg-purple-600/50 border-l border-purple-500/30 text-white/80 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                title="Choose export format"
              >
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${showExportDropdown ? 'rotate-180' : ''}`} />
              </button>
            </div>

            {/* Progress bar (active export only) */}
            {recordingStatus !== 'idle' && recordingStatus !== 'done' && (
              <div className="p-2.5 rounded-xl bg-black/40 border border-white/5 space-y-1.5">
                <div className="flex items-center justify-between text-[9px] font-mono">
                  <span className="text-slate-600 uppercase">Pipeline</span>
                  <span className={recordingStatus.includes('gif') ? 'text-amber-400' : 'text-purple-400'}>
                    {recordingStatus === 'capturing'     && 'Rendering VP9…'}
                    {recordingStatus === 'transcoding'   && 'H.264 encode…'}
                    {recordingStatus === 'capturing_gif' && 'GIF frames…'}
                    {recordingStatus === 'encoding_gif'  && 'Palette + dither…'}
                  </span>
                </div>
                <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-100 ${
                      recordingStatus.includes('gif')
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                        : recordingStatus === 'capturing'
                        ? 'bg-gradient-to-r from-purple-500 to-indigo-500'
                        : 'bg-gradient-to-r from-indigo-500 to-pink-500'
                    }`}
                    style={{ width: `${recordingStatus === 'capturing' || recordingStatus === 'capturing_gif' ? captureProgress : transcodeProgress}%` }}
                  />
                </div>
                <p className="text-[8px] text-slate-600">
                  {recordingStatus === 'capturing' || recordingStatus === 'capturing_gif'
                    ? 'Keep this tab active while rendering'
                    : recordingStatus === 'encoding_gif'
                    ? 'Building 256-color palette…'
                    : 'Compiling H.264 via WebAssembly…'}
                </p>
              </div>
            )}

            {/* Status line */}
            <div className="flex items-center justify-between text-[9px] font-mono text-slate-600">
              <span>{W}×{H} · {fps}fps · {duration}s</span>
              <span className={seamlessLoop ? 'text-emerald-600' : ''}>
                {seamlessLoop ? '∞ seamless' : 'linear'}
              </span>
            </div>
          </div>
        </aside>
      ) : (
        /* ── Right collapsed rail ───────────────────────────────────────────── */
        <div className="w-11 h-full border-l border-white/5 bg-[#07070d] flex flex-col items-center flex-shrink-0 z-20 py-3 gap-3">
          <button
            onClick={() => setShowRightPanel(true)}
            className="p-2 rounded-lg bg-pink-500/10 hover:bg-pink-500/20 border border-pink-500/20 hover:border-pink-500/40 text-pink-400 hover:text-pink-300 transition-all"
            title="Expand Export panel ]"
          >
            <PanelRight className="w-3.5 h-3.5" />
          </button>
          <div className="w-5 h-px bg-white/5" />
          {/* Section icons */}
          <div title="Resolution"><Monitor className="w-3.5 h-3.5 text-slate-700" /></div>
          <div title="Timing"><Video className="w-3.5 h-3.5 text-slate-700" /></div>
          <div title="Seamless Loop"><Infinity className={`w-3.5 h-3.5 ${seamlessLoop ? 'text-emerald-600' : 'text-slate-700'}`} /></div>
          <div className="flex-1" />
          {/* Mini specs */}
          <span className="text-[8px] font-mono text-slate-700 leading-none">{fps}fps</span>
          <span className="text-[8px] font-mono text-slate-700 leading-none">{duration}s</span>
          <div title="Export"><Download className="w-3.5 h-3.5 text-slate-700" /></div>
        </div>
      )}
    </div>
  );
}
