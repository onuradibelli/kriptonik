import fs from 'node:fs';
import path from 'node:path';

/**
 * Admin paneli (/admin) ile yönetilen site içerik ayarları.
 * Tüm loader'lar build anında (server) çalışır; client tarafına yalnızca
 * gerekli değerler prop olarak geçirilir.
 */

function readJson<T>(rel: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), rel), 'utf-8')) as T;
  } catch {
    return fallback;
  }
}

export interface SiteSettings {
  contactEmail: string;
  responseNote: string;
  twitterUrl: string;
  telegramUrl: string;
  xUrl: string;
}

export function getSiteSettings(): SiteSettings {
  return readJson<SiteSettings>('content/site-settings.json', {
    contactEmail: 'destek@kriptonik.com',
    responseNote: '',
    twitterUrl: '',
    telegramUrl: '',
    xUrl: '',
  });
}

export interface AnnouncementItem {
  id: number;
  tag: string;
  title: string;
  highlight?: string;
  date: string;
  link: string;
}

export function getAnnouncements(): AnnouncementItem[] {
  return readJson<{ items: AnnouncementItem[] }>('content/announcements.json', { items: [] }).items;
}

export interface FooterLink {
  label: string;
  href: string;
  highlight?: string;
}

export function getFooterLinks(): FooterLink[] {
  return readJson<{ signalLinks: FooterLink[] }>('content/footer-links.json', { signalLinks: [] }).signalLinks;
}

export interface AdsConfig {
  client: string;
  slots: Record<string, string>;
}

export function getAdsConfig(): AdsConfig {
  return readJson<AdsConfig>('content/ads.json', { client: '', slots: {} });
}
