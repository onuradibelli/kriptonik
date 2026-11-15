'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Settings, Monitor, Sun, Moon, BatteryFull, Check, Bell } from 'lucide-react';
import { KriptonikPrefs, DEFAULT_PREFS, loadPrefs, savePrefs, applyPrefsToRoot, effectiveTheme } from '../lib/prefs';

const THEME_OPTIONS: { value: KriptonikPrefs['theme']; label: string; icon: React.ReactNode }[] = [
  { value: 'system', label: 'Sistem', icon: <Monitor className="h-3.5 w-3.5" /> },
  { value: 'light', label: 'Aydınlık', icon: <Sun className="h-3.5 w-3.5" /> },
  { value: 'dark', label: 'Koyu', icon: <Moon className="h-3.5 w-3.5" /> },
  { value: 'oled', label: 'OLED', icon: <BatteryFull className="h-3.5 w-3.5" /> },
];

const ACCENT_OPTIONS: { value: KriptonikPrefs['accent']; label: string; color: string }[] = [
  { value: 'blue', label: 'Mavi', color: '#2962FF' },
  { value: 'teal', label: 'Turkuaz', color: '#00B8A9' },
  { value: 'purple', label: 'Mor', color: '#8B5CF6' },
  { value: 'orange', label: 'Turuncu', color: '#F97316' },
];

const PALETTE_OPTIONS: { value: KriptonikPrefs['palette']; label: string; hint: string }[] = [
  { value: 'default', label: 'Yeşil ↑ / Kırmızı ↓', hint: 'Klasik Batı şeması' },
  { value: 'colorblind', label: 'Mavi ↑ / Turuncu ↓', hint: 'Renk körü dostu' },
  { value: 'inverted', label: 'Kırmızı ↑ / Yeşil ↓', hint: 'Asya konvansiyonu' },
];

const FONT_OPTIONS: { value: KriptonikPrefs['fontSize']; label: string }[] = [
  { value: 'sm', label: 'Küçük' },
  { value: 'md', label: 'Orta' },
  { value: 'lg', label: 'Büyük' },
];

export default function PreferencesPanel() {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<KriptonikPrefs>(DEFAULT_PREFS);
  const [mounted, setMounted] = useState(false);
  const [notifPermission, setNotifPermission] = useState<string>('default');
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    const loaded = loadPrefs();
    setPrefs(loaded);
    applyPrefsToRoot(loaded);
    if (typeof Notification !== 'undefined') {
      setNotifPermission(Notification.permission);
    }

    // Sistem teması değişince (theme=system iken) takip et
    const media = window.matchMedia('(prefers-color-scheme: light)');
    const onSystemChange = () => {
      const current = loadPrefs();
      if (current.theme === 'system') applyPrefsToRoot(current);
    };
    const sync=()=>{const p=loadPrefs();setPrefs(p);applyPrefsToRoot(p)};
    window.addEventListener('kriptonik:prefs',sync);
    media.addEventListener('change', onSystemChange);
    return () => {media.removeEventListener('change',onSystemChange);window.removeEventListener('kriptonik:prefs',sync)};
  }, []);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const update = (patch: Partial<KriptonikPrefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    savePrefs(next);
    applyPrefsToRoot(next);
  };

  const handleRequestNotification = async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const res = await Notification.requestPermission();
      setNotifPermission(res);
      if (res === 'granted') {
        update({ notificationsEnabled: true });
      }
    } catch {
      // sessizce geç
    }
  };

  if (!mounted) {
    return <div className="h-9 w-9 rounded-xl border border-[var(--border)] bg-[var(--card)] opacity-50" />;
  }

  const effTheme = effectiveTheme(prefs);

  return (
    <div className="relative" ref={panelRef}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Görünüm ve Tercihler"
        aria-expanded={open}
        title="Görünüm ve Tercihler"
        className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all cursor-pointer shadow-xs ${
          open
            ? 'border-[#2962FF] text-[#2962FF] bg-[#2962FF]/10'
            : 'border-[var(--border)] bg-[var(--card)] text-[var(--card-muted)] hover:text-[var(--foreground)] hover:border-[#2962FF]'
        }`}
      >
        <Settings className={`h-4 w-4 ${open ? 'rotate-90' : ''} transition-transform duration-200`} />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Görünüm ve Tercihler Paneli"
          className="absolute right-0 top-11 z-[70] w-72 rounded-2xl border border-[var(--border)] bg-[var(--card)] backdrop-blur-xl shadow-2xl p-4 space-y-4 text-sm"
        >
          {/* Tema */}
          <div>
            <div className="text-[12px] font-bold text-[var(--card-muted)] uppercase tracking-wider mb-1.5">Tema</div>
            <div className="grid grid-cols-4 gap-1 rounded-xl border border-[var(--border)] bg-[var(--background)] p-1">
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => update({ theme: opt.value })}
                  aria-pressed={prefs.theme === opt.value}
                  className={`flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                    prefs.theme === opt.value
                      ? 'bg-[var(--tab-active-bg)] text-white shadow-xs'
                      : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
                  }`}
                >
                  {opt.icon}
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Vurgu rengi */}
          <div>
            <div className="text-[12px] font-bold text-[var(--card-muted)] uppercase tracking-wider mb-1.5">Vurgu Rengi</div>
            <div className="flex items-center gap-2">
              {ACCENT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => update({ accent: opt.value })}
                  aria-label={`Vurgu rengi: ${opt.label}`}
                  aria-pressed={prefs.accent === opt.value}
                  title={opt.label}
                  className="relative h-8 w-8 rounded-full border-2 transition-all cursor-pointer hover:scale-110"
                  style={{
                    backgroundColor: opt.color,
                    borderColor: prefs.accent === opt.value ? 'var(--foreground)' : 'transparent',
                  }}
                >
                  {prefs.accent === opt.value && (
                    <Check className="absolute inset-0 m-auto h-4 w-4 text-white" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Yükseliş/düşüş paleti */}
          <div>
            <div className="text-[12px] font-bold text-[var(--card-muted)] uppercase tracking-wider mb-1.5">Yükseliş / Düşüş Renkleri</div>
            <div className="space-y-1">
              {PALETTE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => update({ palette: opt.value })}
                  aria-pressed={prefs.palette === opt.value}
                  className={`w-full flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    prefs.palette === opt.value
                      ? 'border-[var(--tab-active-bg)] text-[var(--foreground)] bg-[var(--tab-active-bg)]/10'
                      : 'border-[var(--border)] text-[var(--card-muted)] hover:text-[var(--foreground)]'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className="text-[11px] font-normal opacity-70">{opt.hint}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Yazı boyutu */}
          <div>
            <div className="text-[12px] font-bold text-[var(--card-muted)] uppercase tracking-wider mb-1.5">Yazı Boyutu</div>
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--border)] bg-[var(--background)] p-1">
              {FONT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => update({ fontSize: opt.value })}
                  aria-pressed={prefs.fontSize === opt.value}
                  className={`rounded-lg py-1 text-xs font-bold transition-all cursor-pointer ${
                    prefs.fontSize === opt.value
                      ? 'bg-[var(--tab-active-bg)] text-white shadow-xs'
                      : 'text-[var(--card-muted)] hover:text-[var(--foreground)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Anahtarlar */}
          <div className="space-y-2 border-t border-[var(--border)] pt-3">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs font-semibold text-[var(--foreground)]">Hareketi Azalt</span>
              <input
                type="checkbox"
                checked={prefs.reduceMotion}
                onChange={(e) => update({ reduceMotion: e.target.checked })}
                className="h-4 w-4 accent-[var(--primary)] cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs font-semibold text-[var(--foreground)]">Cam Efektini Azalt</span>
              <input
                type="checkbox"
                checked={prefs.reduceBlur}
                onChange={(e) => update({ reduceBlur: e.target.checked })}
                className="h-4 w-4 accent-[var(--primary)] cursor-pointer"
              />
            </label>
          </div>

          {/* Bildirimler ve Alarmlar */}
          <div className="space-y-2 border-t border-[var(--border)] pt-3">
            <div className="text-[12px] font-bold text-[var(--card-muted)] uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <Bell className="h-3.5 w-3.5 text-[#2962FF]" />
              <span>Bildirimler ve Alarmlar</span>
            </div>

            <div className="flex items-center justify-between text-xs py-0.5">
              <span className="font-semibold text-[var(--foreground)]">Tarayıcı Bildirimleri</span>
              {notifPermission === 'granted' ? (
                <span className="text-[11px] font-bold text-[#00E699] flex items-center gap-1">
                  <Check className="h-3 w-3" /> Açık
                </span>
              ) : notifPermission === 'denied' ? (
                <span className="text-[11px] text-[#FF3B56]">Engellendi</span>
              ) : (
                <button
                  type="button"
                  onClick={handleRequestNotification}
                  className="rounded-md bg-[#2962FF]/15 px-2 py-0.5 text-[11px] font-bold text-[#2962FF] hover:bg-[#2962FF]/25 cursor-pointer"
                >
                  İzin Ver
                </button>
              )}
            </div>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs font-semibold text-[var(--foreground)]">Büyük Tasfiye Uyarıları (&gt;$1M)</span>
              <input
                type="checkbox"
                checked={prefs.liquidationAlerts}
                onChange={(e) => {
                  update({ liquidationAlerts: e.target.checked });
                  if (e.target.checked && notifPermission === 'default') {
                    void handleRequestNotification();
                  }
                }}
                className="h-4 w-4 accent-[var(--primary)] cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs font-semibold text-[var(--foreground)]">Balina Transfer Uyarıları (&ge;50 BTC)</span>
              <input
                type="checkbox"
                checked={prefs.whaleAlerts}
                onChange={(e) => {
                  update({ whaleAlerts: e.target.checked });
                  if (e.target.checked && notifPermission === 'default') {
                    void handleRequestNotification();
                  }
                }}
                className="h-4 w-4 accent-[var(--primary)] cursor-pointer"
              />
            </label>
          </div>

          <div className="text-[11px] text-[var(--card-muted)] border-t border-[var(--border)] pt-2">
            Tercihler bu cihazda saklanır. Etkin tema: {effTheme === 'dark' ? 'Koyu' : 'Aydınlık'}
          </div>
        </div>
      )}
    </div>
  );
}