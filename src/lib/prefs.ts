export interface KriptonikPrefs {
  /** Sistem / Aydınlık / Karanlık / OLED siyah */
  theme: 'system' | 'light' | 'dark' | 'oled';
  /** Vurgu rengi */
  accent: 'blue' | 'teal' | 'purple' | 'orange';
  /** Yükseliş/düşüş renk şeması */
  palette: 'default' | 'colorblind' | 'inverted';
  /** Taban yazı boyutu */
  fontSize: 'sm' | 'md' | 'lg';
  /** Flash/pulse animasyonlarını azalt */
  reduceMotion: boolean;
  /** Cam efekti (backdrop-blur) azalt */
  reduceBlur: boolean;
  /** Tarayıcı sistem bildirimleri */
  notificationsEnabled: boolean;
  /** $1M üzeri büyük tasfiye uyarıları */
  liquidationAlerts: boolean;
  /** Büyük balina transfer uyarıları (≥50 BTC / $5M) */
  whaleAlerts: boolean;
}

export const DEFAULT_PREFS: KriptonikPrefs = {
  theme: 'system',
  accent: 'blue',
  palette: 'default',
  fontSize: 'md',
  reduceMotion: false,
  reduceBlur: false,
  notificationsEnabled: false,
  liquidationAlerts: false,
  whaleAlerts: false,
};

const STORAGE_KEY = 'kriptonik-prefs';
const LEGACY_THEME_KEY = 'kriptonik-theme';

export function loadPrefs(): KriptonikPrefs {
  if (typeof window === 'undefined') return { ...DEFAULT_PREFS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        theme: ['system','light','dark','oled'].includes(parsed?.theme) ? parsed.theme : DEFAULT_PREFS.theme,
        accent: ['blue','teal','purple','orange'].includes(parsed?.accent) ? parsed.accent : DEFAULT_PREFS.accent,
        palette: ['default','colorblind','inverted'].includes(parsed?.palette) ? parsed.palette : DEFAULT_PREFS.palette,
        fontSize: ['sm','md','lg'].includes(parsed?.fontSize) ? parsed.fontSize : DEFAULT_PREFS.fontSize,
        reduceMotion: parsed?.reduceMotion === true,
        reduceBlur: parsed?.reduceBlur === true,
        notificationsEnabled: parsed?.notificationsEnabled === true,
        liquidationAlerts: parsed?.liquidationAlerts === true,
        whaleAlerts: parsed?.whaleAlerts === true,
      };
    }
    // Eski tek-anahtar temasını migrasyonla devral
    const legacy = window.localStorage.getItem(LEGACY_THEME_KEY);
    if (legacy === 'light' || legacy === 'dark') {
      return { ...DEFAULT_PREFS, theme: legacy };
    }
  } catch {
    // bozuk JSON — varsayılana dön
  }
  return { ...DEFAULT_PREFS };
}

export function savePrefs(prefs: KriptonikPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    window.localStorage.removeItem(LEGACY_THEME_KEY);
    window.dispatchEvent(new Event('kriptonik:prefs'));
  } catch {
    // localStorage dolu/kapalı olabilir — sessizce geç
  }
}

export function effectiveTheme(prefs: KriptonikPrefs): 'light' | 'dark' {
  if (prefs.theme === 'light') return 'light';
  if (prefs.theme === 'dark' || prefs.theme === 'oled') return 'dark';
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: light)').matches) {
    return 'light';
  }
  return 'dark';
}

/** Tüm tercihlere göre <html> üzerine sınıf/data öznitelikleri uygular. */
export function applyPrefsToRoot(prefs: KriptonikPrefs): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const eff = effectiveTheme(prefs);

  root.classList.remove('dark', 'light');
  root.classList.add(eff);

  if (prefs.theme === 'oled') root.setAttribute('data-oled', 'true');
  else root.removeAttribute('data-oled');

  root.setAttribute('data-accent', prefs.accent);
  root.setAttribute('data-palette', prefs.palette);
  root.setAttribute('data-fontsize', prefs.fontSize);
  root.setAttribute('data-motion', prefs.reduceMotion ? 'reduced' : 'full');
  root.setAttribute('data-blur', prefs.reduceBlur ? 'reduced' : 'full');
}