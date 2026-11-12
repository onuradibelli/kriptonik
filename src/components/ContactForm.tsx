'use client';

import { useEffect, useRef, useState } from 'react';
import { Send, Loader2, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';

/**
 * P3-11: İletişim formu — Cloudflare Turnstile korumalı.
 * Akış: widget token → POST /api/contact → Worker'da siteverify → D1.
 * Site key public değerdir; secret yalnızca Worker'da (TURNSTILE_SECRET_KEY secret'ı) kullanılır.
 */

// Public Turnstile site key (Cloudflare → Turnstile widget: kriptonik.com)
const TURNSTILE_SITE_KEY = '0x4AAAAAAF8ZntKvYKM3-uzZ';
const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
      remove: (id?: string) => void;
    };
    onTurnstileLoad?: () => void;
  }
}

type FormState = 'idle' | 'submitting' | 'success' | 'error';

export default function ContactForm() {
  const [formState, setFormState] = useState<FormState>('idle');
  const [feedback, setFeedback] = useState<string>('');
  const succeeded=formState==='success';
  const [scriptReady, setScriptReady] = useState(false);
  const [token, setToken] = useState<string>('');
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Turnstile script yükle (tek sefer)
  useEffect(() => {
    if (document.querySelector(`script[src="${TURNSTILE_SCRIPT}"]`)) {
      if (window.turnstile) setScriptReady(true);
      const existing = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SCRIPT}"]`)!;
      const ready = () => setScriptReady(true);
      existing.addEventListener('load', ready);
      return () => existing.removeEventListener('load', ready);
    }
    window.onTurnstileLoad = () => setScriptReady(true);
    const s = document.createElement('script');
    s.src = TURNSTILE_SCRIPT;
    s.async = true;
    s.defer = true;
    s.onload = () => setScriptReady(true);
    s.onerror = () => setFeedback('Doğrulama servisi yüklenemedi. Lütfen e-posta ile yazın.');
    document.head.appendChild(s);
    return () => {
      s.onload = null;
      delete window.onTurnstileLoad;
    };
  }, []);

  // Widget'ı render et
  useEffect(() => {
    if (succeeded || !scriptReady || !widgetRef.current || widgetIdRef.current) return;
    try {
      widgetIdRef.current = window.turnstile?.render(widgetRef.current, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: 'auto',
        language: 'tr',
        callback: (t: string) => setToken(t),
        'expired-callback': () => setToken(''),
        'error-callback': () => setToken(''),
      }) ?? null;
    } catch {
      /* widget render hatası — e-posta yolu açık */
    }
    return () => {
      if (widgetIdRef.current && window.turnstile) {
        try { window.turnstile.remove(widgetIdRef.current); } catch { /* sessiz */ }
        widgetIdRef.current = null;
      }
    };
  }, [scriptReady,succeeded]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formState === 'submitting') return;

    const fd = new FormData(formRef.current!);
    const payload = {
      name: String(fd.get('name') || ''),
      email: String(fd.get('email') || ''),
      subject: String(fd.get('subject') || ''),
      message: String(fd.get('message') || ''),
      turnstileToken: token,
    };

    setFormState('submitting');
    setFeedback('');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const j = await res.json().catch(() => ({ error: 'Beklenmeyen yanıt' }));
      if (res.ok && j.ok) {
        setFormState('success');
        setFeedback(j.message || 'Mesajınız alındı.');
        formRef.current?.reset();
        setToken('');
        window.turnstile?.reset(widgetIdRef.current ?? undefined);
      } else {
        setFormState('error');
        setFeedback(j.error || 'Gönderilemedi. Lütfen e-posta ile yazın.');
        window.turnstile?.reset(widgetIdRef.current ?? undefined);
        setToken('');
      }
    } catch {
      setFormState('error');
      setFeedback('Ağ hatası. Lütfen tekrar deneyin veya e-posta ile yazın.');
    }
  };

  const inputCls = 'w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs text-[var(--foreground)] focus:outline-none focus:border-[#2962FF] transition-colors';

  if (formState === 'success') {
    return (
      <div className="panel-card p-6 text-center space-y-2">
        <CheckCircle2 className="h-10 w-10 text-[#00C087] mx-auto" />
        <h2 className="text-base font-black text-[var(--foreground)]">Mesajınız iletildi</h2>
        <p className="text-xs text-[var(--card-muted)]">{feedback}</p>
        <button onClick={() => {setFeedback('');setFormState('idle')}} className="text-xs text-[#2962FF] hover:underline font-semibold">
          Yeni mesaj yaz
        </button>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="panel-card p-6 space-y-3">
      <h2 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
        <Send className="h-4 w-4 text-[#2962FF]" /> Form ile Gönder
      </h2>
      <p className="text-[11px] text-[var(--card-muted)]">
        Cloudflare Turnstile ile korunur — bot doğrulaması çerezsizdir. Mesajınız yalnızca talebinize dönüş için saklanır.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block text-[11px] text-[var(--card-muted)]">
          Ad *
          <input name="name" required minLength={2} maxLength={120} className={`mt-1 ${inputCls}`} placeholder="Adınız" />
        </label>
        <label className="block text-[11px] text-[var(--card-muted)]">
          E-posta *
          <input name="email" type="email" required maxLength={200} className={`mt-1 ${inputCls}`} placeholder="ornek@eposta.com" />
        </label>
      </div>
      <label className="block text-[11px] text-[var(--card-muted)]">
        Konu
        <input name="subject" maxLength={160} className={`mt-1 ${inputCls}`} placeholder="Hata bildirimi / veri düzeltme / öneri" />
      </label>
      <label className="block text-[11px] text-[var(--card-muted)]">
        Mesaj *
        <textarea name="message" required minLength={10} maxLength={4000} rows={5} className={`mt-1 ${inputCls}`} placeholder="İlgili sayfa URL’si, metrik, kaynak zamanı ve gözlemlediğiniz farkı yazabilirsiniz…" />
      </label>

      {/* Turnstile widget */}
      <div ref={widgetRef} aria-label="İnsan doğrulaması" />

      {feedback && (
        <p className={`text-xs flex items-start gap-1.5 ${formState === 'error' ? 'text-[#FF3B56]' : 'text-[var(--card-muted)]'}`}>
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          {feedback}
        </p>
      )}

      <button
        type="submit"
        disabled={formState === 'submitting' || !token}
        className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#2962FF] text-white px-4 py-2.5 text-xs font-bold hover:bg-[#1e4fd6] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {formState === 'submitting' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {formState === 'submitting' ? 'Gönderiliyor…' : !token ? 'Doğrulamayı tamamlayın' : 'Mesajı Gönder'}
      </button>
      <p className="text-[10px] text-[var(--card-muted)] flex items-center gap-1">
        <ShieldCheck className="h-3 w-3" />
        Cloudflare Turnstile · gizlilik: https://www.cloudflare.com/privacypolicy/
      </p>
    </form>
  );
}
