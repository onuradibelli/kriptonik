import {
  dispatchScheduledBroadcast,
  getBroadcastPayload,
  sendTelegramMessage,
  sendTelegramPhoto,
  sendBufferPost,
  sendTweet,
  type BroadcastJobKey,
} from './broadcast.ts';

export interface TelegramAdminEnv {
  LIQ_DB: any;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
  ADMIN_TELEGRAM_CHAT_ID?: string;
  BROADCAST_SECRET?: string;
  BUFFER_API_TOKEN?: string;
  BUFFER_CHANNEL_ID?: string;
  CF_API_TOKEN?: string;
  CF_ZONE_ID?: string;
  AI?: any;
  GEMINI_API_KEY?: string;
  TWITTER_API_KEY?: string;
  TWITTER_API_SECRET?: string;
  TWITTER_ACCESS_TOKEN?: string;
  TWITTER_ACCESS_SECRET?: string;
}

const DEFAULT_ADMIN_ID = '815835342';

const JOB_LABELS: Record<BroadcastJobKey, string> = {
  morning_cockpit: '☀️ Sabah Kokpiti',
  etf_flow: '🏦 ETF Akışı',
  funding_radar: '⚡ Fonlama Radarı',
  liquidation_pulse: '💥 Likidasyon Raporu',
  top_movers: '🔥 Piyasa Isı Haritası',
  whale_roundup: '🐋 Balina Özeti',
  edu_spotlight: '📚 Rehber / Sözlük Spotu',
  daily_tip: "💡 Kriptonik'ten Bir Bilgi",
};

const FIXED_SCHEDULES: Array<{ key: BroadcastJobKey; tsiHour: number; tsiMin: number }> = [
  { key: 'morning_cockpit', tsiHour: 9, tsiMin: 0 },
  { key: 'etf_flow', tsiHour: 11, tsiMin: 0 },
  { key: 'funding_radar', tsiHour: 14, tsiMin: 0 },
  { key: 'liquidation_pulse', tsiHour: 17, tsiMin: 0 },
  { key: 'top_movers', tsiHour: 20, tsiMin: 0 },
  { key: 'whale_roundup', tsiHour: 22, tsiMin: 0 },
];

export function hashStringDeterministic(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function getTodayEduSchedule(todayUtc: string): { active: boolean; utcHour: number; utcMin: number; tsiTime: string } {
  const daySeed = hashStringDeterministic(`${todayUtc}:kriptonik_edu`);
  const active = daySeed % 7 !== 0;
  const availableHoursUtc = [9, 10, 12, 13, 15, 16];
  const utcHour = availableHoursUtc[daySeed % availableHoursUtc.length];
  const utcMin = (Math.abs(daySeed >> 3) % 45) + 5;
  const tsiHour = (utcHour + 3) % 24;
  const tsiTime = `${String(tsiHour).padStart(2, '0')}:${String(utcMin).padStart(2, '0')}`;
  return { active, utcHour, utcMin, tsiTime };
}

export function getTodayTipSchedule(todayUtc: string): { utcHour: number; utcMin: number; tsiTime: string } {
  const daySeed = hashStringDeterministic(`${todayUtc}:kriptonik_daily_tip`);
  const edu = getTodayEduSchedule(todayUtc);
  const availableHoursUtc = [7, 9, 10, 12, 13, 15, 16, 18];
  let utcHour = availableHoursUtc[daySeed % availableHoursUtc.length];
  if (edu.active && utcHour === edu.utcHour) {
    utcHour = availableHoursUtc[(daySeed + 1) % availableHoursUtc.length];
  }
  const utcMin = (Math.abs(daySeed >> 4) % 45) + 7;
  const tsiHour = (utcHour + 3) % 24;
  const tsiTime = `${String(tsiHour).padStart(2, '0')}:${String(utcMin).padStart(2, '0')}`;
  return { utcHour, utcMin, tsiTime };
}

function escapeHtml(s: string): string {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function slugifyTr(text: string): string {
  const map: Record<string, string> = {
    ç: 'c', ğ: 'g', ı: 'i', İ: 'i', ö: 'o', ş: 's', ü: 'u',
    Ç: 'c', Ğ: 'g', I: 'i', Ö: 'o', Ş: 's', Ü: 'u',
  };
  const base = text
    .split('')
    .map((c) => map[c] || c)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const suffix = Date.now().toString(36).slice(-4);
  return `${base || 'haber'}-${suffix}`;
}

async function tgCall(token: string, method: string, body: Record<string, unknown>) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json().catch(() => null);
}

async function sendOrEdit(
  token: string,
  chatId: string,
  messageId: number | undefined,
  text: string,
  replyMarkup?: Record<string, unknown>
) {
  const payload: Record<string, unknown> = {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  };
  if (messageId) {
    const res = await tgCall(token, 'editMessageText', { ...payload, message_id: messageId });
    if (res?.ok) return res;
  }
  return tgCall(token, 'sendMessage', payload);
}

// ---------- D1 Tables & KV Helpers ----------

export async function ensureBroadcastSettingsTable(db: any) {
  await db
    .prepare('CREATE TABLE IF NOT EXISTS broadcast_settings (job_key TEXT PRIMARY KEY, enabled INTEGER DEFAULT 1, updated_at INTEGER)')
    .run();
}

export async function ensureBotKvTable(db: any) {
  await db
    .prepare('CREATE TABLE IF NOT EXISTS bot_kv (key TEXT PRIMARY KEY, value TEXT, updated_at INTEGER)')
    .run();
}

async function kvGet(db: any, key: string): Promise<string | null> {
  try {
    await ensureBotKvTable(db);
    const row = await db.prepare('SELECT value FROM bot_kv WHERE key = ?').bind(key).first();
    return row ? String(row.value) : null;
  } catch {
    return null;
  }
}

async function kvSet(db: any, key: string, value: string) {
  await ensureBotKvTable(db);
  await db
    .prepare('INSERT OR REPLACE INTO bot_kv (key, value, updated_at) VALUES (?, ?, ?)')
    .bind(key, value, Date.now())
    .run();
}

export async function ensureNewsTables(db: any) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS news_articles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        summary TEXT NOT NULL,
        content TEXT NOT NULL,
        category TEXT NOT NULL,
        image_file_id TEXT,
        image_url TEXT,
        is_breaking INTEGER DEFAULT 1,
        status TEXT DEFAULT 'published',
        scheduled_at INTEGER,
        created_at INTEGER NOT NULL
      )`
    )
    .run();
  // Safe migrations for pre-existing tables
  await db.prepare("ALTER TABLE news_articles ADD COLUMN status TEXT DEFAULT 'published'").run().catch(() => {});
  await db.prepare('ALTER TABLE news_articles ADD COLUMN scheduled_at INTEGER').run().catch(() => {});
  await db.prepare('ALTER TABLE news_articles ADD COLUMN tg_text TEXT').run().catch(() => {});
  await db.prepare('ALTER TABLE news_articles ADD COLUMN x_text TEXT').run().catch(() => {});
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS bot_drafts (
        chat_id TEXT PRIMARY KEY,
        step TEXT NOT NULL,
        title TEXT,
        content TEXT,
        category TEXT,
        image_file_id TEXT,
        is_breaking INTEGER DEFAULT 1,
        tg_text TEXT,
        x_text TEXT,
        raw_source TEXT,
        updated_at INTEGER NOT NULL
      )`
    )
    .run();
  await db.prepare('ALTER TABLE bot_drafts ADD COLUMN tg_text TEXT').run().catch(() => {});
  await db.prepare('ALTER TABLE bot_drafts ADD COLUMN x_text TEXT').run().catch(() => {});
  await db.prepare('ALTER TABLE bot_drafts ADD COLUMN raw_source TEXT').run().catch(() => {});
  await db.prepare('ALTER TABLE bot_drafts ADD COLUMN summary TEXT').run().catch(() => {});
}

function cleanForeignScripts(text: string): string {
  return String(text || '')
    .replace(/[\u4e00-\u9fff\u3400-\u4dbf\u3040-\u30ff\uac00-\ud7af\u0400-\u04ff]+/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function trimAtWordBoundary(text: string, maxLen = 155): string {
  const clean = cleanForeignScripts(text).replace(/\s+/g, ' ');
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen);
  const lastSpace = slice.lastIndexOf(' ');
  return (lastSpace > 40 ? slice.slice(0, lastSpace) : slice).replace(/[.,;:!?-]+$/, '') + '...';
}

function getDefaultHaberCoverPath(category?: string): string {
  const c = String(category || '').toLowerCase();
  if (c.includes('etf') || c.includes('kurumsal')) return '/images/haber/etf-kurumsal.png';
  if (c.includes('düzenleme') || c.includes('regülasyon')) return '/images/haber/duzenleme.png';
  if (c.includes('teknoloji') || c.includes('protokol')) return '/images/haber/teknoloji.png';
  if (c.includes('zincir') || c.includes('on-chain')) return '/images/haber/zincir-ustu.png';
  if (c.includes('piyasa')) return '/images/haber/piyasa.png';
  return '/images/haber/son-dakika.png';
}

function buildSmartXHashtags(title: string, category?: string, content?: string, aiTags?: string[]): string {
  const tags: string[] = [];
  const pushTag = (t: string) => {
    const clean = t.replace(/[^a-zA-Z0-9çğıöşüÇĞİÖŞÜ_]/g, '');
    if (!clean) return;
    const formatted = `#${clean}`;
    if (!tags.some((x) => x.toLowerCase() === formatted.toLowerCase())) {
      tags.push(formatted);
    }
  };

  if (Array.isArray(aiTags)) {
    for (const t of aiTags.slice(0, 3)) pushTag(String(t));
  }

  const hay = `${title} ${category || ''} ${(content || '').slice(0, 800)}`.toLowerCase();
  const rules: Array<[RegExp, string[]]> = [
    [/\b(bitcoin|btc)\b/i, ['Bitcoin', 'BTC']],
    [/\b(ethereum|eth|glamsterdam|hoodi|sepolia|eip-)\b/i, ['Ethereum', 'ETH']],
    [/\b(solana|sol)\b/i, ['Solana', 'SOL']],
    [/\b(ripple|xrp)\b/i, ['XRP']],
    [/\b(etf|blackrock|fidelity|kurumsal)\b/i, ['ETF']],
    [/\b(sec|spk|finma|mica|düzenleme|regülasyon)\b/i, ['Regülasyon']],
    [/\b(defi|staking|l2|katman-2|layer-2|rollup)\b/i, ['DeFi']],
    [/\b(fed|faiz|enflasyon|makro|tcmb)\b/i, ['Makro']],
    [/\b(balina|on-chain|zincir üstü|likidasyon)\b/i, ['OnChain']],
  ];
  for (const [re, matched] of rules) {
    if (re.test(hay)) {
      for (const m of matched) {
        if (tags.length < 3) pushTag(m);
      }
    }
  }
  if (tags.length < 3) pushTag('Kripto');
  return tags.slice(0, 3).join(' ');
}

function formatTelegramArticleBody(title: string, content: string, maxChars = 480): string {
  const lines = String(content || '')
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  const formattedLines: string[] = [];
  let len = 0;
  for (const line of lines) {
    if (len >= maxChars) break;
    let out = '';
    if (/^#{1,3}\s+/.test(line)) {
      out = `<b>${escapeHtml(line.replace(/^#{1,3}\s+/, ''))}</b>`;
    } else if (/^\*\*[^*]+\*\*$/.test(line)) {
      out = `<b>${escapeHtml(line.slice(2, -2))}</b>`;
    } else {
      const cleanLine = line.replace(/\*\*([^*]+)\*\*/g, '$1');
      const isShortHeading = cleanLine.length <= 75 && !/[.,;!]$/.test(cleanLine) && !/^[•\-*]\s+/.test(cleanLine);
      out = isShortHeading ? `<b>${escapeHtml(cleanLine)}</b>` : escapeHtml(cleanLine);
    }
    if (len + out.length > maxChars && formattedLines.length > 0) break;
    formattedLines.push(out);
    len += out.length + 1;
  }
  const bodyText = formattedLines.join('\n\n');
  return `<b>${escapeHtml(title)}</b>\n\n${bodyText}${String(content || '').length > maxChars ? '...' : ''}`;
}

async function publishToTelegramChannel(
  token: string,
  chatId: string,
  params: {
    title: string;
    category: string;
    content: string;
    fullUrl: string;
    tgText?: string | null;
    imageFileId?: string | null;
    imageUrl?: string | null;
  }
): Promise<{ ok: boolean; error?: string; fallbackUsed?: boolean }> {
  const tgBody = params.tgText
    ? String(params.tgText).trim()
    : formatTelegramArticleBody(params.title, params.content, 460);

  const header = `🚨 <b>${escapeHtml(String(params.category || 'SON DAKİKA').toLocaleUpperCase('tr-TR'))} · Kriptonik</b>`;
  const footer = `🔗 Haberin Tamamı: ${params.fullUrl}`;
  const maxBodyLen = Math.max(150, 960 - header.length - footer.length - 6);
  const safeBody = tgBody.length > maxBodyLen ? tgBody.slice(0, maxBodyLen - 3).replace(/<[^>]*$/, '') + '...' : tgBody;
  const caption = `${header}\n\n${safeBody}\n\n${footer}`;

  const photoTarget = params.imageFileId
    ? String(params.imageFileId)
    : params.imageUrl
    ? params.imageUrl.startsWith('http')
      ? params.imageUrl
      : `https://kriptonik.com${params.imageUrl}`
    : `https://kriptonik.com${getDefaultHaberCoverPath(params.category)}`;

  const photoRes = await sendTelegramPhoto(token, chatId, photoTarget, caption, 'HTML');
  if (photoRes.ok) return { ok: true };

  // Fotoğraf başarısız olursa (ör. URL erişim/boyut limiti), metin mesajı olarak düşmeden yayınla
  const msgRes = await sendTelegramMessage(token, chatId, caption, 'HTML');
  if (msgRes.ok) return { ok: true, fallbackUsed: true, error: photoRes.error };
  return { ok: false, error: msgRes.error || photoRes.error || 'Telegram kanal gönderimi başarısız' };
}

interface AiNewsResult {
  title: string;
  category: string;
  summary: string;
  content: string;
  tgText: string;
  xText: string;
  hashtags?: string[];
  provider: string;
}

function parseLenientAiJson(rawJson: string): any {
  const cleaned = rawJson.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  const src = match ? match[0] : cleaned;
  try {
    return JSON.parse(src);
  } catch {
    // LLM'lerin string literal içine koyduğu kaçışsız ham \n, \r, \t karakterlerini temizle
    let out = '';
    let inString = false;
    let escaped = false;
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (escaped) {
        out += ch;
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        out += ch;
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        out += ch;
        continue;
      }
      if (inString) {
        if (ch === '\n') { out += '\\n'; continue; }
        if (ch === '\r') { continue; }
        if (ch === '\t') { out += '\\t'; continue; }
        if (ch.charCodeAt(0) < 0x20) { continue; }
      }
      out += ch;
    }
    return JSON.parse(out);
  }
}

function stripHtmlToReadableText(html: string): { title: string; text: string } {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const metaDescMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);
  const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : '';
  const metaDesc = metaDescMatch ? metaDescMatch[1].replace(/\s+/g, ' ').trim() : '';

  const articleMatch = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i) || html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  const bodyHtml = articleMatch ? articleMatch[1] : html;

  const cleaned = bodyHtml
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<aside[\s\S]*?<\/aside>/gi, ' ')
    .replace(/<\/(p|div|h1|h2|h3|h4|li|br|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const combined = [title ? `Başlık: ${title}` : '', metaDesc ? `Özet: ${metaDesc}` : '', cleaned].filter(Boolean).join('\n\n');
  return { title, text: combined.slice(0, 12000) };
}

async function fetchSingleUrlContent(rawUrl: string): Promise<string> {
  // 1) Doğrudan HTML çekimi
  try {
    const res = await fetch(rawUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(9000),
    });
    if (res.ok) {
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      const raw = await res.text();
      if (ct.includes('text/plain') || ct.includes('markdown')) {
        if (raw.trim().length > 200) return raw.trim().slice(0, 12000);
      } else {
        const parsed = stripHtmlToReadableText(raw);
        if (parsed.text.length >= 450) return parsed.text;
      }
    }
  } catch {
    // Jina Reader fallback'e geç
  }

  // 2) JS-rendered / Cloudflare korumalı sayfalar için Jina Reader fallback
  try {
    const jinaRes = await fetch(`https://r.jina.ai/${rawUrl}`, {
      headers: { Accept: 'text/plain' },
      signal: AbortSignal.timeout(12000),
    });
    if (jinaRes.ok) {
      const md = (await jinaRes.text()).trim();
      if (md.length >= 200) return md.slice(0, 12000);
    }
  } catch {
    // sessiz geç
  }
  return '';
}

async function enrichSourceFromUrls(rawText: string): Promise<{ text: string; fetchedUrls: number }> {
  const urlMatches = rawText.match(/https?:\/\/[^\s<>"{}|\\^`[\]]+/gi) || [];
  const uniqueUrls = Array.from(new Set(urlMatches)).slice(0, 2);
  if (uniqueUrls.length === 0) return { text: rawText, fetchedUrls: 0 };

  const extractedParts: string[] = [];
  let fetchedUrls = 0;
  for (const u of uniqueUrls) {
    const content = await fetchSingleUrlContent(u);
    if (content) {
      fetchedUrls++;
      extractedParts.push(`--- KAYNAK LİNK İÇERİĞİ (${u}) ---\n${content}`);
    }
  }

  if (extractedParts.length === 0) return { text: rawText, fetchedUrls: 0 };
  return {
    text: `${rawText}\n\n${extractedParts.join('\n\n')}`,
    fetchedUrls,
  };
}

async function extractTextFromTelegramDocument(
  token: string,
  doc: any
): Promise<{ ok: boolean; text?: string; error?: string }> {
  const fileId = String(doc?.file_id || '');
  const fileName = String(doc?.file_name || 'dosya').toLowerCase();
  const mime = String(doc?.mime_type || '').toLowerCase();
  const fileSize = Number(doc?.file_size || 0);

  if (!fileId) return { ok: false, error: 'Dosya kimliği okunamadı.' };
  if (fileSize > 2 * 1024 * 1024) {
    return { ok: false, error: 'Dosya 2 MB sınırını aşıyor. Lütfen metni kopyalayıp yapıştırın veya daha küçük bir dosya gönderin.' };
  }

  const meta = await tgCall(token, 'getFile', { file_id: fileId });
  const filePath = meta?.result?.file_path;
  if (!filePath) return { ok: false, error: 'Telegram dosya yolu alınamadı.' };

  const fileRes = await fetch(`https://api.telegram.org/file/bot${token}/${filePath}`, {
    signal: AbortSignal.timeout(10000),
  });
  if (!fileRes.ok) return { ok: false, error: `Dosya indirilemedi (HTTP ${fileRes.status}).` };

  const isTextLike =
    mime.startsWith('text/') ||
    mime.includes('json') ||
    mime.includes('xml') ||
    /\.(txt|md|markdown|csv|json|html|htm|xml|log|yaml|yml)$/i.test(fileName);

  if (isTextLike) {
    const raw = await fileRes.text();
    const clean = /\.(html|htm)$/i.test(fileName) ? stripHtmlToReadableText(raw).text : raw.trim();
    if (!clean) return { ok: false, error: 'Gönderilen metin dosyası boş görünüyor.' };
    return { ok: true, text: clean.slice(0, 14000) };
  }

  // PDF veya ikili belgeler için okunabilir metin parçalarını çıkarmayı dene
  const buf = await fileRes.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const latin = new TextDecoder('latin1').decode(bytes);
  const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(bytes);

  if (fileName.endsWith('.pdf') || mime === 'application/pdf') {
    const textRuns = (latin.match(/\(([^()\\]{4,200})\)/g) || [])
      .map((s) => s.slice(1, -1).replace(/[^\x20-\x7EçğıöşüÇĞİÖŞÜ\s]/g, ' '))
      .join(' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
    if (textRuns.length >= 120) return { ok: true, text: textRuns.slice(0, 14000) };
    return {
      ok: false,
      error: 'Sıkıştırılmış/taranmış PDF dosyalarından metin doğrudan çıkarılamıyor. Lütfen PDF içindeki metni kopyalayıp yapıştırın veya .txt/.md olarak gönderin.',
    };
  }

  const printable = utf8.replace(/[^\x20-\x7E\n\r\tçğıöşüÇĞİÖŞÜ]/g, ' ').replace(/\s{3,}/g, ' ').trim();
  if (printable.length >= 120) return { ok: true, text: printable.slice(0, 14000) };
  return {
    ok: false,
    error: `Desteklenmeyen dosya formatı (${fileName}). Lütfen .txt, .md, .html dosyası gönderin veya metni doğrudan yapıştırın.`,
  };
}

async function generateAiNewsDraft(env: TelegramAdminEnv, rawSource: string): Promise<AiNewsResult> {
  const systemPrompt = `Sen Kriptonik Kripto Analitik Terminali'nin Kıdemli Haber Editörüsün.
Görevin: Kullanıcının verdiği ham metni, tweet'i, belgeyi veya web sayfası içeriğini analiz edip; yalın, akıcı, merak uyandıran, organik SEO uyumlu, %100 saf Türkçe ve KESİNLİKLE yatırım tavsiyesi içermeyen kaliteli bir haber paketine dönüştürmektir.

DİL, ÜSLUP VE YAPI KURALLARI:
- SADECE Türkçe (Latin alfabesi) kullan. ASLA Çince, Japonca, Rusça vb. yabancı alfabe karakteri ekleme.
- Okuyucuyu yormayan, sade ama bilgi dolu, gazetecilik kalitesinde yalın bir Türkçe kullan.
- Başlık: Haberin en kritik gelişmesini, tarihini veya somut etkisini öne çıkaran, tıklanabilir ve SEO uyumlu bir başlık yaz (en fazla 90 karakter).
- İçerik (content):
  1) İlk paragrafta "Ne oldu, ne zaman, neden önemli?" sorusuna net yanıt ver.
  2) Devamında konuyu anlaşılır alt başlıklarla böl. Alt başlıkları MUTLAKA "## Alt Başlık" formatında yaz (örn: "## Arka Plan ve Gecikmenin Nedeni", "## Bu Güncelleme Ne İşe Yarayacak?").
  3) Önemli kavramları **kalın** yazarak vurgula; teknik detayları gerekiyorsa "• Madde:" şeklinde listele.
  4) Kaynaktaki tüm önemli tarih, rakam, kurum ve teknik hedeflere sadık kal; uydurma bilgi ekleme.
- İngilizce terimleri akıcı şekilde Türkçeleştir (örn: "in-kind" -> "ayni", "expense ratio" -> "yıllık gider oranı").
- Kategori seçimi: "ETF & Kurumsal", "Düzenleme", "Teknoloji", "Zincir Üstü", "Piyasa" veya "Son Dakika".

SADECE geçerli bir JSON objesi döndür, başka hiçbir açıklama yazma:
{
  "title": "Dikkat çekici, SEO uyumlu Türkçe haber başlığı (en fazla 90 karakter)",
  "category": "ETF & Kurumsal | Düzenleme | Teknoloji | Zincir Üstü | Piyasa | Son Dakika",
  "summary": "125-155 karakter arası, tam cümleyle biten merak uyandırıcı özet",
  "content": "Sitedeki makale sayfası için ## Alt Başlıklar, **kalın vurgular** ve gerekirse • maddeler içeren 4-5 paragraflık doyurucu, yalın ve organik Türkçe makale (paragrafları \\n\\n ile ayır)",
  "tgText": "Telegram kanalı için HTML (<b>, <i>) destekli, okunaklı ve madde işaretli özet (en fazla 520 karakter, link koyma)",
  "xText": "X (Twitter) için dikkat çekici, kısa ve vurucu Türkçe tweet metni (en fazla 195 karakter, link ve hashtag koyma)",
  "hashtags": ["İçeriğe uygun 2 veya 3 adet # işaretsiz etiket, örn: Ethereum, ETH, Kripto"]
}`;

  let rawJson = '';
  let provider = 'Cloudflare AI';

  if (env.GEMINI_API_KEY) {
    provider = 'Gemini 2.5 Flash';
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: rawSource.slice(0, 14000) }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.45 },
        }),
        signal: AbortSignal.timeout(25000),
      }
    );
    const j: any = await res.json();
    rawJson = j?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!rawJson) throw new Error(j?.error?.message || 'Gemini boş yanıt döndü');
  } else if (env.AI) {
    const runModel = async (model: string) =>
      env.AI.run(model, {
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: rawSource.slice(0, 9000) },
        ],
        max_tokens: 2200,
        temperature: 0.45,
      });
    let aiRes: any = null;
    try {
      aiRes = await runModel('@cf/meta/llama-3.3-70b-instruct-fp8-fast');
    } catch {
      aiRes = await runModel('@cf/meta/llama-3.1-8b-instruct');
    }
    rawJson = typeof aiRes?.response === 'string' ? aiRes.response : JSON.stringify(aiRes?.response || '');
  } else {
    throw new Error('AI binding veya GEMINI_API_KEY tanımlı değil');
  }

  const parsed = parseLenientAiJson(rawJson);

  const cleanContent = cleanForeignScripts(String(parsed.content || rawSource));
  const rawSummary = cleanForeignScripts(String(parsed.summary || ''));

  return {
    title: cleanForeignScripts(String(parsed.title || rawSource.slice(0, 80))).slice(0, 160),
    category: cleanForeignScripts(String(parsed.category || 'Son Dakika')).slice(0, 40),
    summary: rawSummary.length >= 40 ? trimAtWordBoundary(rawSummary, 160) : trimAtWordBoundary(cleanContent, 155),
    content: cleanContent,
    tgText: cleanForeignScripts(String(parsed.tgText || '')),
    xText: cleanForeignScripts(String(parsed.xText || '')),
    hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags.map((h: any) => String(h)) : [],
    provider,
  };
}

export async function getAutomationStates(db: any): Promise<Record<BroadcastJobKey, boolean>> {
  const states: Record<BroadcastJobKey, boolean> = {
    morning_cockpit: true,
    etf_flow: true,
    funding_radar: true,
    liquidation_pulse: true,
    top_movers: true,
    whale_roundup: true,
    edu_spotlight: true,
    daily_tip: true,
  };
  try {
    await ensureBroadcastSettingsTable(db);
    const rows = await db.prepare('SELECT job_key, enabled FROM broadcast_settings').all();
    for (const r of rows?.results || []) {
      const k = String(r.job_key) as BroadcastJobKey;
      if (k in states) states[k] = Number(r.enabled) !== 0;
    }
  } catch {}
  return states;
}

export async function isAutomationEnabled(db: any, jobKey: BroadcastJobKey): Promise<boolean> {
  try {
    await ensureBroadcastSettingsTable(db);
    const row = await db.prepare('SELECT enabled FROM broadcast_settings WHERE job_key = ?').bind(jobKey).first();
    if (!row) return true;
    return Number(row.enabled) !== 0;
  } catch {
    return true;
  }
}

export async function getNewsArticleBySlug(db: any, slug: string) {
  try {
    await ensureNewsTables(db);
    return await db
      .prepare(
        "SELECT id, slug, title, summary, content, category, image_file_id, image_url, is_breaking, status, scheduled_at, created_at FROM news_articles WHERE slug = ? AND (status IS NULL OR status = 'published') LIMIT 1"
      )
      .bind(slug)
      .first();
  } catch {
    return null;
  }
}

export async function getNewsList(db: any, limit = 30, includeScheduled = false) {
  try {
    await ensureNewsTables(db);
    const where = includeScheduled ? '' : "WHERE (status IS NULL OR status = 'published')";
    const rows = await db
      .prepare(
        `SELECT id, slug, title, summary, category, image_url, is_breaking, status, scheduled_at, created_at FROM news_articles ${where} ORDER BY id DESC LIMIT ?`
      )
      .bind(limit)
      .all();
    return rows?.results || [];
  } catch {
    return [];
  }
}

export async function getActiveManualAnnouncements(db: any, limit = 5) {
  try {
    await ensureNewsTables(db);
    const cutoff = Date.now() - 48 * 3600_000;
    const rows = await db
      .prepare(
        "SELECT id, slug, title, category, created_at FROM news_articles WHERE is_breaking = 1 AND (status IS NULL OR status = 'published') AND created_at >= ? ORDER BY id DESC LIMIT ?"
      )
      .bind(cutoff, limit)
      .all();
    return (rows?.results || []).map((r: any) => ({
      id: r.id,
      tag: 'SON DAKİKA',
      title: String(r.title),
      link: `/haber/${r.slug}/`,
      date: new Date(Number(r.created_at)).toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'short',
        timeZone: 'Europe/Istanbul',
      }),
    }));
  } catch {
    return [];
  }
}

// ---------- X (Twitter) Publishing Helper ----------

async function postNewsToX(
  env: TelegramAdminEnv,
  title: string,
  summary: string,
  fullUrl: string,
  imageUrl?: string,
  customXText?: string,
  category?: string,
  content?: string
): Promise<{ ok: boolean; error?: string }> {
  const hashtags = buildSmartXHashtags(title, category, content || summary);
  // X (Twitter) 280 karakter limiti: URL 23 karakter sayılır + \n\n👉  + \n + hashtags
  const fixedOverhead = 4 + 23 + 1 + hashtags.length;
  const maxBody = Math.max(120, 275 - fixedOverhead);
  const rawBody =
    customXText && customXText.trim()
      ? customXText.trim()
      : `🚨 ${title}\n\n${summary.length > 130 ? summary.slice(0, 127) + '...' : summary}`;
  const body = rawBody.length > maxBody ? rawBody.slice(0, maxBody - 3).trimEnd() + '...' : rawBody;
  const tweetText = `${body}\n\n👉 ${fullUrl}\n${hashtags}`;
  const finalImg = imageUrl
    ? imageUrl.startsWith('http')
      ? imageUrl
      : `https://kriptonik.com${imageUrl}`
    : `https://kriptonik.com${getDefaultHaberCoverPath(category)}`;

  const bufferToken = env.BUFFER_API_TOKEN || 'oJGStmn-jrbiB6qRMOAWqqNLP7mAM5mlvhuJK1cZP0i';
  const bufferChannel = env.BUFFER_CHANNEL_ID || '6afab208ece6dfde5fe0ae84';
  if (bufferToken && bufferChannel) {
    const res = await sendBufferPost(bufferToken, bufferChannel, tweetText, finalImg);
    if (res.ok) return { ok: true };
  }
  if (env.TWITTER_API_KEY && env.TWITTER_API_SECRET && env.TWITTER_ACCESS_TOKEN && env.TWITTER_ACCESS_SECRET) {
    return sendTweet(
      {
        apiKey: env.TWITTER_API_KEY,
        apiSecret: env.TWITTER_API_SECRET,
        accessToken: env.TWITTER_ACCESS_TOKEN,
        accessSecret: env.TWITTER_ACCESS_SECRET,
      },
      tweetText
    );
  }
  return { ok: false, error: 'X/Buffer yapılandırılmamış' };
}

// ---------- Keyboards ----------

export function mainMenuKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: '🤖 AI Haber Editörü', callback_data: 'cb:ai_new' },
        { text: '📰 Manuel Haber Ekle', callback_data: 'cb:news_new' },
      ],
      [
        { text: '🗂️ Haberleri Yönet', callback_data: 'cb:haberler' },
        { text: '⏰ Otomasyonlar', callback_data: 'cb:otomasyon' },
      ],
      [
        { text: '📢 Manuel Paylaş', callback_data: 'cb:yayin_menu' },
        { text: '📌 Sabit Pano', callback_data: 'cb:pano' },
      ],
      [
        { text: '📊 Canlı Piyasa Özeti', callback_data: 'cb:ozet' },
        { text: '🌐 Sistem & API Sağlığı', callback_data: 'cb:sistem' },
      ],
      [
        { text: '🚀 Deploy Durumu', callback_data: 'cb:deploy' },
        { text: '🧹 Önbellek Temizle', callback_data: 'cb:purge' },
      ],
      [
        { text: '📩 İletişim Kutusu', callback_data: 'cb:mesajlar' },
        { text: '🌐 Siteye Git', url: 'https://kriptonik.com/haber/' },
      ],
    ],
  };
}

function broadcastMenuKeyboard() {
  const keys = Object.keys(JOB_LABELS) as BroadcastJobKey[];
  const rows = [];
  for (let i = 0; i < keys.length; i += 2) {
    const row = [{ text: JOB_LABELS[keys[i]], callback_data: `cb:run:${keys[i]}` }];
    if (keys[i + 1]) {
      row.push({ text: JOB_LABELS[keys[i + 1]], callback_data: `cb:run:${keys[i + 1]}` });
    }
    rows.push(row);
  }
  rows.push([{ text: '⬅️ Ana Menü', callback_data: 'cb:menu' }]);
  return { inline_keyboard: rows };
}

// ---------- Feature Panels & Cron Jobs ----------

export async function updatePinnedLiveBoard(env: TelegramAdminEnv, forceCreate = false): Promise<{ ok: boolean; error?: string }> {
  const token = env.TELEGRAM_BOT_TOKEN;
  const channelId = env.TELEGRAM_CHAT_ID;
  if (!token || !channelId) return { ok: false, error: 'Bot veya kanal ID tanımlı değil' };

  try {
    const reqHeaders = { Accept: 'application/json', 'User-Agent': 'Kriptonik-Worker/1.0' };
    const [binSpot, bybitSpot, okxBtc, okxFr, derivApi, btcturkRes, erRes] = await Promise.all([
      fetch('https://data-api.binance.vision/api/v3/ticker/24hr?symbols=%5B%22BTCUSDT%22,%22ETHUSDT%22,%22SOLUSDT%22%5D', { headers: reqHeaders, signal: AbortSignal.timeout(5000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('https://api.bybit.com/v5/market/tickers?category=linear', { headers: reqHeaders, signal: AbortSignal.timeout(5000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('https://www.okx.com/api/v5/market/tickers?instType=SPOT', { headers: reqHeaders, signal: AbortSignal.timeout(5000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('https://www.okx.com/api/v5/public/funding-rate?instId=BTC-USDT-SWAP', { headers: reqHeaders, signal: AbortSignal.timeout(5000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('https://kriptonik.com/api/derivatives', { headers: reqHeaders, signal: AbortSignal.timeout(5000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('https://api.btcturk.com/api/v2/ticker?pairSymbol=USDTTRY', { headers: reqHeaders, signal: AbortSignal.timeout(5000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('https://open.er-api.com/v6/latest/USD', { headers: reqHeaders, signal: AbortSignal.timeout(5000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);

    const bybitList: any[] = bybitSpot?.result?.list || [];
    const binList: any[] = Array.isArray(binSpot) ? binSpot : [];
    const okxList: any[] = okxBtc?.data || [];

    const getCoin = (sym: string, okxId: string): { price: number | null; pct: number | null } => {
      const b = binList.find((x) => x.symbol === sym);
      if (b?.lastPrice) {
        return { price: Number(b.lastPrice), pct: Number(b.priceChangePercent) };
      }
      const y = bybitList.find((x) => x.symbol === sym);
      if (y?.lastPrice) {
        return { price: Number(y.lastPrice), pct: Number(y.price24hPcnt) * 100 };
      }
      const o = okxList.find((x) => x.instId === okxId);
      if (o?.last && o?.open24h) {
        const last = Number(o.last);
        const open = Number(o.open24h);
        return { price: last, pct: open > 0 ? ((last - open) / open) * 100 : null };
      }
      return { price: null, pct: null };
    };

    const btc = getCoin('BTCUSDT', 'BTC-USDT');
    const eth = getCoin('ETHUSDT', 'ETH-USDT');
    const sol = getCoin('SOLUSDT', 'SOL-USDT');

    if (btc.price === null && eth.price === null && !forceCreate) {
      return { ok: false, error: 'Fiyat sağlayıcılarından veri alınamadı, mevcut pano korundu' };
    }

    const fmtPx = (v: number | null) => (v !== null && Number.isFinite(v) ? `$${v.toLocaleString('en-US', { maximumFractionDigits: 2 })}` : '—');
    const fmtPct = (n: number | null) => {
      if (n === null || !Number.isFinite(n)) return '';
      return ` (${n >= 0 ? '🟢 +' : '🔴 '}${n.toFixed(2)}%)`;
    };

    const rawBtcFr =
      derivApi?.items?.BTCUSDT?.funding?.bybit ??
      derivApi?.items?.BTCUSDT?.funding?.okx ??
      (bybitList.find((x) => x.symbol === 'BTCUSDT')?.fundingRate !== undefined
        ? Number(bybitList.find((x) => x.symbol === 'BTCUSDT').fundingRate)
        : undefined) ??
      (okxFr?.data?.[0]?.fundingRate !== undefined ? Number(okxFr.data[0].fundingRate) : undefined);

    const btcFr = rawBtcFr !== undefined && Number.isFinite(Number(rawBtcFr)) ? `%${(Number(rawBtcFr) * 100).toFixed(4)}` : '—';
    const usdtTry = btcturkRes?.data?.[0]?.last ? `${Number(btcturkRes.data[0].last).toFixed(2)} ₺` : '—';
    const usdTry = erRes?.rates?.TRY ? `${Number(erRes.rates.TRY).toFixed(2)} ₺` : '—';
    const stamp = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });

    const text = [
      `📌 <b>KRİPTONİK CANLI PİYASA PANOSU</b>`,
      `<i>Saatlik otomatik güncellenir · Son: ${stamp} TSİ</i>`,
      ``,
      `• <b>BTC:</b> ${fmtPx(btc.price)}${fmtPct(btc.pct)}`,
      `• <b>ETH:</b> ${fmtPx(eth.price)}${fmtPct(eth.pct)}`,
      `• <b>SOL:</b> ${fmtPx(sol.price)}${fmtPct(sol.pct)}`,
      ``,
      `⚡ <b>BTC Fonlama:</b> ${btcFr}`,
      `🇹🇷 <b>USDT/TRY:</b> ${usdtTry} · <b>USD/TRY:</b> ${usdTry}`,
      ``,
      `🔗 <a href="https://kriptonik.com/">Terminal</a> · <a href="https://kriptonik.com/likidasyon/">Likidasyon</a> · <a href="https://kriptonik.com/fonlama-oranlari/">Fonlama</a> · <a href="https://kriptonik.com/haber/">Haberler</a>`,
    ].join('\n');

    const existingId = await kvGet(env.LIQ_DB, 'pinned_board_msg_id');
    if (existingId && !forceCreate) {
      const editRes = await tgCall(token, 'editMessageText', {
        chat_id: channelId,
        message_id: Number(existingId),
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      });
      if (editRes?.ok) return { ok: true };
    }

    if (forceCreate || !existingId) {
      const sent = await tgCall(token, 'sendMessage', {
        chat_id: channelId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      });
      if (sent?.ok && sent.result?.message_id) {
        const msgId = String(sent.result.message_id);
        await kvSet(env.LIQ_DB, 'pinned_board_msg_id', msgId);
        await tgCall(token, 'pinChatMessage', {
          chat_id: channelId,
          message_id: Number(msgId),
          disable_notification: true,
        });
        return { ok: true };
      }
      return { ok: false, error: sent?.description || 'Pano oluşturulamadı' };
    }
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message || 'Hata' };
  }
}

export async function processScheduledNews(env: TelegramAdminEnv) {
  const token = env.TELEGRAM_BOT_TOKEN;
  const adminId = String(env.ADMIN_TELEGRAM_CHAT_ID || DEFAULT_ADMIN_ID);
  await ensureNewsTables(env.LIQ_DB);
  const now = Date.now();
  const due = await env.LIQ_DB.prepare(
    "SELECT * FROM news_articles WHERE status = 'scheduled' AND scheduled_at IS NOT NULL AND scheduled_at <= ? ORDER BY scheduled_at ASC LIMIT 5"
  )
    .bind(now)
    .all();

  for (const row of due?.results || []) {
    await env.LIQ_DB.prepare("UPDATE news_articles SET status = 'published', created_at = ? WHERE id = ?")
      .bind(now, row.id)
      .run();

    const fullUrl = `https://kriptonik.com/haber/${row.slug}/`;
    const resolvedImgPath = row.image_url ? String(row.image_url) : getDefaultHaberCoverPath(String(row.category || 'Son Dakika'));
    const imgFull = `https://kriptonik.com${resolvedImgPath}`;
    if (token && env.TELEGRAM_CHAT_ID) {
      await publishToTelegramChannel(token, env.TELEGRAM_CHAT_ID, {
        title: String(row.title),
        category: String(row.category || 'Son Dakika'),
        content: String(row.content || ''),
        fullUrl,
        tgText: row.tg_text ? String(row.tg_text) : null,
        imageFileId: row.image_file_id ? String(row.image_file_id) : null,
        imageUrl: imgFull,
      });
    }
    await postNewsToX(
      env,
      String(row.title),
      String(row.summary),
      fullUrl,
      imgFull,
      row.x_text ? String(row.x_text) : undefined,
      String(row.category || 'Son Dakika'),
      String(row.content || '')
    ).catch(() => {});
    if (token) {
      await tgCall(token, 'sendMessage', {
        chat_id: adminId,
        parse_mode: 'HTML',
        text: `⏰ <b>Planlı Haber Yayınlandı!</b>\n\n• <b>${escapeHtml(String(row.title))}</b>\n• ${fullUrl}`,
        reply_markup: mainMenuKeyboard(),
      });
    }
  }
}

export async function runAnomalyRadar(env: TelegramAdminEnv) {
  const token = env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  const adminId = String(env.ADMIN_TELEGRAM_CHAT_ID || DEFAULT_ADMIN_ID);

  try {
    const res = await fetch('https://api.bybit.com/v5/market/tickers?category=linear', { signal: AbortSignal.timeout(5000) });
    const json: any = await res.json();
    const list: any[] = json?.result?.list || [];
    const anomalies: Array<{ code: string; title: string; detail: string }> = [];

    for (const sym of ['BTCUSDT', 'ETHUSDT', 'SOLUSDT']) {
      const t = list.find((x) => x.symbol === sym);
      if (!t) continue;
      const pct = Number(t.price24hPcnt || 0) * 100;
      const fr = Number(t.fundingRate || 0) * 100;
      const px = Number(t.lastPrice || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
      const coin = sym.replace('USDT', '');

      if (Math.abs(pct) >= 7) {
        anomalies.push({
          code: `MOVE_${coin}`,
          title: `${coin} 24 saatte %${pct.toFixed(2)} hareket etti ($${px})`,
          detail: `Son 24 saatlik dilimde ${coin} fiyatında sert ${pct >= 0 ? 'yükseliş' : 'düşüş'} (%${pct.toFixed(2)}) gözlendi. Güncel fiyat: $${px}.`,
        });
      }
      if (Math.abs(fr) >= 0.05) {
        anomalies.push({
          code: `FR_${coin}`,
          title: `${coin} fonlama oranı aşırı uçta: %${fr.toFixed(4)}`,
          detail: `${coin} sürekli vadeli kontratlarında fonlama oranı %${fr.toFixed(4)} seviyesine ulaştı. Piyasada tek yönlü kaldıraç yoğunluğu dikkat çekiyor.`,
        });
      }
    }

    if (!anomalies.length) return;
    const bucket6h = Math.floor(Date.now() / (6 * 3600_000));
    for (const a of anomalies.slice(0, 2)) {
      const dedupeKey = `anomaly:${a.code}:${bucket6h}`;
      const seen = await kvGet(env.LIQ_DB, dedupeKey);
      if (seen) continue;
      await kvSet(env.LIQ_DB, dedupeKey, '1');
      // Save anomaly payload temporarily so 1-tap button can publish it
      const payloadId = `${Date.now().toString(36)}`;
      await kvSet(env.LIQ_DB, `anom_payload:${payloadId}`, JSON.stringify(a));

      await tgCall(token, 'sendMessage', {
        chat_id: adminId,
        parse_mode: 'HTML',
        text: `⚡ <b>Piyasa Anomalisi Tespit Edildi</b>\n\n<b>${escapeHtml(a.title)}</b>\n${escapeHtml(a.detail)}\n\n<i>Onay verirseniz haber &amp; kanal paylaşımına dönüştürülür:</i>`,
        reply_markup: {
          inline_keyboard: [
            [{ text: '📢 Site + Kanal + X\'e Yayınla', callback_data: `cb:anom_pub:${payloadId}` }],
            [{ text: '❌ Yoksay', callback_data: 'cb:dismiss' }],
          ],
        },
      });
    }
  } catch {}
}

export async function sendNightlyAdminSummary(env: TelegramAdminEnv) {
  const token = env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  const adminId = String(env.ADMIN_TELEGRAM_CHAT_ID || DEFAULT_ADMIN_ID);
  const todayUtc = new Date().toISOString().slice(0, 10);
  const dedupeKey = `${todayUtc}:nightly_summary`;

  try {
    await env.LIQ_DB.prepare('CREATE TABLE IF NOT EXISTS broadcast_history (day TEXT PRIMARY KEY, sent_at INTEGER)').run();
    const exists = await env.LIQ_DB.prepare('SELECT day FROM broadcast_history WHERE day = ?').bind(dedupeKey).first();
    if (exists) return;
    await env.LIQ_DB.prepare('INSERT OR REPLACE INTO broadcast_history (day, sent_at) VALUES (?, ?)').bind(dedupeKey, Date.now()).run();

    const sentRows = await env.LIQ_DB.prepare('SELECT COUNT(*) as cnt FROM broadcast_history WHERE day = ? OR day LIKE ?')
      .bind(todayUtc, `${todayUtc}:%`)
      .first();
    await ensureNewsTables(env.LIQ_DB);
    const pubNews = await env.LIQ_DB.prepare("SELECT COUNT(*) as cnt FROM news_articles WHERE status IS NULL OR status = 'published'").first();
    const schedNews = await env.LIQ_DB.prepare("SELECT COUNT(*) as cnt FROM news_articles WHERE status = 'scheduled'").first();
    const msgRow = await env.LIQ_DB.prepare('SELECT COUNT(*) as cnt FROM contact_messages').first().catch(() => ({ cnt: 0 }));

    const text = [
      `🌙 <b>Kriptonik Gün Sonu Özeti (${todayUtc})</b>`,
      ``,
      `• 📢 Bugün Gönderilen Otomasyon: <b>${Math.max(0, Number(sentRows?.cnt || 1) - 1)}</b>`,
      `• 📰 Yayındaki Haberler: <b>${Number(pubNews?.cnt || 0)}</b> (Planlı: <b>${Number(schedNews?.cnt || 0)}</b>)`,
      `• 📩 Toplam İletişim Mesajı: <b>${Number(msgRow?.cnt || 0)}</b>`,
      `• 📌 Sabit Canlı Pano: Aktif`,
      ``,
      `<i>İyi akşamlar! Yarın 09:00 TSİ bülteniyle devam edeceğiz.</i>`,
    ].join('\n');

    await tgCall(token, 'sendMessage', {
      chat_id: adminId,
      parse_mode: 'HTML',
      text,
      reply_markup: mainMenuKeyboard(),
    });
  } catch {}
}

async function purgeCloudflareCache(env: TelegramAdminEnv): Promise<string> {
  if (!env.CF_API_TOKEN || !env.CF_ZONE_ID) {
    return '⚠️ Cloudflare Worker üzerinde <code>CF_API_TOKEN</code> ve <code>CF_ZONE_ID</code> secret\'ları henüz tanımlı değil (yalnızca GitHub Actions\'ta mevcut). Cloudflare Dashboard > Workers > Settings > Variables kısmından bu ikisini eklerseniz tek tıkla tam önbellek temizliği çalışır.';
  }
  try {
    const res = await fetch(`https://api.cloudflare.com/client/v4/zones/${env.CF_ZONE_ID}/purge_cache`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.CF_API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ purge_everything: true }),
    });
    const j: any = await res.json();
    if (j?.success) return '✅ Cloudflare kenar önbelleği (Cache) tamamen temizlendi!';
    return `❌ Cloudflare yanıtı: ${escapeHtml(JSON.stringify(j?.errors || j).slice(0, 150))}`;
  } catch (e: any) {
    return `❌ Önbellek temizleme hatası: ${escapeHtml(e?.message || 'Hata')}`;
  }
}

// ---------- UI Panels ----------

async function sendAutomationsPanel(token: string, chatId: string, env: TelegramAdminEnv, messageId?: number) {
  const now = new Date();
  const todayUtc = now.toISOString().slice(0, 10);
  const states = await getAutomationStates(env.LIQ_DB);
  const edu = getTodayEduSchedule(todayUtc);

  const sentMap: Record<string, number> = {};
  try {
    const rows = await env.LIQ_DB.prepare('SELECT day, sent_at FROM broadcast_history WHERE day = ? OR day LIKE ?')
      .bind(todayUtc, `${todayUtc}:%`)
      .all();
    for (const r of rows?.results || []) {
      const d = String(r.day);
      const key = d === todayUtc ? 'morning_cockpit' : d.split(':')[1];
      if (key) sentMap[key] = Number(r.sent_at);
    }
  } catch {}

  const tsiNowStr = now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
  const lines: string[] = [];
  const kbRows: any[] = [];

  for (const item of FIXED_SCHEDULES) {
    const enabled = states[item.key];
    const sentAt = sentMap[item.key];
    const timeLabel = `${String(item.tsiHour).padStart(2, '0')}:00`;
    let statusBadge = enabled ? '⏳ Bekliyor' : '⏸️ Duraklatıldı';
    if (sentAt) {
      const sentTsi = new Date(sentAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
      statusBadge = `✅ Gönderildi (${sentTsi})`;
    }
    lines.push(`${enabled ? '🟢' : '⏸️'} <b>${timeLabel}</b> · ${JOB_LABELS[item.key]} — <i>${statusBadge}</i>`);
    kbRows.push([
      { text: `${enabled ? '⏸️ Duraklat' : '▶️ Aç'}: ${JOB_LABELS[item.key]}`, callback_data: `cb:auto_toggle:${item.key}` },
      { text: '👁️ Önizle', callback_data: `cb:auto_prev:${item.key}` },
    ]);
  }

  const eduEnabled = states.edu_spotlight;
  const eduSent = sentMap.edu_spotlight;
  let eduBadge = !eduEnabled ? '⏸️ Duraklatıldı' : !edu.active ? '🛌 Bugün dinlenme günü' : `🎲 ${edu.tsiTime} TSİ planlı`;
  if (eduSent) {
    const sentTsi = new Date(eduSent).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
    eduBadge = `✅ Gönderildi (${sentTsi})`;
  }
  lines.push(`${eduEnabled ? '🟢' : '⏸️'} <b>Rastgele</b> · ${JOB_LABELS.edu_spotlight} — <i>${eduBadge}</i>`);
  kbRows.push([
    { text: `${eduEnabled ? '⏸️ Duraklat' : '▶️ Aç'}: Rehber/Sözlük`, callback_data: 'cb:auto_toggle:edu_spotlight' },
    { text: '👁️ Önizle', callback_data: 'cb:auto_prev:edu_spotlight' },
  ]);

  const tip = getTodayTipSchedule(todayUtc);
  const tipEnabled = states.daily_tip;
  const tipSent = sentMap.daily_tip;
  let tipBadge = !tipEnabled ? '⏸️ Duraklatıldı' : `🎲 ${tip.tsiTime} TSİ planlı`;
  if (tipSent) {
    const sentTsi = new Date(tipSent).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
    tipBadge = `✅ Gönderildi (${sentTsi})`;
  }
  lines.push(`${tipEnabled ? '🟢' : '⏸️'} <b>Rastgele</b> · ${JOB_LABELS.daily_tip} — <i>${tipBadge}</i>`);
  kbRows.push([
    { text: `${tipEnabled ? '⏸️ Duraklat' : '▶️ Aç'}: Bir Bilgi`, callback_data: 'cb:auto_toggle:daily_tip' },
    { text: '👁️ Önizle', callback_data: 'cb:auto_prev:daily_tip' },
  ]);

  kbRows.push([
    { text: '▶️ Tümünü Aç', callback_data: 'cb:auto_all:1' },
    { text: '⏸️ Tümünü Duraklat', callback_data: 'cb:auto_all:0' },
  ]);
  kbRows.push([
    { text: '🔄 Yenile', callback_data: 'cb:otomasyon' },
    { text: '⬅️ Ana Menü', callback_data: 'cb:menu' },
  ]);

  await sendOrEdit(
    token,
    chatId,
    messageId,
    `⏰ <b>Günlük Otomasyon Takvimi</b> (Şu an: ${tsiNowStr} TSİ)\n\n${lines.join('\n')}\n\n<i>İstediğiniz otomasyonu duraklatabilir veya "Önizle" ile bir sonraki içeriği görebilirsiniz.</i>`,
    { inline_keyboard: kbRows }
  );
}

async function sendDeploySummary(token: string, chatId: string, env: TelegramAdminEnv, messageId?: number) {
  try {
    const row = await env.LIQ_DB.prepare('SELECT ts, status, message FROM deploy_status ORDER BY ts DESC LIMIT 1').first();
    const kb = {
      inline_keyboard: [
        [
          { text: '🔄 Yenile', callback_data: 'cb:deploy' },
          { text: '🌐 Siteyi Aç', url: 'https://kriptonik.com' },
        ],
        [{ text: '⬅️ Ana Menü', callback_data: 'cb:menu' }],
      ],
    };
    if (!row) {
      await sendOrEdit(token, chatId, messageId, 'ℹ️ Henüz kayıtlı bir deploy durumu bulunmuyor.', kb);
      return;
    }
    const mins = Math.max(0, Math.round((Date.now() - Number(row.ts)) / 60000));
    const icon = row.status === 'success' ? '✅' : '❌';
    const timeStr = new Date(Number(row.ts)).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' });
    await sendOrEdit(
      token,
      chatId,
      messageId,
      `${icon} <b>Kriptonik Deploy Durumu</b>\n\n• Sonuç: <b>${escapeHtml(String(row.status).toUpperCase())}</b> (<code>${escapeHtml(String(row.message || '-'))}</code>)\n• Zaman: ${escapeHtml(timeStr)} (<i>${mins} dk önce</i>)\n• Son Kontrol: ${new Date().toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul' })}`,
      kb
    );
  } catch (e: any) {
    await sendOrEdit(token, chatId, messageId, `❌ Deploy durumu okunamadı: ${escapeHtml(e?.message || 'Hata')}`, mainMenuKeyboard());
  }
}

async function sendMarketSummary(token: string, chatId: string, messageId?: number) {
  await tgCall(token, 'sendChatAction', { chat_id: chatId, action: 'typing' });
  try {
    const payload = await getBroadcastPayload('morning_cockpit', 'https://kriptonik.com');
    const kb = {
      inline_keyboard: [
        [
          { text: '🔄 Verileri Güncelle', callback_data: 'cb:ozet' },
          { text: '📢 Kanala Gönder', callback_data: 'cb:run:morning_cockpit' },
        ],
        [{ text: '⬅️ Ana Menü', callback_data: 'cb:menu' }],
      ],
    };
    const stamp = new Date().toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul' });
    await sendOrEdit(token, chatId, messageId, `${payload.telegramHtml}\n\n<i>Son güncelleme: ${stamp}</i>`, kb);
  } catch (e: any) {
    await sendOrEdit(token, chatId, messageId, `❌ Piyasa özeti çekilemedi: ${escapeHtml(e?.message || 'Hata')}`, mainMenuKeyboard());
  }
}

async function sendSystemHealth(token: string, chatId: string, messageId?: number) {
  await tgCall(token, 'sendChatAction', { chat_id: chatId, action: 'typing' });
  const checks: Array<[string, string]> = [
    ['Site Ana Sayfa', 'https://kriptonik.com/'],
    ['Bybit Türev API', 'https://api.bybit.com/v5/market/tickers?category=linear&symbol=BTCUSDT'],
    ['Binance Spot', 'https://data-api.binance.vision/api/v3/ticker/24hr?symbol=BTCUSDT'],
    ['OKX API', 'https://www.okx.com/api/v5/public/funding-rate?instId=BTC-USDT-SWAP'],
    ['BtcTürk USDT/TRY', 'https://api.btcturk.com/api/v2/ticker?pairSymbol=USDTTRY'],
    ['Mempool.space', 'https://mempool.space/api/blocks/tip/height'],
    ['ETF API', 'https://kriptonik.com/api/etf-overview'],
    ['Tasfiye API', 'https://kriptonik.com/api/likidasyon-durumu'],
  ];

  const results = await Promise.all(
    checks.map(async ([label, url]) => {
      const start = Date.now();
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
        const ms = Date.now() - start;
        return `${res.ok ? '🟢' : '🟡'} <b>${label}</b>: HTTP ${res.status} (${ms}ms)`;
      } catch {
        return `🔴 <b>${label}</b>: Erişilemedi`;
      }
    })
  );

  const stamp = new Date().toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul' });
  await sendOrEdit(
    token,
    chatId,
    messageId,
    `🌐 <b>Sistem &amp; API Sağlık Paneli</b>\n\n${results.join('\n')}\n\n<i>Kontrol saati: ${stamp}</i>`,
    {
      inline_keyboard: [
        [
          { text: '🔄 Yeniden Tara', callback_data: 'cb:sistem' },
          { text: '📊 Durum Sayfası', url: 'https://kriptonik.com/durum/' },
        ],
        [{ text: '⬅️ Ana Menü', callback_data: 'cb:menu' }],
      ],
    }
  );
}

async function sendRecentContacts(token: string, chatId: string, env: TelegramAdminEnv, messageId?: number) {
  try {
    const rows = await env.LIQ_DB.prepare(
      'SELECT id, created_at, name, email, subject, message FROM contact_messages ORDER BY id DESC LIMIT 5'
    ).all();
    const list = rows?.results || [];
    const kb = {
      inline_keyboard: [
        [{ text: '🔄 Yenile', callback_data: 'cb:mesajlar' }],
        [{ text: '⬅️ Ana Menü', callback_data: 'cb:menu' }],
      ],
    };
    if (!list.length) {
      await sendOrEdit(token, chatId, messageId, '📭 İletişim kutusunda henüz mesaj yok.', kb);
      return;
    }
    const text = list
      .map(
        (m: any) =>
          `• <b>#${m.id} ${escapeHtml(String(m.name || 'Anonim'))}</b> (<code>${escapeHtml(String(m.email || '-'))}</code>)\n  <i>${escapeHtml(String(m.subject || 'Konu yok'))}:</i> ${escapeHtml(String(m.message || '').slice(0, 160))}`
      )
      .join('\n\n');
    await sendOrEdit(token, chatId, messageId, `📩 <b>Son İletişim Mesajları</b>\n\n${text}`, kb);
  } catch {
    await sendOrEdit(token, chatId, messageId, '📭 İletişim mesajları okunamadı veya tablo henüz boş.', mainMenuKeyboard());
  }
}

async function sendNewsManager(token: string, chatId: string, env: TelegramAdminEnv, messageId?: number) {
  const items = await getNewsList(env.LIQ_DB, 6, true);
  const rows: any[] = [[{ text: '➕ Yeni Haber / İçerik Oluştur', callback_data: 'cb:news_new' }]];

  if (!items.length) {
    await sendOrEdit(
      token,
      chatId,
      messageId,
      '📰 <b>Haber &amp; Son Dakika Yönetimi</b>\n\nHenüz eklenmiş bir haber makalesi yok.',
      { inline_keyboard: [...rows, [{ text: '⬅️ Ana Menü', callback_data: 'cb:menu' }]] }
    );
    return;
  }

  const lines = items.map((item: any, idx: number) => {
    const isSched = item.status === 'scheduled';
    const badge = isSched ? '⏳ Planlı' : item.is_breaking ? '🚨' : '📄';
    const dt = new Date(Number(isSched && item.scheduled_at ? item.scheduled_at : item.created_at)).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Istanbul',
    });
    rows.push([
      { text: `${item.is_breaking ? '🚨 Bant Kapat' : '🚨 Bant Aç'} #${idx + 1}`, callback_data: `cb:news_brk:${item.id}` },
      { text: `📢 Kanal+X #${idx + 1}`, callback_data: `cb:news_push:${item.id}` },
      { text: `🗑️ #${idx + 1}`, callback_data: `cb:news_del:${item.id}` },
    ]);
    return `${idx + 1}. ${badge} <a href="https://kriptonik.com/haber/${item.slug}/"><b>${escapeHtml(item.title)}</b></a>\n   <i>${escapeHtml(item.category)} · ${dt}</i>`;
  });

  rows.push([
    { text: '🔄 Listeyi Yenile', callback_data: 'cb:haberler' },
    { text: '⬅️ Ana Menü', callback_data: 'cb:menu' },
  ]);

  await sendOrEdit(
    token,
    chatId,
    messageId,
    `📰 <b>Haber &amp; Son Dakika Yönetimi</b>\n\n${lines.join('\n\n')}`,
    { inline_keyboard: rows }
  );
}

async function showDraftPreview(token: string, chatId: string, draft: any, messageId?: number) {
  const brkLabel = draft.is_breaking ? '🟢 AÇIK (Üst Bantta Göster)' : '⚪ KAPALI (Sadece Haber Sayfası)';
  const imgLabel = draft.image_file_id ? '🖼️ Özel görsel eklendi' : '🎨 Varsayılan Kriptonik-Haber tasarımı';
  const kb = {
    inline_keyboard: [
      [{ text: `🚨 Son Dakika Bandı: ${draft.is_breaking ? 'AÇIK' : 'KAPALI'}`, callback_data: 'cb:draft_toggle_brk' }],
      [
        ...(draft.raw_source ? [{ text: '🔄 AI ile Yeniden Yaz', callback_data: 'cb:ai_regen' }] : []),
        { text: draft.image_file_id ? '🖼️ Görseli Değiştir' : '🖼️ Görsel Ekle', callback_data: 'cb:ai_add_img' },
      ],
      [
        { text: '✅ Sitede Yayınla', callback_data: 'cb:draft_pub:site' },
        { text: '📢 Site + Kanal', callback_data: 'cb:draft_pub:channel' },
      ],
      [{ text: '🚀 Site + Kanal + X (Twitter)', callback_data: 'cb:draft_pub:all' }],
      [{ text: '🕒 İleri Tarihe Planla', callback_data: 'cb:draft_sched_menu' }],
      [{ text: '❌ Taslağı İptal Et', callback_data: 'cb:draft_cancel' }],
    ],
  };
  const parts = [
    `📝 <b>Haber Önizleme</b>`,
    `<b>Başlık:</b> ${escapeHtml(draft.title || '')}`,
    `<b>Kategori:</b> ${escapeHtml(draft.category || 'Son Dakika')} · ${imgLabel}`,
    `<b>Üst Bant:</b> ${brkLabel}`,
    ``,
    `🌐 <b>Site Makalesi:</b>`,
    escapeHtml(String(draft.content || '').slice(0, 320)) + (String(draft.content || '').length > 320 ? '...' : ''),
  ];
  if (draft.tg_text) {
    parts.push('', `📢 <b>Telegram Önizleme:</b>`, String(draft.tg_text).slice(0, 320));
  }
  if (draft.x_text) {
    parts.push('', `🐦 <b>X (Twitter) Önizleme:</b>`, `<code>${escapeHtml(String(draft.x_text))}</code>`);
  }
  await sendOrEdit(token, chatId, messageId, parts.join('\n'), kb);
}

async function publishDraft(
  token: string,
  chatId: string,
  env: TelegramAdminEnv,
  mode: 'site' | 'channel' | 'all',
  messageId?: number,
  scheduledAt?: number
) {
  await ensureNewsTables(env.LIQ_DB);
  const draft = await env.LIQ_DB.prepare('SELECT * FROM bot_drafts WHERE chat_id = ?').bind(chatId).first();
  if (!draft || !draft.title || !draft.content) {
    await sendOrEdit(token, chatId, messageId, '⚠️ Yayınlanacak aktif taslak bulunamadı.', mainMenuKeyboard());
    return;
  }

  const slug = slugifyTr(String(draft.title));
  const category = String(draft.category || 'Son Dakika');
  const summary = draft.summary ? trimAtWordBoundary(String(draft.summary), 160) : trimAtWordBoundary(String(draft.content), 155);
  const imageUrl = draft.image_file_id
    ? `/api/haber-gorsel?id=${encodeURIComponent(String(draft.image_file_id))}`
    : getDefaultHaberCoverPath(category);
  const status = scheduledAt ? 'scheduled' : 'published';

  await env.LIQ_DB.prepare(
    'INSERT INTO news_articles (slug, title, summary, content, category, image_file_id, image_url, is_breaking, status, scheduled_at, tg_text, x_text, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  )
    .bind(
      slug,
      String(draft.title),
      summary,
      String(draft.content),
      String(draft.category || 'Son Dakika'),
      draft.image_file_id || null,
      imageUrl,
      draft.is_breaking ? 1 : 0,
      status,
      scheduledAt || null,
      draft.tg_text || null,
      draft.x_text || null,
      Date.now()
    )
    .run();

  await env.LIQ_DB.prepare('DELETE FROM bot_drafts WHERE chat_id = ?').bind(chatId).run();

  if (scheduledAt) {
    const schedStr = new Date(scheduledAt).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' });
    await sendOrEdit(
      token,
      chatId,
      messageId,
      `🕒 <b>Haber Zamanlandı!</b>\n\n• Başlık: <b>${escapeHtml(String(draft.title))}</b>\n• Yayın Zamanı: <b>${escapeHtml(schedStr)} TSİ</b>\n• Zamanı geldiğinde otomatik olarak siteye, Telegram kanalına ve X'e gönderilecektir.`,
      mainMenuKeyboard()
    );
    return;
  }

  const fullUrl = `https://kriptonik.com/haber/${slug}/`;
  const imgFull = `https://kriptonik.com${imageUrl}`;
  let tgStatus = '';
  let xStatus = '';

  if (mode === 'channel' || mode === 'all') {
    if (!env.TELEGRAM_CHAT_ID) {
      tgStatus = '\n• ⚠️ Telegram kanalı gönderilemedi: TELEGRAM_CHAT_ID tanımlı değil.';
    } else {
      const tgRes = await publishToTelegramChannel(token, env.TELEGRAM_CHAT_ID, {
        title: String(draft.title),
        category,
        content: String(draft.content),
        fullUrl,
        tgText: draft.tg_text ? String(draft.tg_text) : null,
        imageFileId: draft.image_file_id ? String(draft.image_file_id) : null,
        imageUrl: imgFull,
      });
      tgStatus = tgRes.ok
        ? tgRes.fallbackUsed
          ? '\n• 📢 Telegram kanalına metin olarak gönderildi (görsel eklenemedi).'
          : '\n• 📢 Telegram kanalına gönderildi.'
        : `\n• ⚠️ Telegram kanalı hatası: ${escapeHtml(tgRes.error || 'Bilinmeyen hata')}`;
    }
  }

  if (mode === 'all') {
    const xRes = await postNewsToX(
      env,
      String(draft.title),
      summary,
      fullUrl,
      imgFull,
      draft.x_text ? String(draft.x_text) : undefined,
      category,
      String(draft.content)
    );
    xStatus = xRes.ok ? '\n• 🐦 X (Twitter) gönderisi de paylaşıldı.' : `\n• ⚠️ X gönderilemedi: ${escapeHtml(xRes.error || '')}`;
  }

  await sendOrEdit(
    token,
    chatId,
    messageId,
    `✅ <b>Haber Başarıyla Yayınlandı!</b>\n\n• Başlık: <b>${escapeHtml(String(draft.title))}</b>\n• URL: ${fullUrl}${tgStatus}${xStatus}`,
    {
      inline_keyboard: [
        [
          { text: '🌐 Haberi Sitede Gör', url: fullUrl },
          { text: '🗂️ Haberleri Yönet', callback_data: 'cb:haberler' },
        ],
        [{ text: '⬅️ Ana Menü', callback_data: 'cb:menu' }],
      ],
    }
  );
}

// ---------- Main Webhook Handler ----------

export async function handleTelegramWebhook(request: Request, env: TelegramAdminEnv): Promise<Response> {
  if (request.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });
  const token = env.TELEGRAM_BOT_TOKEN;
  if (!token) return Response.json({ ok: false, error: 'TELEGRAM_BOT_TOKEN missing' }, { status: 500 });

  let update: any = null;
  try {
    update = await request.json();
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  const adminId = String(env.ADMIN_TELEGRAM_CHAT_ID || DEFAULT_ADMIN_ID);

  // 1) Inline button callbacks
  if (update?.callback_query) {
    const cq = update.callback_query;
    const fromId = String(cq.from?.id || '');
    const chatId = String(cq.message?.chat?.id || fromId);
    const msgId = cq.message?.message_id as number | undefined;

    if (fromId !== adminId && chatId !== adminId) {
      await tgCall(token, 'answerCallbackQuery', { callback_query_id: cq.id, text: 'Yetkisiz kullanıcı', show_alert: true });
      return Response.json({ ok: true, ignored: 'unauthorized' });
    }

    await tgCall(token, 'answerCallbackQuery', { callback_query_id: cq.id });
    const data = String(cq.data || '');

    if (data === 'cb:menu') {
      await sendOrEdit(
        token,
        chatId,
        msgId,
        '🎛️ <b>Kriptonik Yönetici Kokpiti</b>\nTüm site verilerini, haberleri, sabit panoyu ve otomasyonları buradan yönetebilirsiniz:',
        mainMenuKeyboard()
      );
    } else if (data === 'cb:dismiss') {
      await tgCall(token, 'deleteMessage', { chat_id: chatId, message_id: msgId });
    } else if (data === 'cb:deploy') {
      await sendDeploySummary(token, chatId, env, msgId);
    } else if (data === 'cb:ozet') {
      await sendMarketSummary(token, chatId, msgId);
    } else if (data === 'cb:sistem') {
      await sendSystemHealth(token, chatId, msgId);
    } else if (data === 'cb:mesajlar') {
      await sendRecentContacts(token, chatId, env, msgId);
    } else if (data === 'cb:haberler') {
      await sendNewsManager(token, chatId, env, msgId);
    } else if (data === 'cb:otomasyon') {
      await sendAutomationsPanel(token, chatId, env, msgId);
    } else if (data === 'cb:purge') {
      await tgCall(token, 'sendChatAction', { chat_id: chatId, action: 'typing' });
      const msgText = await purgeCloudflareCache(env);
      await sendOrEdit(token, chatId, msgId, `🧹 <b>Önbellek Temizleme</b>\n\n${msgText}`, {
        inline_keyboard: [[{ text: '⬅️ Ana Menü', callback_data: 'cb:menu' }]],
      });
    } else if (data === 'cb:pano') {
      const existing = await kvGet(env.LIQ_DB, 'pinned_board_msg_id');
      await sendOrEdit(
        token,
        chatId,
        msgId,
        `📌 <b>Kanal Sabit Canlı Pano</b>\n\n• Durum: ${existing ? `✅ Aktif (Mesaj #${existing})` : '⚪ Henüz oluşturulmadı'}\n• Pano her saat başı kanaldaki sabit mesajı yeni mesaj atmadan otomatik günceller.`,
        {
          inline_keyboard: [
            [
              { text: '📌 Yeni Pano Oluştur & Sabitle', callback_data: 'cb:pano_create' },
              ...(existing ? [{ text: '🔄 Şimdi Güncelle', callback_data: 'cb:pano_update' }] : []),
            ],
            [{ text: '⬅️ Ana Menü', callback_data: 'cb:menu' }],
          ],
        }
      );
    } else if (data === 'cb:pano_create' || data === 'cb:pano_update') {
      await tgCall(token, 'sendChatAction', { chat_id: chatId, action: 'typing' });
      const res = await updatePinnedLiveBoard(env, data === 'cb:pano_create');
      await sendOrEdit(
        token,
        chatId,
        msgId,
        res.ok
          ? `✅ <b>Sabit Pano ${data === 'cb:pano_create' ? 'oluşturulup kanala sabitlendi' : 'güncellendi'}!</b>`
          : `❌ Pano hatası: ${escapeHtml(res.error || 'Hata')}`,
        { inline_keyboard: [[{ text: '⬅️ Ana Menü', callback_data: 'cb:menu' }]] }
      );
    } else if (data.startsWith('cb:auto_toggle:')) {
      const jobKey = data.slice('cb:auto_toggle:'.length) as BroadcastJobKey;
      await ensureBroadcastSettingsTable(env.LIQ_DB);
      const cur = await isAutomationEnabled(env.LIQ_DB, jobKey);
      await env.LIQ_DB.prepare('INSERT OR REPLACE INTO broadcast_settings (job_key, enabled, updated_at) VALUES (?, ?, ?)')
        .bind(jobKey, cur ? 0 : 1, Date.now())
        .run();
      await sendAutomationsPanel(token, chatId, env, msgId);
    } else if (data.startsWith('cb:auto_all:')) {
      const val = data.endsWith(':1') ? 1 : 0;
      await ensureBroadcastSettingsTable(env.LIQ_DB);
      const allKeys = [...FIXED_SCHEDULES.map((s) => s.key), 'edu_spotlight', 'daily_tip'] as BroadcastJobKey[];
      await env.LIQ_DB.batch(
        allKeys.map((k) =>
          env.LIQ_DB.prepare('INSERT OR REPLACE INTO broadcast_settings (job_key, enabled, updated_at) VALUES (?, ?, ?)').bind(k, val, Date.now())
        )
      );
      await sendAutomationsPanel(token, chatId, env, msgId);
    } else if (data.startsWith('cb:auto_prev:')) {
      const jobKey = data.slice('cb:auto_prev:'.length) as BroadcastJobKey;
      await tgCall(token, 'sendChatAction', { chat_id: chatId, action: 'typing' });
      try {
        const payload = await getBroadcastPayload(jobKey, 'https://kriptonik.com', env);
        await sendOrEdit(
          token,
          chatId,
          msgId,
          `👁️ <b>Önizleme: ${escapeHtml(JOB_LABELS[jobKey] || jobKey)}</b>\n\n${payload.telegramHtml}`,
          {
            inline_keyboard: [
              [
                { text: '📢 Şimdi Kanala Gönder', callback_data: `cb:run:${jobKey}` },
                { text: '🔄 Yeniden Oluştur', callback_data: `cb:auto_prev:${jobKey}` },
              ],
              [{ text: '⬅️ Otomasyonlara Dön', callback_data: 'cb:otomasyon' }],
            ],
          }
        );
      } catch (e: any) {
        await sendOrEdit(token, chatId, msgId, `❌ Önizleme oluşturulamadı: ${escapeHtml(e?.message || 'Hata')}`, {
          inline_keyboard: [[{ text: '⬅️ Otomasyonlara Dön', callback_data: 'cb:otomasyon' }]],
        });
      }
    } else if (data === 'cb:yayin_menu') {
      await sendOrEdit(
        token,
        chatId,
        msgId,
        '📢 <b>Manuel Bülten &amp; Rehber Paylaşımı</b>\nSeçtiğiniz içerik anında Telegram kanalına ve X hesabına gönderilir:',
        broadcastMenuKeyboard()
      );
    } else if (data === 'cb:ai_new') {
      await ensureNewsTables(env.LIQ_DB);
      await env.LIQ_DB.prepare(
        'INSERT OR REPLACE INTO bot_drafts (chat_id, step, title, content, category, image_file_id, is_breaking, tg_text, x_text, raw_source, updated_at) VALUES (?, ?, NULL, NULL, ?, NULL, 1, NULL, NULL, NULL, ?)'
      )
        .bind(chatId, 'awaiting_ai_raw', 'Son Dakika', Date.now())
        .run();
      await sendOrEdit(
        token,
        chatId,
        msgId,
        '🤖 <b>AI Haber Editörü</b>\n\nElinizdeki haberi, <b>haber linkini</b>, tweet\'i veya <b>metin/belge dosyasını (.txt, .md, .html)</b> doğrudan buraya gönderin.\n<i>(İsterseniz fotoğrafın altına metin/link ekleyip doğrudan fotoğraf olarak da atabilirsiniz!)</i>',
        { inline_keyboard: [[{ text: '❌ İptal Et', callback_data: 'cb:draft_cancel' }]] }
      );
    } else if (data === 'cb:ai_regen') {
      await ensureNewsTables(env.LIQ_DB);
      const draft = await env.LIQ_DB.prepare('SELECT * FROM bot_drafts WHERE chat_id = ?').bind(chatId).first();
      if (!draft?.raw_source) {
        await sendOrEdit(token, chatId, msgId, '⚠️ Yeniden yazılacak kaynak metin bulunamadı.', mainMenuKeyboard());
        return Response.json({ ok: true });
      }
      await sendOrEdit(token, chatId, msgId, '🤖 <i>Yapay zeka haberi yeniden yazıyor (Site + Telegram + X)...</i>');
      try {
        const ai = await generateAiNewsDraft(env, String(draft.raw_source));
        await env.LIQ_DB.prepare(
          'UPDATE bot_drafts SET title = ?, category = ?, summary = ?, content = ?, tg_text = ?, x_text = ?, updated_at = ? WHERE chat_id = ?'
        )
          .bind(ai.title, ai.category, ai.summary, ai.content, ai.tgText, ai.xText, Date.now(), chatId)
          .run();
        const updated = await env.LIQ_DB.prepare('SELECT * FROM bot_drafts WHERE chat_id = ?').bind(chatId).first();
        if (updated) await showDraftPreview(token, chatId, updated, msgId);
      } catch (e: any) {
        await sendOrEdit(token, chatId, msgId, `❌ AI hatası: ${escapeHtml(e?.message || 'Hata')}`, mainMenuKeyboard());
      }
    } else if (data === 'cb:ai_add_img') {
      await ensureNewsTables(env.LIQ_DB);
      await env.LIQ_DB.prepare('UPDATE bot_drafts SET step = ?, updated_at = ? WHERE chat_id = ?')
        .bind('awaiting_image', Date.now(), chatId)
        .run();
      await sendOrEdit(
        token,
        chatId,
        msgId,
        '🖼️ Habere eklemek istediğiniz <b>fotoğrafı</b> buraya gönderin:',
        {
          inline_keyboard: [
            [{ text: '⬅️ Önizlemeye Dön', callback_data: 'cb:draft_skip_img' }],
            [{ text: '❌ İptal Et', callback_data: 'cb:draft_cancel' }],
          ],
        }
      );
    } else if (data === 'cb:news_new') {
      await ensureNewsTables(env.LIQ_DB);
      await env.LIQ_DB.prepare(
        'INSERT OR REPLACE INTO bot_drafts (chat_id, step, title, content, category, image_file_id, is_breaking, updated_at) VALUES (?, ?, NULL, NULL, ?, NULL, 1, ?)'
      )
        .bind(chatId, 'awaiting_title', 'Son Dakika', Date.now())
        .run();
      await sendOrEdit(
        token,
        chatId,
        msgId,
        '📝 <b>Yeni Haber / İçerik Oluşturma (1/3)</b>\n\nLütfen haberin <b>başlığını</b> yazıp gönderin:',
        { inline_keyboard: [[{ text: '❌ İptal Et', callback_data: 'cb:draft_cancel' }]] }
      );
    } else if (data === 'cb:draft_skip_img') {
      await ensureNewsTables(env.LIQ_DB);
      await env.LIQ_DB.prepare('UPDATE bot_drafts SET step = ?, updated_at = ? WHERE chat_id = ?')
        .bind('ready', Date.now(), chatId)
        .run();
      const draft = await env.LIQ_DB.prepare('SELECT * FROM bot_drafts WHERE chat_id = ?').bind(chatId).first();
      if (draft) await showDraftPreview(token, chatId, draft, msgId);
    } else if (data === 'cb:draft_toggle_brk') {
      await ensureNewsTables(env.LIQ_DB);
      const draft = await env.LIQ_DB.prepare('SELECT * FROM bot_drafts WHERE chat_id = ?').bind(chatId).first();
      if (draft) {
        const nextBrk = draft.is_breaking ? 0 : 1;
        await env.LIQ_DB.prepare('UPDATE bot_drafts SET is_breaking = ?, updated_at = ? WHERE chat_id = ?')
          .bind(nextBrk, Date.now(), chatId)
          .run();
        draft.is_breaking = nextBrk;
        await showDraftPreview(token, chatId, draft, msgId);
      }
    } else if (data === 'cb:draft_sched_menu') {
      await sendOrEdit(token, chatId, msgId, '🕒 <b>Haberi Ne Zaman Yayınlayalım?</b>', {
        inline_keyboard: [
          [
            { text: '+1 Saat Sonra', callback_data: 'cb:draft_sched:1h' },
            { text: '+3 Saat Sonra', callback_data: 'cb:draft_sched:3h' },
          ],
          [{ text: '☀️ Yarın 09:00 TSİ', callback_data: 'cb:draft_sched:tom9' }],
          [{ text: '⬅️ Önizlemeye Dön', callback_data: 'cb:draft_skip_img' }],
        ],
      });
    } else if (data.startsWith('cb:draft_sched:')) {
      const mode = data.slice('cb:draft_sched:'.length);
      let targetTs = Date.now() + 3600_000;
      if (mode === '3h') targetTs = Date.now() + 3 * 3600_000;
      else if (mode === 'tom9') {
        const d = new Date();
        d.setUTCDate(d.getUTCDate() + 1);
        d.setUTCHours(6, 0, 0, 0); // 09:00 TSİ = 06:00 UTC
        targetTs = d.getTime();
      }
      await publishDraft(token, chatId, env, 'all', msgId, targetTs);
    } else if (data === 'cb:draft_pub:site' || data === 'cb:draft_pub:channel' || data === 'cb:draft_pub:all') {
      const mode = data.split(':')[2] as 'site' | 'channel' | 'all';
      await publishDraft(token, chatId, env, mode, msgId);
    } else if (data === 'cb:draft_cancel') {
      await ensureNewsTables(env.LIQ_DB);
      await env.LIQ_DB.prepare('DELETE FROM bot_drafts WHERE chat_id = ?').bind(chatId).run();
      await sendOrEdit(token, chatId, msgId, '❌ Haber taslağı iptal edildi.', mainMenuKeyboard());
    } else if (data.startsWith('cb:anom_pub:')) {
      const pid = data.slice('cb:anom_pub:'.length);
      const raw = await kvGet(env.LIQ_DB, `anom_payload:${pid}`);
      if (!raw) {
        await sendOrEdit(token, chatId, msgId, '⚠️ Anomali verisi zaman aşımına uğradı.', mainMenuKeyboard());
        return Response.json({ ok: true });
      }
      const anom = JSON.parse(raw);
      const slug = slugifyTr(anom.title);
      await ensureNewsTables(env.LIQ_DB);
      await env.LIQ_DB.prepare(
        "INSERT INTO news_articles (slug, title, summary, content, category, image_file_id, image_url, is_breaking, status, created_at) VALUES (?, ?, ?, ?, ?, NULL, NULL, 1, 'published', ?)"
      )
        .bind(slug, anom.title, anom.detail.slice(0, 160), anom.detail, 'Piyasa Radarı', Date.now())
        .run();
      const fullUrl = `https://kriptonik.com/haber/${slug}/`;
      if (env.TELEGRAM_CHAT_ID) {
        await sendTelegramMessage(
          token,
          env.TELEGRAM_CHAT_ID,
          `⚡ <b>PİYASA RADARI · Kriptonik</b>\n\n<b>${escapeHtml(anom.title)}</b>\n\n${escapeHtml(anom.detail)}\n\n🔗 ${fullUrl}`
        );
      }
      await postNewsToX(env, anom.title, anom.detail, fullUrl).catch(() => {});
      await sendOrEdit(token, chatId, msgId, `✅ <b>Anomali Siteye, Kanala ve X'e Yayınlandı!</b>\n${fullUrl}`, mainMenuKeyboard());
    } else if (data.startsWith('cb:news_brk:')) {
      const id = Number(data.slice('cb:news_brk:'.length));
      await ensureNewsTables(env.LIQ_DB);
      await env.LIQ_DB.prepare('UPDATE news_articles SET is_breaking = CASE WHEN is_breaking = 1 THEN 0 ELSE 1 END WHERE id = ?').bind(id).run();
      await sendNewsManager(token, chatId, env, msgId);
    } else if (data.startsWith('cb:news_del:')) {
      const id = Number(data.slice('cb:news_del:'.length));
      await ensureNewsTables(env.LIQ_DB);
      await env.LIQ_DB.prepare('DELETE FROM news_articles WHERE id = ?').bind(id).run();
      await sendNewsManager(token, chatId, env, msgId);
    } else if (data.startsWith('cb:news_push:')) {
      const id = Number(data.slice('cb:news_push:'.length));
      await ensureNewsTables(env.LIQ_DB);
      const row = await env.LIQ_DB.prepare('SELECT slug, title, summary, content, category, image_file_id, image_url, tg_text, x_text FROM news_articles WHERE id = ?').bind(id).first();
      if (row) {
        const fullUrl = `https://kriptonik.com/haber/${row.slug}/`;
        const resolvedImg = row.image_url ? String(row.image_url) : getDefaultHaberCoverPath(String(row.category || 'Son Dakika'));
        const imgFull = `https://kriptonik.com${resolvedImg}`;
        let tgRes: { ok: boolean; error?: string } = { ok: false, error: 'TELEGRAM_CHAT_ID tanımlı değil' };
        if (env.TELEGRAM_CHAT_ID) {
          tgRes = await publishToTelegramChannel(token, env.TELEGRAM_CHAT_ID, {
            title: String(row.title),
            category: String(row.category || 'Son Dakika'),
            content: String(row.content || ''),
            fullUrl,
            tgText: row.tg_text ? String(row.tg_text) : null,
            imageFileId: row.image_file_id ? String(row.image_file_id) : null,
            imageUrl: imgFull,
          });
        }
        const xRes = await postNewsToX(
          env,
          String(row.title),
          String(row.summary),
          fullUrl,
          imgFull,
          row.x_text ? String(row.x_text) : undefined,
          String(row.category || 'Son Dakika'),
          String(row.content || '')
        ).catch((e: any) => ({ ok: false, error: e?.message || 'Hata' }));
        await tgCall(token, 'sendMessage', {
          chat_id: chatId,
          parse_mode: 'HTML',
          text: `${tgRes.ok ? '✅ Telegram kanalına gönderildi.' : `⚠️ Telegram hatası: ${escapeHtml(tgRes.error || '')}`}\n${xRes.ok ? '✅ X hesabında paylaşıldı.' : `⚠️ X hatası: ${escapeHtml(xRes.error || '')}`}`,
        });
      }
    } else if (data.startsWith('cb:run:')) {
      const jobKey = data.slice('cb:run:'.length) as BroadcastJobKey;
      await sendOrEdit(token, chatId, msgId, `⏳ <b>${escapeHtml(JOB_LABELS[jobKey] || jobKey)}</b> hazırlanıyor ve yayınlanıyor...`);
      const res = await dispatchScheduledBroadcast(env as any, jobKey, 'https://kriptonik.com', true);
      await sendOrEdit(
        token,
        chatId,
        msgId,
        res.ok
          ? `✅ <b>${escapeHtml(JOB_LABELS[jobKey] || jobKey)}</b> başarıyla yayınlandı!`
          : `❌ Gönderim hatası: ${escapeHtml(String(res.error || 'Bilinmeyen hata'))}`,
        broadcastMenuKeyboard()
      );
    }

    return Response.json({ ok: true });
  }

  // 2) Text commands & Draft wizard input
  const msg = update?.message;
  if (!msg) return Response.json({ ok: true });

  const chatId = String(msg.chat?.id || '');
  const fromId = String(msg.from?.id || '');
  if (fromId !== adminId && chatId !== adminId) {
    return Response.json({ ok: true, ignored: 'unauthorized' });
  }

  const rawText = String(msg.text || msg.caption || '').trim();
  const isCommand = rawText.startsWith('/');
  const cmd = isCommand ? rawText.split(/\s+/)[0].toLowerCase().split('@')[0] : '';

  if (!isCommand) {
    await ensureNewsTables(env.LIQ_DB);
    const draft = await env.LIQ_DB.prepare('SELECT * FROM bot_drafts WHERE chat_id = ?').bind(chatId).first();
    if (draft) {
      if (draft.step === 'awaiting_ai_raw' && (rawText || msg.document)) {
        const photoId =
          Array.isArray(msg.photo) && msg.photo.length > 0 ? String(msg.photo[msg.photo.length - 1].file_id) : null;
        await tgCall(token, 'sendChatAction', { chat_id: chatId, action: 'typing' });
        const waitMsg = await tgCall(token, 'sendMessage', {
          chat_id: chatId,
          parse_mode: 'HTML',
          text: '🤖 <i>Kaynak içerik okunuyor ve yapay zeka Site, Telegram ve X formatlarını hazırlıyor...</i>',
        });
        const waitMsgId = waitMsg?.result?.message_id as number | undefined;
        try {
          let sourceText = rawText;
          if (msg.document) {
            const docRes = await extractTextFromTelegramDocument(token, msg.document);
            if (!docRes.ok || !docRes.text) {
              await sendOrEdit(token, chatId, waitMsgId, `⚠️ ${escapeHtml(docRes.error || 'Doküman okunamadı.')}`, mainMenuKeyboard());
              return Response.json({ ok: true });
            }
            sourceText = [rawText, docRes.text].filter(Boolean).join('\n\n');
          }
          const enriched = await enrichSourceFromUrls(sourceText);
          const ai = await generateAiNewsDraft(env, enriched.text);
          await env.LIQ_DB.prepare(
            'UPDATE bot_drafts SET step = ?, title = ?, category = ?, summary = ?, content = ?, tg_text = ?, x_text = ?, raw_source = ?, image_file_id = COALESCE(?, image_file_id), updated_at = ? WHERE chat_id = ?'
          )
            .bind('ready', ai.title, ai.category, ai.summary, ai.content, ai.tgText, ai.xText, enriched.text.slice(0, 15000), photoId, Date.now(), chatId)
            .run();
          const updated = await env.LIQ_DB.prepare('SELECT * FROM bot_drafts WHERE chat_id = ?').bind(chatId).first();
          if (updated) await showDraftPreview(token, chatId, updated, waitMsgId);
        } catch (e: any) {
          await sendOrEdit(token, chatId, waitMsgId, `❌ AI dönüştürme hatası: ${escapeHtml(e?.message || 'Hata')}`, mainMenuKeyboard());
        }
        return Response.json({ ok: true });
      }
      if (draft.step === 'awaiting_title' && rawText) {
        await env.LIQ_DB.prepare('UPDATE bot_drafts SET step = ?, title = ?, updated_at = ? WHERE chat_id = ?')
          .bind('awaiting_content', rawText.slice(0, 180), Date.now(), chatId)
          .run();
        await tgCall(token, 'sendMessage', {
          chat_id: chatId,
          parse_mode: 'HTML',
          text: `📝 <b>Yeni Haber Oluşturma (2/3)</b>\n\n✅ Başlık kaydedildi: <b>${escapeHtml(rawText.slice(0, 180))}</b>\n\nŞimdi haberin <b>detay içeriğini</b> yazıp gönderin:`,
          reply_markup: { inline_keyboard: [[{ text: '❌ İptal Et', callback_data: 'cb:draft_cancel' }]] },
        });
        return Response.json({ ok: true });
      }
      if (draft.step === 'awaiting_content' && rawText) {
        await env.LIQ_DB.prepare('UPDATE bot_drafts SET step = ?, content = ?, updated_at = ? WHERE chat_id = ?')
          .bind('awaiting_image', rawText, Date.now(), chatId)
          .run();
        await tgCall(token, 'sendMessage', {
          chat_id: chatId,
          parse_mode: 'HTML',
          text: '🖼️ <b>Yeni Haber Oluşturma (3/3)</b>\n\nİçerik kaydedildi! Şimdi habere eklenecek <b>kapak fotoğrafını</b> doğrudan buraya gönderin (veya görselsiz devam edin):',
          reply_markup: {
            inline_keyboard: [
              [{ text: '⏭️ Görselsiz Devam Et', callback_data: 'cb:draft_skip_img' }],
              [{ text: '❌ İptal Et', callback_data: 'cb:draft_cancel' }],
            ],
          },
        });
        return Response.json({ ok: true });
      }
      if (draft.step === 'awaiting_image' && Array.isArray(msg.photo) && msg.photo.length > 0) {
        const bestPhoto = msg.photo[msg.photo.length - 1];
        await env.LIQ_DB.prepare('UPDATE bot_drafts SET step = ?, image_file_id = ?, updated_at = ? WHERE chat_id = ?')
          .bind('ready', bestPhoto.file_id, Date.now(), chatId)
          .run();
        const updatedDraft = await env.LIQ_DB.prepare('SELECT * FROM bot_drafts WHERE chat_id = ?').bind(chatId).first();
        if (updatedDraft) await showDraftPreview(token, chatId, updatedDraft);
        return Response.json({ ok: true });
      }
    }
  }

  if (cmd === '/start' || cmd === '/menu') {
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: '🎛️ <b>Kriptonik Yönetici Kokpiti</b>\nTüm site verilerini, haberleri, sabit panoyu ve otomasyonları buradan yönetebilirsiniz:',
      reply_markup: mainMenuKeyboard(),
    });
  } else if (cmd === '/deploy') {
    await sendDeploySummary(token, chatId, env);
  } else if (cmd === '/ozet') {
    await sendMarketSummary(token, chatId);
  } else if (cmd === '/sistem') {
    await sendSystemHealth(token, chatId);
  } else if (cmd === '/otomasyon' || cmd === '/otomasyonlar') {
    await sendAutomationsPanel(token, chatId, env);
  } else if (cmd === '/pano') {
    const res = await updatePinnedLiveBoard(env, true);
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      text: res.ok ? '✅ Sabit Canlı Pano oluşturuldu ve kanala sabitlendi!' : `❌ Hata: ${res.error}`,
      reply_markup: mainMenuKeyboard(),
    });
  } else if (cmd === '/purge') {
    const msgText = await purgeCloudflareCache(env);
    await tgCall(token, 'sendMessage', { chat_id: chatId, parse_mode: 'HTML', text: msgText, reply_markup: mainMenuKeyboard() });
  } else if (cmd === '/mesajlar') {
    await sendRecentContacts(token, chatId, env);
  } else if (cmd === '/haberler') {
    await sendNewsManager(token, chatId, env);
  } else if (cmd === '/ai') {
    await ensureNewsTables(env.LIQ_DB);
    await env.LIQ_DB.prepare(
      'INSERT OR REPLACE INTO bot_drafts (chat_id, step, title, content, category, image_file_id, is_breaking, tg_text, x_text, raw_source, updated_at) VALUES (?, ?, NULL, NULL, ?, NULL, 1, NULL, NULL, NULL, ?)'
    )
      .bind(chatId, 'awaiting_ai_raw', 'Son Dakika', Date.now())
      .run();
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: '🤖 <b>AI Haber Editörü</b>\n\nElinizdeki ham haberi veya kaynak metni olduğu gibi yapıştırın; Site, Telegram ve X için öngösterim hazırlayayım:',
      reply_markup: { inline_keyboard: [[{ text: '❌ İptal Et', callback_data: 'cb:draft_cancel' }]] },
    });
  } else if (cmd === '/haber') {
    await ensureNewsTables(env.LIQ_DB);
    await env.LIQ_DB.prepare(
      'INSERT OR REPLACE INTO bot_drafts (chat_id, step, title, content, category, image_file_id, is_breaking, updated_at) VALUES (?, ?, NULL, NULL, ?, NULL, 1, ?)'
    )
      .bind(chatId, 'awaiting_title', 'Son Dakika', Date.now())
      .run();
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: '📝 <b>Yeni Haber / İçerik Oluşturma (1/3)</b>\n\nLütfen haberin <b>başlığını</b> yazıp gönderin:',
      reply_markup: { inline_keyboard: [[{ text: '❌ İptal Et', callback_data: 'cb:draft_cancel' }]] },
    });
  } else if (cmd === '/rehber') {
    const res = await dispatchScheduledBroadcast(env as any, 'edu_spotlight', 'https://kriptonik.com', true);
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      text: res.ok ? '✅ Rastgele rehber/sözlük paylaşımı kanala gönderildi!' : `❌ Hata: ${res.error}`,
      reply_markup: mainMenuKeyboard(),
    });
  } else if (cmd === '/duyuru') {
    const bodyText = rawText.replace(/^\/duyuru(?:@\S+)?\s*/i, '').trim();
    if (!bodyText) {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text: '⚡ <b>Hızlı Haber / Son Dakika:</b>\n<code>/duyuru Başlık | Detay metin</code>\n\nVeya görselli tam içerik için <b>/haber</b> yazabilirsiniz.',
      });
      return Response.json({ ok: true });
    }
    const parts = bodyText.split('|').map((s) => s.trim()).filter(Boolean);
    const title = parts[0].slice(0, 180);
    const content = parts.slice(1).join('\n\n') || title;
    const slug = slugifyTr(title);
    await ensureNewsTables(env.LIQ_DB);
    const ins = await env.LIQ_DB.prepare(
      "INSERT INTO news_articles (slug, title, summary, content, category, image_file_id, image_url, is_breaking, status, created_at) VALUES (?, ?, ?, ?, ?, NULL, NULL, 1, 'published', ?)"
    )
      .bind(slug, title, content.slice(0, 160), content, 'Son Dakika', Date.now())
      .run();
    const id = ins?.meta?.last_row_id;
    const fullUrl = `https://kriptonik.com/haber/${slug}/`;
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: `⚡ <b>Son Dakika Haberi Sitede Yayında!</b>\n\n• Başlık: <b>${escapeHtml(title)}</b>\n• Sayfa: ${fullUrl}`,
      reply_markup: {
        inline_keyboard: [
          [
            { text: '🌐 Haberi Gör', url: fullUrl },
            ...(id ? [{ text: '📢 Kanal + X\'e At', callback_data: `cb:news_push:${id}` }] : []),
          ],
          [{ text: '⬅️ Ana Menü', callback_data: 'cb:menu' }],
        ],
      },
    });
  } else if (cmd === '/duyuru_temizle') {
    await ensureNewsTables(env.LIQ_DB);
    await env.LIQ_DB.prepare('UPDATE news_articles SET is_breaking = 0 WHERE is_breaking = 1').run();
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      text: '🧹 Üst banttaki son dakika uyarıları temizlendi (haber sayfaları arşivde korunur).',
      reply_markup: mainMenuKeyboard(),
    });
  } else {
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: '🎛️ <b>Kriptonik Yönetici Kokpiti</b>\nİşlem seçmek için butonları kullanabilirsiniz:',
      reply_markup: mainMenuKeyboard(),
    });
  }

  return Response.json({ ok: true });
}

export async function setupTelegramAdminBot(env: TelegramAdminEnv): Promise<Response> {
  if (!env.TELEGRAM_BOT_TOKEN) {
    return Response.json({ ok: false, error: 'TELEGRAM_BOT_TOKEN missing' }, { status: 500 });
  }
  const webhookRes = await tgCall(env.TELEGRAM_BOT_TOKEN, 'setWebhook', {
    url: 'https://kriptonik.com/api/telegram-webhook',
    allowed_updates: ['message', 'callback_query'],
  });
  const commandsRes = await tgCall(env.TELEGRAM_BOT_TOKEN, 'setMyCommands', {
    commands: [
      { command: 'menu', description: 'Yönetici kokpitini aç' },
      { command: 'ai', description: 'Ham metni AI ile Site+TG+X haberine çevir' },
      { command: 'otomasyon', description: 'Günlük otomasyon takvimini yönet' },
      { command: 'haber', description: 'Görselli / planlı yeni haber ekle' },
      { command: 'haberler', description: 'Eklenen haberleri yönet' },
      { command: 'duyuru', description: 'Hızlı son dakika haberi gir' },
      { command: 'pano', description: 'Kanal sabit canlı panoyu kur/güncelle' },
      { command: 'ozet', description: 'Canlı piyasa ve likidasyon özeti' },
      { command: 'sistem', description: 'Site ve tüm borsa API sağlık testi' },
      { command: 'purge', description: 'Cloudflare önbelleğini temizle' },
      { command: 'deploy', description: 'Son deploy durumu' },
      { command: 'rehber', description: 'Rastgele rehber/sözlük paylaş' },
      { command: 'mesajlar', description: 'İletişim formundan gelen son mesajlar' },
    ],
  });
  return Response.json({ ok: true, webhookRes, commandsRes });
}
