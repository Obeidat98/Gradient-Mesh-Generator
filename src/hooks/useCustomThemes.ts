import { useState } from 'react';
import type { CustomTheme, ThemeSettings } from '../types';

const STORAGE_KEY = 'aethermesh_custom_themes_v1';

function loadFromStorage(): CustomTheme[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CustomTheme[]) : [];
  } catch {
    return [];
  }
}

function persist(themes: CustomTheme[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(themes));
  } catch {
    console.warn('localStorage quota exceeded — custom themes not saved.');
  }
}

export function useCustomThemes() {
  const [customThemes, setCustomThemes] = useState<CustomTheme[]>(loadFromStorage);

  function saveTheme(name: string, settings: ThemeSettings): CustomTheme {
    const theme: CustomTheme = {
      id: `custom_${Date.now()}`,
      name: name.trim() || 'Untitled Theme',
      category: 'Custom',
      settings,
      savedAt: new Date().toISOString(),
      tags: ['custom'],
    };
    const updated = [theme, ...customThemes];
    setCustomThemes(updated);
    persist(updated);
    return theme;
  }

  function deleteTheme(id: string) {
    const updated = customThemes.filter((t) => t.id !== id);
    setCustomThemes(updated);
    persist(updated);
  }

  function exportThemes() {
    if (customThemes.length === 0) return;
    const json = JSON.stringify(customThemes, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aethermesh_custom_themes_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importThemes(file: File) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const imported = JSON.parse(e.target?.result as string) as CustomTheme[];
        if (!Array.isArray(imported)) throw new Error('Invalid format');
        const existingIds = new Set(customThemes.map((t) => t.id));
        const fresh = imported
          .filter((t) => t.id && t.name && t.settings)
          .map((t) => ({
            ...t,
            // Avoid ID collisions on import
            id: existingIds.has(t.id) ? `custom_${Date.now()}_${Math.random()}` : t.id,
            category: 'Custom' as const,
          }));
        const updated = [...fresh, ...customThemes];
        setCustomThemes(updated);
        persist(updated);
      } catch {
        alert('Could not import: invalid or corrupted theme file.');
      }
    };
    reader.readAsText(file);
  }

  return { customThemes, saveTheme, deleteTheme, exportThemes, importThemes };
}
