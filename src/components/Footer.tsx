import CookiePreferences from './CookiePreferences';
import React from 'react';
import Link from 'next/link';
import { COINS_CLIENT_DATA as COINS_DATA } from '../lib/coins-client';
import { getFooterLinks, getSiteSettings } from '../lib/site-content';
import { Cpu, ShieldCheck } from 'lucide-react';

export default function Footer() {
  const footerLinks = getFooterLinks();
  const settings = getSiteSettings();
  return (
    <footer className="mt-20 border-t border-[var(--border)] bg-[var(--card)] text-[var(--card-muted)] transition-colors">
      {/* Upper Data Integrity & Transparency Banner */}
      <div className="border-b border-[var(--border)] py-6 px-4 bg-[var(--subtle)]">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2962FF]/10 text-[#2962FF] border border-[#2962FF]/20">
              <Cpu className="h-4 w-4" />
            </div>
            <div>
              <div className="font-semibold text-[var(--foreground)]">Sıfır Gürültü, Maksimum Sinyal</div>
              <div className="text-[12px] text-[var(--card-muted)]">Canlı Piyasa Verisi · Şeffaf Veri Etiketleri · Türkçe Arayüz</div>
            </div>
          </div>

          <div className="flex items-center gap-4 text-[12px]">
            <span className="flex items-center gap-1.5 text-[#00C087]">
              <span className="h-2 w-2 rounded-full bg-[#00C087]" />
              Cloudflare Edge Dağıtımı
            </span>
            <span>•</span>
            <span className="text-[var(--card-muted)]">SSL Şifreli Bağlantı</span>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <img
                src="/logo-header-koyu.svg"
                alt="Kriptonik"
                className="hidden dark:block h-8 w-auto"
              />
              <img
                src="/logo-header-acik.svg"
                alt="Kriptonik"
                className="block dark:hidden h-8 w-auto"
              />
            </div>
            <p className="text-xs leading-relaxed max-w-sm text-[var(--card-muted)]">
              Türev ve on-chain dünyasının sinyallerini (Likidasyon Isı Haritası, Fonlama Oranları, Spot ETF Akışları, Balina Hareketleri, Token Kilit Açılımları) sadeleştirilmiş, kaynak ve güncelleme aralığı belirtilen bileşenlerle sunan bağımsız veri terminali.
            </p>
            <div className="text-[12px] font-mono text-[var(--foreground)] bg-[var(--background)] border border-[var(--border)] rounded-md p-2.5 max-w-sm">
              💡 <strong>Sıfır Gürültü Prensibi:</strong> Kriptonik seed phrase veya cüzdan özel anahtarı (private key) ASLA talep etmez.
            </div>
          </div>

          {/* Sinyal Merkezleri — gruplandırılmış (P2-7) */}
          <div className="space-y-3">
            {['Türev & Likidasyon', 'Kurumsal & On-Chain', 'Araçlar & Kaynaklar'].map((group) => {
              const items = footerLinks.filter((l) => (l.group || 'Araçlar & Kaynaklar') === group);
              if (items.length === 0) return null;
              return (
                <div key={group}>
                  <h4 className="text-[11px] font-semibold text-[var(--card-muted)] uppercase tracking-wider font-mono mb-1.5">{group}</h4>
                  <ul className="space-y-2 text-xs">
                    {items.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          className={
                            link.highlight === 'green'
                              ? 'text-[#00A86B] dark:text-[#00E699] font-semibold hover:underline'
                              : 'hover:text-[#2962FF] transition-colors'
                          }
                        >
                          {link.label}
                          {link.highlight === 'hesapla' && (
                            <span className="ml-1.5 rounded bg-[#2962FF]/15 text-[#00A86B] dark:text-[#00E699] px-1 py-0.5 text-[11px] font-mono">HESAPLA</span>
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          {/* Programmatic Top Coins (SEO Directory) */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-[var(--foreground)] uppercase tracking-wider font-mono">Coin Terminali</h4>
            <ul className="space-y-2 text-xs">
              {COINS_DATA.filter((c) => ['bitcoin', 'ethereum', 'solana', 'ripple', 'binancecoin', 'dogecoin', 'avalanche-2', 'cardano'].includes(c.slug)).map((coin) => (
                <li key={coin.id}>
                  <Link href={`/kripto/${coin.slug}/`} className="hover:text-[#2962FF] transition-colors flex items-center justify-between">
                    <span>{coin.name} ({coin.symbol})</span>
                    
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Kurumsal & Yasal Bağlantılar */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-[var(--foreground)] uppercase tracking-wider font-mono">Kurumsal & Yasal</h4>
            <ul className="space-y-2 text-xs">
              <li><Link href="/hakkimizda/" className="hover:text-[#2962FF] transition-colors">Hakkımızda</Link></li>
              <li><Link href="/metodoloji/" className="hover:text-[#2962FF] transition-colors">Veri ve Metodoloji</Link></li>
              <li><Link href="/iletisim/" className="hover:text-[#2962FF] transition-colors">İletişim & Geri Bildirim</Link></li>
              <li><Link href="/kullanim-kosullari/" className="hover:text-[#2962FF] transition-colors">Kullanım Koşulları</Link></li>
              <li><Link href="/gizlilik/" className="hover:text-[#2962FF] transition-colors">Gizlilik & KVKK</Link></li>
              <li><Link href="/risk-bildirimi/" className="hover:text-[#2962FF] transition-colors">Risk Bildirimi & Yasal Uyarı</Link></li>
              <li><Link href="/cerez-politikasi/" className="hover:text-[#2962FF] transition-colors">Çerez Politikası</Link></li>
              <li><a href="/sitemap.xml" className="text-[var(--card-muted)] hover:text-[#2962FF] font-mono text-[12px]">→ Site Haritası (Sitemap)</a></li>
            </ul>
          </div>
        </div>

        {/* Bottom Disclaimer & Legal */}
        <div className="mt-12 border-t border-[var(--border)] pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-[12px]">
          <p>
            © 2026 Kriptonik.com. Tüm hakları saklıdır. Sunulan veriler ve göstergeler yatırım tavsiyesi niteliğinde olmayıp eğitim ve bilgilendirme amaçlıdır.
          </p>
          <div className="flex flex-wrap items-center gap-3 text-[var(--card-muted)]">
            <Link href="/kullanim-kosullari/" className="hover:text-[var(--foreground)] transition-colors">Kullanım Koşulları</Link>
            <span>•</span>
            <Link href="/gizlilik/" className="hover:text-[var(--foreground)] transition-colors">Gizlilik Taahhüdü</Link>
            <span>•</span>
            <Link href="/risk-bildirimi/" className="hover:text-[var(--foreground)] transition-colors">Risk Bildirimi</Link>
            <span>•</span>
            <Link href="/cerez-politikasi/" className="hover:text-[var(--foreground)] transition-colors">Çerezler</Link>
          </div>
        </div>
      </div>
    <div className="flex justify-center gap-4 py-4"><CookiePreferences/><Link href="/durum/" className="underline text-sm py-2">Veri durumu</Link><Link href="/gecmis/" className="underline text-sm py-2">Veri geçmişi</Link></div></footer>
  );
}
