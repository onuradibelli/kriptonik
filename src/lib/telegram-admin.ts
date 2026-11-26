import {
  dispatchScheduledBroadcast,
  getBroadcastPayload,
  sendTelegramMessage,
  sendTelegramPhoto,
  type BroadcastJobKey,
} from './broadcast.ts';

export interface TelegramAdminEnv {
  LIQ_DB: any;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
  ADMIN_TELEGRAM_CHAT_ID?: string;
  BROADCAST_SECRET?: string;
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

export async function ensureBroadcastSettingsTable(db: any) {
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS broadcast_settings (job_key TEXT PRIMARY KEY, enabled INTEGER DEFAULT 1, updated_at INTEGER)'
    )
    .run();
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

/** Yeni mesaj spam'i yerine mevcut mesajı yerinde günceller; edit başarısızsa yeni mesaj atar. */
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
        created_at INTEGER NOT NULL
      )`
    )
    .run();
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
        updated_at INTEGER NOT NULL
      )`
    )
    .run();
}

export async function getNewsArticleBySlug(db: any, slug: string) {
  try {
    await ensureNewsTables(db);
    return await db
      .prepare('SELECT id, slug, title, summary, content, category, image_file_id, image_url, is_breaking, created_at FROM news_articles WHERE slug = ? LIMIT 1')
      .bind(slug)
      .first();
  } catch {
    return null;
  }
}

export async function getNewsList(db: any, limit = 30) {
  try {
    await ensureNewsTables(db);
    const rows = await db
      .prepare('SELECT id, slug, title, summary, category, image_url, is_breaking, created_at FROM news_articles ORDER BY id DESC LIMIT ?')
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
      .prepare('SELECT id, slug, title, category, created_at FROM news_articles WHERE is_breaking = 1 AND created_at >= ? ORDER BY id DESC LIMIT ?')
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

export function mainMenuKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: '📰 Yeni Haber / İçerik', callback_data: 'cb:news_new' },
        { text: '🗂️ Haberleri Yönet', callback_data: 'cb:haberler' },
      ],
      [
        { text: '⏰ Otomasyonlar', callback_data: 'cb:otomasyon' },
        { text: '📢 Manuel Paylaş', callback_data: 'cb:yayin_menu' },
      ],
      [
        { text: '📊 Canlı Piyasa Özeti', callback_data: 'cb:ozet' },
        { text: '🌐 Sistem & API Sağlığı', callback_data: 'cb:sistem' },
      ],
      [
        { text: '🚀 Deploy Durumu', callback_data: 'cb:deploy' },
        { text: '📩 İletişim Kutusu', callback_data: 'cb:mesajlar' },
      ],
      [{ text: '🌐 Siteye Git', url: 'https://kriptonik.com/haber/' }],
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

async function sendAutomationsPanel(token: string, chatId: string, env: TelegramAdminEnv, messageId?: number) {
  const now = new Date();
  const todayUtc = now.toISOString().slice(0, 10);
  const states = await getAutomationStates(env.LIQ_DB);
  const edu = getTodayEduSchedule(todayUtc);

  const sentMap: Record<string, number> = {};
  try {
    const rows = await env.LIQ_DB.prepare(
      'SELECT day, sent_at FROM broadcast_history WHERE day = ? OR day LIKE ?'
    )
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

  // 7. Rastgele Edu Spotlight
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
  const items = await getNewsList(env.LIQ_DB, 6);
  const rows: any[] = [[{ text: '➕ Yeni Haber / İçerik Oluştur', callback_data: 'cb:news_new' }]];

  if (!items.length) {
    await sendOrEdit(
      token,
      chatId,
      messageId,
      '📰 <b>Haber &amp; Son Dakika Yönetimi</b>\n\nHenüz eklenmiş bir haber makalesi yok. "Yeni Haber Oluştur" butonuna basarak başlık, içerik ve görsel ekleyebilirsiniz.',
      { inline_keyboard: [...rows, [{ text: '⬅️ Ana Menü', callback_data: 'cb:menu' }]] }
    );
    return;
  }

  const lines = items.map((item: any, idx: number) => {
    const brk = item.is_breaking ? '🚨' : '📄';
    const dt = new Date(Number(item.created_at)).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Istanbul',
    });
    rows.push([
      { text: `${item.is_breaking ? '🚨 Son Dakika Kapat' : '🚨 Son Dakika Yap'} #${idx + 1}`, callback_data: `cb:news_brk:${item.id}` },
      { text: `📢 Kanal #${idx + 1}`, callback_data: `cb:news_push:${item.id}` },
      { text: `🗑️ #${idx + 1}`, callback_data: `cb:news_del:${item.id}` },
    ]);
    return `${idx + 1}. ${brk} <a href="https://kriptonik.com/haber/${item.slug}/"><b>${escapeHtml(item.title)}</b></a>\n   <i>${escapeHtml(item.category)} · ${dt}</i>`;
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
  const imgLabel = draft.image_file_id ? '🖼️ Görsel eklendi' : '📝 Görselsiz';
  const kb = {
    inline_keyboard: [
      [{ text: `🚨 Son Dakika Bandı: ${draft.is_breaking ? 'AÇIK' : 'KAPALI'}`, callback_data: 'cb:draft_toggle_brk' }],
      [
        { text: '✅ Sitede Yayınla', callback_data: 'cb:draft_pub:site' },
        { text: '📢 Yayınla + Kanala At', callback_data: 'cb:draft_pub:both' },
      ],
      [{ text: '❌ Taslağı İptal Et', callback_data: 'cb:draft_cancel' }],
    ],
  };
  const previewText = [
    `📝 <b>Haber Önizleme</b>`,
    ``,
    `<b>Başlık:</b> ${escapeHtml(draft.title || '')}`,
    `<b>Kategori:</b> ${escapeHtml(draft.category || 'Son Dakika')}`,
    `<b>Görsel:</b> ${imgLabel}`,
    `<b>Üst Bant:</b> ${brkLabel}`,
    ``,
    `<b>İçerik Özeti:</b>`,
    escapeHtml(String(draft.content || '').slice(0, 400)) + (String(draft.content || '').length > 400 ? '...' : ''),
  ].join('\n');
  await sendOrEdit(token, chatId, messageId, previewText, kb);
}

async function publishDraft(
  token: string,
  chatId: string,
  env: TelegramAdminEnv,
  alsoChannel: boolean,
  messageId?: number
) {
  await ensureNewsTables(env.LIQ_DB);
  const draft = await env.LIQ_DB.prepare('SELECT * FROM bot_drafts WHERE chat_id = ?').bind(chatId).first();
  if (!draft || !draft.title || !draft.content) {
    await sendOrEdit(token, chatId, messageId, '⚠️ Yayınlanacak aktif taslak bulunamadı.', mainMenuKeyboard());
    return;
  }

  const slug = slugifyTr(String(draft.title));
  const summary = String(draft.content).replace(/\s+/g, ' ').slice(0, 160);
  const imageUrl = draft.image_file_id ? `/api/haber-gorsel?id=${encodeURIComponent(String(draft.image_file_id))}` : null;

  await env.LIQ_DB.prepare(
    'INSERT INTO news_articles (slug, title, summary, content, category, image_file_id, image_url, is_breaking, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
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
      Date.now()
    )
    .run();

  await env.LIQ_DB.prepare('DELETE FROM bot_drafts WHERE chat_id = ?').bind(chatId).run();

  const fullUrl = `https://kriptonik.com/haber/${slug}/`;
  if (alsoChannel && env.TELEGRAM_CHAT_ID) {
    const channelCaption = [
      `🚨 <b>${escapeHtml(String(draft.category || 'SON DAKİKA').toLocaleUpperCase('tr-TR'))} · Kriptonik</b>`,
      ``,
      `<b>${escapeHtml(String(draft.title))}</b>`,
      ``,
      escapeHtml(String(draft.content).slice(0, 500)) + (String(draft.content).length > 500 ? '...' : ''),
      ``,
      `🔗 Haberin Tamamı: ${fullUrl}`,
    ].join('\n');

    if (imageUrl) {
      await sendTelegramPhoto(token, env.TELEGRAM_CHAT_ID, `https://kriptonik.com${imageUrl}`, channelCaption);
    } else {
      await sendTelegramMessage(token, env.TELEGRAM_CHAT_ID, channelCaption);
    }
  }

  await sendOrEdit(
    token,
    chatId,
    messageId,
    `✅ <b>Haber Başarıyla Yayınlandı!</b>\n\n• Başlık: <b>${escapeHtml(String(draft.title))}</b>\n• URL: ${fullUrl}\n${alsoChannel ? '• 📢 Telegram kanalına da gönderildi.' : ''}`,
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

  // 1) Callback queries (inline button taps -> in-place editMessageText!)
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
        '🎛️ <b>Kriptonik Yönetici Kokpiti</b>\nTüm site verilerini, haberleri ve otomatik yayınları buradan tek dokunuşla yönetebilirsiniz:',
        mainMenuKeyboard()
      );
    } else if (data === 'cb:deploy') {
      await sendDeploySummary(token, chatId, env, msgId);
    } else if (data === 'cb:ozet') {
      await sendMarketSummary(token, chatId, msgId);
    } else if (data === 'cb:sistem') {
      await sendSystemHealth(token, chatId, msgId);
    } else if (data === 'cb:otomasyon') {
      await sendAutomationsPanel(token, chatId, env, msgId);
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
      const allKeys = [...FIXED_SCHEDULES.map((s) => s.key), 'edu_spotlight'] as BroadcastJobKey[];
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
        const payload = await getBroadcastPayload(jobKey, 'https://kriptonik.com');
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
    } else if (data === 'cb:mesajlar') {
      await sendRecentContacts(token, chatId, env, msgId);
    } else if (data === 'cb:haberler') {
      await sendNewsManager(token, chatId, env, msgId);
    } else if (data === 'cb:yayin_menu') {
      await sendOrEdit(
        token,
        chatId,
        msgId,
        '📢 <b>Manuel Bülten &amp; Rehber Paylaşımı</b>\nSeçtiğiniz içerik anında Telegram kanalına ve X hesabına gönderilir:',
        broadcastMenuKeyboard()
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
    } else if (data === 'cb:draft_pub:site' || data === 'cb:draft_pub:both') {
      await publishDraft(token, chatId, env, data === 'cb:draft_pub:both', msgId);
    } else if (data === 'cb:draft_cancel') {
      await ensureNewsTables(env.LIQ_DB);
      await env.LIQ_DB.prepare('DELETE FROM bot_drafts WHERE chat_id = ?').bind(chatId).run();
      await sendOrEdit(token, chatId, msgId, '❌ Haber taslağı iptal edildi.', mainMenuKeyboard());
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
      const row = await env.LIQ_DB.prepare('SELECT slug, title, content, category, image_url FROM news_articles WHERE id = ?').bind(id).first();
      if (row && env.TELEGRAM_CHAT_ID) {
        const fullUrl = `https://kriptonik.com/haber/${row.slug}/`;
        const caption = `🚨 <b>${escapeHtml(String(row.category || 'SON DAKİKA').toLocaleUpperCase('tr-TR'))} · Kriptonik</b>\n\n<b>${escapeHtml(String(row.title))}</b>\n\n${escapeHtml(String(row.content).slice(0, 450))}\n\n🔗 ${fullUrl}`;
        if (row.image_url) {
          await sendTelegramPhoto(token, env.TELEGRAM_CHAT_ID, `https://kriptonik.com${row.image_url}`, caption);
        } else {
          await sendTelegramMessage(token, env.TELEGRAM_CHAT_ID, caption);
        }
        await tgCall(token, 'sendMessage', { chat_id: chatId, text: '✅ Haber kanala gönderildi!' });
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

  // 2) Messages (Text commands + Photo/Text wizard steps)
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

  // Check active draft wizard if NOT a slash command
  if (!isCommand) {
    await ensureNewsTables(env.LIQ_DB);
    const draft = await env.LIQ_DB.prepare('SELECT * FROM bot_drafts WHERE chat_id = ?').bind(chatId).first();
    if (draft) {
      if (draft.step === 'awaiting_title' && rawText) {
        await env.LIQ_DB.prepare('UPDATE bot_drafts SET step = ?, title = ?, updated_at = ? WHERE chat_id = ?')
          .bind('awaiting_content', rawText.slice(0, 180), Date.now(), chatId)
          .run();
        await tgCall(token, 'sendMessage', {
          chat_id: chatId,
          parse_mode: 'HTML',
          text: `📝 <b>Yeni Haber Oluşturma (2/3)</b>\n\n✅ Başlık kaydedildi: <b>${escapeHtml(rawText.slice(0, 180))}</b>\n\nŞimdi haberin <b>detay içeriğini</b> yazıp gönderin (birden fazla paragraf yazabilirsiniz):`,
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
      text: '🎛️ <b>Kriptonik Yönetici Kokpiti</b>\nTüm site verilerini, haberleri ve otomatik yayınları buradan tek dokunuşla yönetebilirsiniz:',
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
  } else if (cmd === '/mesajlar') {
    await sendRecentContacts(token, chatId, env);
  } else if (cmd === '/haberler') {
    await sendNewsManager(token, chatId, env);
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
      'INSERT INTO news_articles (slug, title, summary, content, category, image_file_id, image_url, is_breaking, created_at) VALUES (?, ?, ?, ?, ?, NULL, NULL, 1, ?)'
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
            ...(id ? [{ text: '📢 Kanala da At', callback_data: `cb:news_push:${id}` }] : []),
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
      { command: 'otomasyon', description: 'Günlük otomasyon takvimini yönet' },
      { command: 'haber', description: 'Görselli yeni haber / içerik ekle' },
      { command: 'haberler', description: 'Eklenen haberleri yönet' },
      { command: 'duyuru', description: 'Hızlı son dakika haberi gir' },
      { command: 'ozet', description: 'Canlı piyasa ve likidasyon özeti' },
      { command: 'sistem', description: 'Site ve tüm borsa API sağlık testi' },
      { command: 'deploy', description: 'Son deploy durumu' },
      { command: 'rehber', description: 'Rastgele rehber/sözlük paylaş' },
      { command: 'mesajlar', description: 'İletişim formundan gelen son mesajlar' },
    ],
  });
  return Response.json({ ok: true, webhookRes, commandsRes });
}
