import { useState, useRef, useEffect, useMemo } from 'react';
import { X, Search, BookMarked, Trash2, Upload, Download, Check } from 'lucide-react';
import type { Theme, ThemeCategory, CustomTheme, ThemeSettings } from '../types';
import { LIBRARY_THEMES, CATEGORY_COLORS } from '../data/themes';
import { themeGradientCSS } from '../utils/canvas';

interface ThemeLibraryProps {
  isOpen: boolean;
  activeThemeId: string | null;
  currentSettings: ThemeSettings;
  customThemes: CustomTheme[];
  onClose: () => void;
  onApply: (theme: Theme) => void;
  onDeleteCustom: (id: string) => void;
  onExportCustom: () => void;
  onImportCustom: (file: File) => void;
}

const ALL_CATEGORIES: ThemeCategory[] = ['Cosmic', 'Nature', 'Neon', 'Pastel', 'Fire', 'Ice', 'Dark', 'Custom'];

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  const hrs = Math.floor(mins / 60);
  const days = Math.floor(hrs / 24);
  if (days > 0) return `${days}d ago`;
  if (hrs > 0) return `${hrs}h ago`;
  if (mins > 0) return `${mins}m ago`;
  return 'just now';
}

function ThemeCard({
  theme,
  isActive,
  isCustom,
  onApply,
  onDelete,
}: {
  theme: Theme;
  isActive: boolean;
  isCustom: boolean;
  onApply: () => void;
  onDelete?: () => void;
}) {
  const { colors, bgColor, blur, intensity, radius, speed } = theme.settings;
  const gradientBg = themeGradientCSS(colors, bgColor);
  const catColor = CATEGORY_COLORS[theme.category] ?? '#6b7280';

  return (
    <div
      className={`group relative flex flex-col rounded-xl overflow-hidden border transition-all duration-200 cursor-pointer ${
        isActive
          ? 'border-purple-500/60 shadow-lg shadow-purple-500/20 ring-1 ring-purple-500/30'
          : 'border-white/8 hover:border-white/20'
      }`}
      onClick={onApply}
    >
      {/* Gradient Preview */}
      <div
        className="h-[90px] flex-shrink-0 relative"
        style={{ background: gradientBg }}
      >
        {isActive && (
          <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-purple-500 flex items-center justify-center shadow-lg">
            <Check className="w-3 h-3 text-white" />
          </div>
        )}
        {/* Apply overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 flex items-center justify-center transition-all duration-200 opacity-0 group-hover:opacity-100">
          <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-white text-[10px] font-semibold border border-white/20">
            Apply Theme
          </span>
        </div>
      </div>

      {/* Card Info */}
      <div className="flex flex-col gap-1.5 p-2.5 bg-[#0d0d18]">
        <div className="flex items-start justify-between gap-1">
          <span className="text-xs font-semibold text-slate-200 leading-tight truncate">{theme.name}</span>
          {isCustom && onDelete && (
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              className="flex-shrink-0 p-0.5 text-slate-600 hover:text-rose-400 transition-colors"
              title="Delete theme"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Category badge */}
        <div className="flex items-center justify-between">
          <span
            className="text-[9px] font-mono px-1.5 py-0.5 rounded-full"
            style={{
              backgroundColor: `${catColor}22`,
              color: catColor,
              border: `1px solid ${catColor}44`,
            }}
          >
            {theme.category}
          </span>
          {isCustom && (theme as CustomTheme).savedAt && (
            <span className="text-[9px] text-slate-600 font-mono">
              {formatRelativeTime((theme as CustomTheme).savedAt)}
            </span>
          )}
        </div>

        {/* Color swatches */}
        <div className="flex items-center gap-1">
          {colors.slice(0, 6).map((col, i) => (
            <div
              key={i}
              className="w-3 h-3 rounded-full border border-black/30 flex-shrink-0"
              style={{ backgroundColor: col }}
              title={col}
            />
          ))}
          {colors.length > 6 && (
            <span className="text-[9px] text-slate-600">+{colors.length - 6}</span>
          )}
        </div>

        {/* Settings preview for custom themes */}
        {isCustom && (
          <div className="flex items-center gap-2 flex-wrap mt-0.5">
            {[
              { label: 'Blur', val: `${blur}px` },
              { label: 'Speed', val: `${speed.toFixed(1)}x` },
              { label: 'Radius', val: radius.toFixed(1) },
              { label: 'Intensity', val: intensity.toFixed(1) },
            ].map(({ label, val }) => (
              <span key={label} className="text-[8px] font-mono text-slate-600">
                {label}: <span className="text-slate-500">{val}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ThemeLibrary({
  isOpen,
  activeThemeId,
  customThemes,
  onClose,
  onApply,
  onDeleteCustom,
  onExportCustom,
  onImportCustom,
}: ThemeLibraryProps) {
  const [activeCategory, setActiveCategory] = useState<ThemeCategory | 'All'>('All');
  const [search, setSearch] = useState('');
  const importInputRef = useRef<HTMLInputElement>(null);

  // Reset category / search when opening
  useEffect(() => {
    if (isOpen) {
      setSearch('');
    }
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handle = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [isOpen, onClose]);

  const allThemes: Theme[] = useMemo(
    () => [...LIBRARY_THEMES, ...customThemes],
    [customThemes]
  );

  const filtered = useMemo(() => {
    let list = activeCategory === 'All' ? allThemes : allThemes.filter((t) => t.category === activeCategory);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.tags?.some((tag) => tag.toLowerCase().includes(q))
      );
    }
    return list;
  }, [allThemes, activeCategory, search]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: allThemes.length };
    for (const t of allThemes) {
      counts[t.category] = (counts[t.category] ?? 0) + 1;
    }
    return counts;
  }, [allThemes]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative z-10 w-[90vw] max-w-6xl h-[85vh] flex flex-col rounded-2xl overflow-hidden border border-white/10 bg-[#07070f] shadow-2xl shadow-black/60">

        {/* Header */}
        <div className="flex-shrink-0 flex items-center gap-4 px-6 py-4 border-b border-white/5 bg-[#09090f]">
          <div className="flex items-center gap-2">
            <BookMarked className="w-4 h-4 text-purple-400" />
            <h2 className="font-bold text-sm text-white tracking-wide">Theme Library</h2>
            <span className="text-[10px] font-mono text-slate-600 ml-1">
              {allThemes.length} themes
            </span>
          </div>

          {/* Search */}
          <div className="flex-1 max-w-xs relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-600 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search themes, tags, colors..."
              className="w-full bg-white/5 border border-white/8 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-300 placeholder-slate-600 outline-none focus:border-purple-500/40 focus:bg-white/8 transition-all"
            />
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {/* Import */}
            <button
              onClick={() => importInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/8 text-[10px] text-slate-400 hover:text-slate-200 transition-all"
              title="Import custom themes from JSON"
            >
              <Upload className="w-3 h-3" />
              <span>Import</span>
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportCustom(file);
                e.target.value = '';
              }}
            />

            {/* Export */}
            <button
              onClick={onExportCustom}
              disabled={customThemes.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/8 text-[10px] text-slate-400 hover:text-slate-200 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              title="Export custom themes to JSON"
            >
              <Download className="w-3 h-3" />
              <span>Export Custom</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/8 text-slate-400 hover:text-white transition-all ml-2"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex-shrink-0 flex items-center gap-1 px-6 py-3 border-b border-white/5 overflow-x-auto">
          {(['All', ...ALL_CATEGORIES] as const).map((cat) => {
            const count = categoryCounts[cat] ?? 0;
            const catColor = cat === 'All' ? '#a855f7' : CATEGORY_COLORS[cat];
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-medium whitespace-nowrap border transition-all ${
                  isActive
                    ? 'border-purple-500/40 bg-purple-500/10 text-purple-300'
                    : 'border-white/5 bg-white/2 text-slate-500 hover:text-slate-300 hover:bg-white/5'
                }`}
              >
                <span>{cat}</span>
                <span
                  className="font-mono text-[9px] px-1 rounded"
                  style={
                    isActive
                      ? { color: catColor, backgroundColor: `${catColor}22` }
                      : { color: '#6b7280' }
                  }
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-3 text-slate-600">
              <Search className="w-8 h-8 opacity-40" />
              <p className="text-sm">No themes found for "{search}"</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {filtered.map((theme) => (
                <ThemeCard
                  key={theme.id}
                  theme={theme}
                  isActive={theme.id === activeThemeId}
                  isCustom={theme.category === 'Custom'}
                  onApply={() => onApply(theme)}
                  onDelete={
                    theme.category === 'Custom'
                      ? () => onDeleteCustom(theme.id)
                      : undefined
                  }
                />
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 px-6 py-3 border-t border-white/5 bg-[#05050a] flex items-center justify-between text-[9px] font-mono text-slate-600">
          <span>
            {filtered.length} of {allThemes.length} themes
            {search && ` matching "${search}"`}
          </span>
          <span>Press ESC to close · Click any theme to apply</span>
        </div>
      </div>
    </div>
  );
}
