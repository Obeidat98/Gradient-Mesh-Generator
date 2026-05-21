import { useState, useEffect, useRef, useCallback } from "react";
import { 
  Play, 
  Pause, 
  Settings, 
  Layers, 
  Download, 
  Sparkles, 
  RotateCcw, 
  Plus, 
  Trash2, 
  Sliders, 
  Video,
  Monitor, 
  Loader2, 
  CheckCircle,
  AlertTriangle
} from "lucide-react";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { toBlobURL } from "@ffmpeg/util";

// ── Types ────────────────────────────────────────────────────────────────────
interface Point {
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

interface RenderOpts {
  blur: number;
  intensity: number;
  radius: number;
  bgColor: string;
}

// ── Utility Functions ─────────────────────────────────────────────────────────
function hexToRgb(hex: string): [number, number, number] {
  // Handle shorthand hex like #fff
  const fullHex = hex.length === 4 
    ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}` 
    : hex;
  const r = parseInt(fullHex.slice(1, 3), 16) || 0;
  const g = parseInt(fullHex.slice(3, 5), 16) || 0;
  const b = parseInt(fullHex.slice(5, 7), 16) || 0;
  return [r, g, b];
}

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

function buildPoints(colors: string[], seed: number, w: number, h: number): Point[] {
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

// ── Canvas Renderer ──────────────────────────────────────────────────────────
function renderFrame(ctx: CanvasRenderingContext2D, points: Point[], t: number, w: number, h: number, opts: RenderOpts) {
  const { blur, intensity, radius, bgColor } = opts;

  ctx.clearRect(0, 0, w, h);

  // Background fill
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.filter = blur > 0 ? `blur(${blur}px)` : "none";

  for (const p of points) {
    const px = w / 2 + Math.sin(t * p.freqX + p.phaseX) * (p.rangeX * w);
    const py = h / 2 + Math.cos(t * p.freqY + p.phaseY) * (p.rangeY * h);
    const r = radius * Math.min(w, h) * p.ampMod;

    const [rr, gg, bb] = hexToRgb(p.color);
    const grad = ctx.createRadialGradient(px, py, 0, px, py, r);
    grad.addColorStop(0, `rgba(${rr},${gg},${bb},${intensity})`);
    grad.addColorStop(0.5, `rgba(${rr},${gg},${bb},${intensity * 0.4})`);
    grad.addColorStop(1, `rgba(${rr},${gg},${bb},0)`);

    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.restore();
}

// ── Default Presets ──────────────────────────────────────────────────────────
const PRESETS: Record<string, string[]> = {
  Aurora: ["#a855f7", "#ec4899", "#3b82f6", "#10b981", "#f59e0b"],
  Sunset: ["#ff6b6b", "#feca57", "#ff9ff3", "#54a0ff", "#ff9f43"],
  Ocean: ["#0652DD", "#1289A7", "#12CBC4", "#C4E538", "#006266"],
  Neon: ["#ff00ff", "#00ffff", "#ff0090", "#7700ff", "#00ff88"],
  Pastel: ["#ffb3ba", "#ffdfba", "#ffffba", "#baffc9", "#bae1ff"],
  Dusk: ["#2d3561", "#c05c7e", "#f3826f", "#ffb961", "#a8d8ea"],
};

const DEFAULT_COLORS = PRESETS.Aurora;

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number | null>(null);
  const tRef = useRef<number>(0);
  const pointsRef = useRef<Point[]>([]);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // FFmpeg related state
  const ffmpegRef = useRef<FFmpeg | null>(null);
  const [ffmpegLoaded, setFfmpegLoaded] = useState<boolean>(false);
  const [ffmpegLoading, setFfmpegLoading] = useState<boolean>(false);
  const [ffmpegError, setFfmpegError] = useState<string | null>(null);

  // Mesh States
  const [colors, setColors] = useState<string[]>(DEFAULT_COLORS);
  const [blur, setBlur] = useState<number>(60);
  const [intensity, setIntensity] = useState<number>(0.85);
  const [radius, setRadius] = useState<number>(0.7);
  const [speed, setSpeed] = useState<number>(0.4);
  const [seed, setSeed] = useState<number>(42);
  const [bgColor, setBgColor] = useState<string>("#05050a");
  const [duration, setDuration] = useState<number>(10);
  const [resolution, setResolution] = useState<string>("1280x720");
  const [fps] = useState<number>(30);

  // Studio States
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [activePreset, setActivePreset] = useState<string>("Aurora");
  const [showPanel, setShowPanel] = useState<boolean>(true);
  
  // Pipeline status States
  const [recordingStatus, setRecordingStatus] = useState<"idle" | "capturing" | "transcoding" | "done">("idle");
  const [captureProgress, setCaptureProgress] = useState<number>(0);
  const [transcodeProgress, setTranscodeProgress] = useState<number>(0);

  const W = parseInt(resolution.split("x")[0]);
  const H = parseInt(resolution.split("x")[1]);

  // Load FFmpeg WASM on mount
  useEffect(() => {
    const loadFFmpeg = async () => {
      setFfmpegLoading(true);
      setFfmpegError(null);
      try {
        const ffmpeg = new FFmpeg();
        ffmpegRef.current = ffmpeg;

        // Custom logs from FFmpeg compilation
        ffmpeg.on("log", ({ message }) => {
          console.log("[FFmpeg Log]", message);
        });

        // Handle transcoding progress feedback
        ffmpeg.on("progress", ({ progress }) => {
          setTranscodeProgress(Math.round(progress * 100));
        });

        const baseURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm";
        await ffmpeg.load({
          coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
          wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
        });

        setFfmpegLoaded(true);
        console.log("ffmpeg.wasm pipeline loaded successfully!");
      } catch (err: any) {
        console.error("Failed to load ffmpeg.wasm:", err);
        setFfmpegError(
          "SharedArrayBuffer is disabled or CDN resources failed to load. Falling back to native .webm exports."
        );
      } finally {
        setFfmpegLoading(false);
      }
    };

    loadFFmpeg();
  }, []);

  // Rebuild mathematical points when properties update
  useEffect(() => {
    pointsRef.current = buildPoints(colors, seed, W, H);
  }, [colors, seed, W, H]);

  // Live preview drawing loop
  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas || isPaused || recordingStatus === "capturing") return;
    
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let last = performance.now();

    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      tRef.current += dt * speed;
      
      renderFrame(ctx, pointsRef.current, tRef.current, canvas.width, canvas.height, {
        blur: blur * (canvas.width / W),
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
  }, [blur, intensity, radius, speed, bgColor, W, H, isPaused, recordingStatus]);

  // Handle manual frame render for static paused scenes
  const forcePreviewRender = useCallback(() => {
    const canvas = previewRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    renderFrame(ctx, pointsRef.current, tRef.current, canvas.width, canvas.height, {
      blur: blur * (canvas.width / W),
      intensity,
      radius,
      bgColor,
    });
  }, [blur, intensity, radius, bgColor, W]);

  useEffect(() => {
    if (isPaused) {
      forcePreviewRender();
    }
  }, [isPaused, forcePreviewRender]);

  // ── High-Quality MP4 Transcoding Pipeline ───────────────────────────────────
  const startExportPipeline = useCallback(async () => {
    const exportCanvas = canvasRef.current;
    if (!exportCanvas) return;
    
    const ctx = exportCanvas.getContext("2d");
    if (!ctx) return;

    // Set output canvas to exact full-fidelity target resolution
    exportCanvas.width = W;
    exportCanvas.height = H;

    // Rebuild independent high-res movement parameters
    const pts = buildPoints(colors, seed, W, H);
    const totalFrames = duration * fps;
    let currentFrame = 0;
    let t = 0;

    chunksRef.current = [];
    setRecordingStatus("capturing");
    setCaptureProgress(0);
    setTranscodeProgress(0);

    // Capture Canvas stream at maximum quality settings
    const stream = exportCanvas.captureStream(fps);
    const recorder = new MediaRecorder(stream, {
      mimeType: "video/webm;codecs=vp9",
      videoBitsPerSecond: 16_000_000, // Ultra high bitrate for crisp details
    });
    
    recorderRef.current = recorder;

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        chunksRef.current.push(e.data);
      }
    };

    recorder.onstop = async () => {
      const webmBlob = new Blob(chunksRef.current, { type: "video/webm" });
      
      // FALLBACK ROUTINE: If ffmpeg didn't load, instantly download the raw WebM file
      if (!ffmpegRef.current || !ffmpegLoaded) {
        setRecordingStatus("done");
        const fallbackUrl = URL.createObjectURL(webmBlob);
        const a = document.createElement("a");
        a.href = fallbackUrl;
        a.download = `aether_${Date.now()}.webm`;
        a.click();
        URL.revokeObjectURL(fallbackUrl);
        setTimeout(() => setRecordingStatus("idle"), 1500);
        return;
      }

      // FFmpeg Transcoding Step
      try {
        setRecordingStatus("transcoding");
        const ffmpeg = ffmpegRef.current;
        
        // Write WebM blob to local memory filesystem
        const inputData = new Uint8Array(await webmBlob.arrayBuffer());
        await ffmpeg.writeFile("input.webm", inputData);

        // Compile to premium highly-compatible MP4 (h264, yuv420p)
        await ffmpeg.exec([
          "-i", "input.webm",
          "-c:v", "libx264",
          "-pix_fmt", "yuv420p",
          "-b:v", "12M",          // High bitrate for perfect details
          "-preset", "medium",
          "output.mp4"
        ]);

        // Read compiled MP4 file
        const data = await ffmpeg.readFile("output.mp4");
        const mp4Blob = new Blob([data as any], { type: "video/mp4" });

        // Trigger immediate browser download
        const downloadUrl = URL.createObjectURL(mp4Blob);
        const a = document.createElement("a");
        a.href = downloadUrl;
        a.download = `aether_mesh_${W}x${H}_${Date.now()}.mp4`;
        a.click();
        URL.revokeObjectURL(downloadUrl);
        
        setRecordingStatus("done");
        // Clear files from ffmpeg virtual memory
        await ffmpeg.deleteFile("input.webm");
        await ffmpeg.deleteFile("output.mp4");
        
        setTimeout(() => setRecordingStatus("idle"), 2000);
      } catch (err) {
        console.error("FFmpeg transcoding failed:", err);
        setRecordingStatus("done");
        
        // Final disaster recovery download WebM if transcode fails
        const url = URL.createObjectURL(webmBlob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `aether_fallback_${Date.now()}.webm`;
        a.click();
        URL.revokeObjectURL(url);
        
        setTimeout(() => setRecordingStatus("idle"), 2000);
      }
    };

    // Begin capturing canvas output
    recorder.start();

    // Custom frame-by-frame renderer loops independent of window requestAnimationFrame (no drop frames)
    const renderInterval = 1000 / fps;
    const renderNextFrame = () => {
      if (currentFrame >= totalFrames) {
        recorder.stop();
        return;
      }
      
      // Increment math phase exactly relative to set framerate
      t += speed / fps;
      renderFrame(ctx, pts, t, W, H, { blur, intensity, radius, bgColor });
      
      currentFrame++;
      setCaptureProgress(Math.round((currentFrame / totalFrames) * 100));
      
      setTimeout(renderNextFrame, renderInterval);
    };

    renderNextFrame();
  }, [colors, seed, blur, intensity, radius, speed, bgColor, duration, fps, W, H, ffmpegLoaded]);

  // Color modifiers
  const addColor = () => {
    if (colors.length < 10) {
      setColors([...colors, "#a855f7"]);
    }
  };

  const removeColor = (idx: number) => {
    if (colors.length > 2) {
      setColors(colors.filter((_, i) => i !== idx));
    }
  };

  const updateColor = (idx: number, val: string) => {
    setColors(colors.map((c, i) => (i === idx ? val : c)));
  };

  const applyPreset = (name: string) => {
    setColors(PRESETS[name]);
    setActivePreset(name);
  };

  const togglePlayback = () => {
    setIsPaused(!isPaused);
  };

  const randomizeAll = () => {
    const newSeed = Math.floor(Math.random() * 999) + 1;
    setSeed(newSeed);
    
    // Choose 3-6 random colors
    const numColors = 3 + Math.floor(Math.random() * 4);
    const pool = ["#a855f7", "#ec4899", "#3b82f6", "#10b981", "#f59e0b", "#ff6b6b", "#ff9ff3", "#54a0ff", "#c4e538", "#ff0090", "#00ffff"];
    const shuffled = [...pool].sort(() => 0.5 - Math.random());
    setColors(shuffled.slice(0, numColors));
    setActivePreset("Custom");
  };

  return (
    <div className="flex h-screen w-screen bg-[#050508] text-slate-100 font-sans select-none overflow-hidden relative">
      
      {/* Background Ambience Glow */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-purple-500/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] rounded-full bg-pink-500/5 blur-[120px] pointer-events-none" />

      {/* Canvas for High-Res Recording (Hidden in production viewport) */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Main Studio Viewport */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        
        {/* Sleek Top Navbar */}
        <header className="h-16 border-b border-white/5 flex items-center justify-between px-8 bg-[#07070d]/60 backdrop-blur-md z-10">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-pink-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
              <Sparkles className="w-4.5 h-4.5 text-white animate-pulse" />
            </div>
            <div>
              <span className="font-bold tracking-widest text-sm bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                AETHERM_ESH
              </span>
              <span className="text-[10px] text-purple-400/80 font-mono tracking-wider ml-2 bg-purple-950/40 border border-purple-500/20 px-1.5 py-0.5 rounded uppercase">
                Studio V1.2.0
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={randomizeAll}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 text-xs text-slate-300 transition-all active:scale-95"
              title="Generate entirely random seed and palette"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Randomize Studio</span>
            </button>

            <button
              onClick={() => setShowPanel(!showPanel)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs transition-all active:scale-95 ${
                showPanel
                  ? "bg-purple-500/10 border-purple-500/30 text-purple-300"
                  : "bg-white/5 border-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>{showPanel ? "Collapse Interface" : "Expand Interface"}</span>
            </button>
          </div>
        </header>

        {/* Dynamic Studio Stage */}
        <div className="flex-1 flex items-center justify-center p-8 relative">
          
          {/* Centered Canvas Container with responsive neon glow */}
          <div className="relative group">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl opacity-30 blur-2xl group-hover:opacity-40 transition-opacity duration-700 pointer-events-none" />
            
            <div className="relative rounded-xl overflow-hidden border border-white/10 bg-[#0d0d15] shadow-2xl flex flex-col">
              <canvas
                ref={previewRef}
                width={854}
                height={480}
                className="max-w-[70vw] max-h-[55vh] object-contain block transition-transform duration-300"
              />

              {/* In-Preview Interactive Controls HUD */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 rounded-full bg-[#0a0a0f]/80 border border-white/10 backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <button
                  onClick={togglePlayback}
                  className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white transition-all active:scale-90"
                  title={isPaused ? "Play Live Mesh" : "Pause Live Mesh"}
                >
                  {isPaused ? <Play className="w-4 h-4 text-emerald-400 fill-emerald-400/20" /> : <Pause className="w-4 h-4" />}
                </button>
                <div className="w-[1px] h-4 bg-white/10 mx-1" />
                <span className="text-[10px] font-mono text-slate-400">
                  {resolution} @ {fps}FPS
                </span>
              </div>
            </div>
          </div>

          {/* Left Side Status Floating Tags */}
          <div className="absolute bottom-6 left-8 flex flex-col gap-2 pointer-events-none">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/40 border border-white/5 backdrop-blur-md">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-mono text-slate-300">Web Audio Context: Idle</span>
            </div>
            {ffmpegLoaded ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/40 border border-purple-500/20 backdrop-blur-md">
                <div className="w-2 h-2 rounded-full bg-purple-500" />
                <span className="text-[10px] font-mono text-purple-300">FFmpeg.wasm: H.264 Pipeline Active</span>
              </div>
            ) : ffmpegLoading ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/40 border border-amber-500/20 backdrop-blur-md">
                <Loader2 className="w-3 h-3 text-amber-500 animate-spin" />
                <span className="text-[10px] font-mono text-amber-300">FFmpeg.wasm: Initializing...</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/40 border border-red-500/20 backdrop-blur-md">
                <AlertTriangle className="w-3 h-3 text-rose-500" />
                <span className="text-[10px] font-mono text-rose-400">FFmpeg.wasm: Native WebM Fallback</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Control Studio Sidebar Panel (Right Column) */}
      {showPanel && (
        <aside className="w-80 h-full border-l border-white/5 bg-[#07070d]/80 backdrop-blur-md flex flex-col flex-shrink-0 z-20">
          
          {/* Studio Panel Menu Header */}
          <div className="p-5 border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-purple-400" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">Studio Panel</h2>
            </div>
            <span className="text-[9px] font-mono text-slate-500 uppercase">Interactive control</span>
          </div>

          {/* Scrolling Panel Options */}
          <div className="flex-1 overflow-y-auto p-5 space-y-6">
            
            {/* Standard Presets Section */}
            <section className="space-y-3">
              <label className="text-[10px] font-mono font-semibold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                <Layers className="w-3 h-3 text-slate-500" />
                <span>Theme Presets</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {Object.keys(PRESETS).map((name) => (
                  <button
                    key={name}
                    onClick={() => applyPreset(name)}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border transition-all duration-200 active:scale-95 ${
                      activePreset === name
                        ? "bg-purple-500/10 border-purple-500/30 text-purple-300 shadow-inner"
                        : "bg-white/2 hover:bg-white/5 border-white/5 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <span>{name}</span>
                    <div className="flex -space-x-1.5">
                      {PRESETS[name].slice(0, 3).map((col, cIdx) => (
                        <div
                          key={cIdx}
                          className="w-2.5 h-2.5 rounded-full border border-[#07070d] shadow-sm"
                          style={{ backgroundColor: col }}
                        />
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Interactive Points Custom Color Editor */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-mono font-semibold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-slate-500" />
                  <span>Mesh Points ({colors.length})</span>
                </label>
                {colors.length < 10 && (
                  <button
                    onClick={addColor}
                    className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-purple-500/10 border border-purple-500/30 text-[10px] text-purple-300 hover:bg-purple-500/20 transition-all"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add</span>
                  </button>
                )}
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {colors.map((c, i) => (
                  <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-white/2 border border-white/5 group/color">
                    <div className="relative w-7 h-7 rounded-md overflow-hidden border border-white/10 flex-shrink-0">
                      <div className="absolute inset-0" style={{ backgroundColor: c }} />
                      <input
                        type="color"
                        value={c}
                        onChange={(e) => updateColor(i, e.target.value)}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full scale-150"
                      />
                    </div>
                    <span className="font-mono text-xs text-slate-400 flex-1 uppercase">
                      {c}
                    </span>
                    {colors.length > 2 && (
                      <button
                        onClick={() => removeColor(i)}
                        className="opacity-0 group-hover/color:opacity-100 p-1 text-slate-500 hover:text-rose-400 transition-all"
                        title="Delete mesh point"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Animation Speed and Noise Seed Parameters */}
            <section className="space-y-4">
              <label className="text-[10px] font-mono font-semibold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                <Play className="w-3 h-3 text-slate-500" />
                <span>Motion System</span>
              </label>

              {/* Speed Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400">Flow Speed</span>
                  <span className="text-purple-400 font-semibold">{speed.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="2.00"
                  step="0.05"
                  value={speed}
                  onChange={(e) => setSpeed(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>

              {/* Random Noise Seed */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400">Motion Noise Seed</span>
                  <span className="text-purple-400 font-semibold">#{seed}</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="999"
                  step="1"
                  value={seed}
                  onChange={(e) => setSeed(parseInt(e.target.value))}
                  className="w-full"
                />
              </div>
            </section>

            {/* Rendering Subsystem Configuration */}
            <section className="space-y-4">
              <label className="text-[10px] font-mono font-semibold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                <Monitor className="w-3 h-3 text-slate-500" />
                <span>Rendering Engine</span>
              </label>

              {/* Blur Radius Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400">Blur Radius</span>
                  <span className="text-purple-400 font-semibold">{blur}px</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="200"
                  step="5"
                  value={blur}
                  onChange={(e) => setBlur(parseInt(e.target.value))}
                  className="w-full"
                />
              </div>

              {/* Blob Intensity Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400">Color Intensity</span>
                  <span className="text-purple-400 font-semibold">{intensity.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0.10"
                  max="1.50"
                  step="0.05"
                  value={intensity}
                  onChange={(e) => setIntensity(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>

              {/* Blob Radius Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400">Blob Scale (Radius)</span>
                  <span className="text-purple-400 font-semibold">{radius.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0.20"
                  max="1.80"
                  step="0.05"
                  value={radius}
                  onChange={(e) => setRadius(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>

              {/* Solid Background Fill Color */}
              <div className="flex items-center justify-between p-2 rounded-lg bg-white/2 border border-white/5">
                <div className="flex items-center gap-2">
                  <div className="relative w-6 h-6 rounded-md overflow-hidden border border-white/10">
                    <div className="absolute inset-0" style={{ backgroundColor: bgColor }} />
                    <input
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full scale-150"
                    />
                  </div>
                  <span className="text-xs text-slate-300">Canvas Base BG</span>
                </div>
                <span className="font-mono text-xs text-slate-500 uppercase">{bgColor}</span>
              </div>
            </section>

            {/* Video Compile & Export Pipeline */}
            <section className="space-y-4 pt-2">
              <label className="text-[10px] font-mono font-semibold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                <Video className="w-3 h-3 text-slate-500" />
                <span>Export pipeline</span>
              </label>

              {/* Target Dimensions Presets */}
              <div className="space-y-2">
                <span className="text-[10px] text-slate-400 block font-mono">Resolution preset</span>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { label: "720p HD", val: "1280x720" },
                    { label: "1080p FHD", val: "1920x1080" },
                    { label: "Square", val: "1080x1080" }
                  ].map((preset) => (
                    <button
                      key={preset.val}
                      onClick={() => setResolution(preset.val)}
                      className={`py-1.5 rounded-md text-[10px] font-mono border transition-all ${
                        resolution === preset.val
                          ? "bg-purple-500/10 border-purple-500/30 text-purple-300"
                          : "bg-white/2 hover:bg-white/5 border-white/5 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      <div className="font-semibold">{preset.val}</div>
                      <div className="text-[8px] opacity-60 mt-0.5">{preset.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Video Timeline Duration Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400">Timeline Length</span>
                  <span className="text-purple-400 font-semibold">{duration} seconds</span>
                </div>
                <input
                  type="range"
                  min="3"
                  max="60"
                  step="1"
                  value={duration}
                  onChange={(e) => setDuration(parseInt(e.target.value))}
                  className="w-full"
                />
              </div>

              {ffmpegError && (
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 flex gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                  <span className="text-[10px] text-amber-300/90 leading-relaxed font-mono">
                    {ffmpegError}
                  </span>
                </div>
              )}

              {/* Trigger Build CTA Button */}
              <div className="space-y-2 pt-2">
                <button
                  onClick={startExportPipeline}
                  disabled={recordingStatus !== "idle"}
                  className={`w-full py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-xs font-bold font-mono tracking-wider transition-all duration-300 shadow-lg ${
                    recordingStatus !== "idle"
                      ? "bg-purple-500/10 text-purple-400 border border-purple-500/20 cursor-default"
                      : "bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-purple-500/15 border border-purple-500/20 hover:border-purple-400/40 hover:scale-[1.02] active:scale-95 cursor-pointer"
                  }`}
                >
                  {recordingStatus === "idle" ? (
                    <>
                      <Download className="w-4 h-4 text-purple-100" />
                      <span>Export .MP4 (Native)</span>
                    </>
                  ) : recordingStatus === "capturing" ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-purple-400" />
                      <span>Capturing Canvas ({captureProgress}%)</span>
                    </>
                  ) : recordingStatus === "transcoding" ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-pink-400" />
                      <span>Compiling .MP4 ({transcodeProgress}%)</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4 text-emerald-400" />
                      <span>Download Ready!</span>
                    </>
                  )}
                </button>

                {/* Progress detail labels */}
                {recordingStatus !== "idle" && (
                  <div className="p-3 rounded-lg bg-black/40 border border-white/5 space-y-2">
                    <div className="flex items-center justify-between text-[9px] font-mono">
                      <span className="text-slate-500 uppercase">Process pipeline:</span>
                      <span className="text-purple-400">
                        {recordingStatus === "capturing" ? "Recording VP9 stream" : "Transcoding video codec"}
                      </span>
                    </div>

                    <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-100 ${
                          recordingStatus === "capturing" 
                            ? "bg-gradient-to-r from-purple-500 to-indigo-500" 
                            : "bg-gradient-to-r from-indigo-500 to-pink-500"
                        }`}
                        style={{ 
                          width: `${recordingStatus === "capturing" ? captureProgress : transcodeProgress}%` 
                        }}
                      />
                    </div>

                    <span className="text-[8px] text-slate-500 leading-normal block">
                      {recordingStatus === "capturing" 
                        ? `Rendering high-res canvas frame buffer (${W}x${H}). Do not switch tabs...` 
                        : `Transcoding frames into H.264 MP4 container inside WebAssembly virtual container...`}
                    </span>
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Footer stats */}
          <div className="p-5 border-t border-white/5 bg-black/20 flex items-center justify-between text-[9px] text-slate-500 font-mono">
            <span>Core: canvas-context-2d</span>
            <span>Target: webm + x264</span>
          </div>
        </aside>
      )}
    </div>
  );
}
