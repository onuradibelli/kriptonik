'use client';

import React, { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import { KriptonikPrefs, loadPrefs, savePrefs, applyPrefsToRoot, effectiveTheme } from '../lib/prefs';

/**
 * Hızlı tema düğmesi: etkin temanın tersine geçer (system/oled dahil).
 * Tam kontrol (Sistem/OLED/vurgu/palet) için PreferencesPanel'i kullanın.
 */
export default function ThemeToggle() {
  const [effTheme, setEffTheme] = useState<'dark' | 'light'>('dark');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setEffTheme(effectiveTheme(loadPrefs()));

    // theme=system iken OS değişimini takip et
    const media = window.matchMedia('(prefers-color-scheme: light)');
    const onSystemChange = () => {
      const prefs = loadPrefs();
      if (prefs.theme === 'system') setEffTheme(effectiveTheme(prefs));
    };
    const sync=()=>setEffTheme(effectiveTheme(loadPrefs()));
    window.addEventListener('kriptonik:prefs',sync);
    media.addEventListener('change',onSystemChange);
    return()=>{media.removeEventListener('change',onSystemChange);window.removeEventListener('kriptonik:prefs',sync)};
  }, []);

  const toggleTheme = () => {
    const next: 'light' | 'dark' = effTheme === 'dark' ? 'light' : 'dark';
    const prefs = loadPrefs();
    const updated: KriptonikPrefs = { ...prefs, theme: next };
    savePrefs(updated);
    applyPrefsToRoot(updated);
    setEffTheme(next);
  };

  if (!mounted) {
    return (
      <div className="h-9 w-9 rounded-xl border border-[var(--border)] bg-[var(--card)] opacity-50" />
    );
  }

  return (
    <button
      onClick={toggleTheme}
      aria-label="Temayı Değiştir (Aydınlık / Karanlık Mod)"
      title={effTheme === 'dark' ? 'Aydınlık Moda Geç' : 'Karanlık Moda Geç'}
      className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--card-muted)] hover:text-[var(--foreground)] hover:border-[#2962FF] transition-all cursor-pointer shadow-xs"
    >
      {effTheme === 'dark' ? (
        <Sun className="h-4 w-4 text-[#F2C14E] transition-transform hover:rotate-45" />
      ) : (
        <Moon className="h-4 w-4 text-[#2563EB] transition-transform hover:-rotate-12" />
      )}
    </button>
  );
}