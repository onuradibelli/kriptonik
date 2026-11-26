import {
  dispatchScheduledBroadcast,
  getBroadcastPayload,
  sendTelegramMessage,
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

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function tgCall(token: string, method: string, body: Record<string, unknown>) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json().catch(() => null);
}

export async function ensureLiveAnnouncementsTable(db: any) {
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS live_announcements (id INTEGER PRIMARY KEY AUTOINCREMENT, tag TEXT NOT NULL, title TEXT NOT NULL, link TEXT NOT NULL, created_at INTEGER NOT NULL)'
    )
    .run();
}

export async function getActiveManualAnnouncements(db: any, limit = 5) {
  try {
    await ensureLiveAnnouncementsTable(db);
    const cutoff = Date.now() - 48 * 3600_000;
    const rows = await db
      .prepare('SELECT id, tag, title, link, created_at FROM live_announcements WHERE created_at >= ? ORDER BY id DESC LIMIT ?')
      .bind(cutoff, limit)
      .all();
    return (rows?.results || []).map((r: any) => ({
      id: r.id,
      tag: String(r.tag || 'SON DAKİKA'),
      title: String(r.title),
      link: String(r.link || '/bulten/'),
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

function mainMenuKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: '🚀 Deploy Durumu', callback_data: 'cb:deploy' },
        { text: '📊 Piyasa Özeti', callback_data: 'cb:ozet' },
      ],
      [
        { text: '📢 Manuel Bülten / Rehber Paylaş', callback_data: 'cb:yayin_menu' },
      ],
      [
        { text: '📩 İletişim Mesajları', callback_data: 'cb:mesajlar' },
        { text: 'ℹ️ Komut Yardımı', callback_data: 'cb:yardim' },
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

async function sendDeploySummary(token: string, chatId: string, env: TelegramAdminEnv) {
  try {
    const row = await env.LIQ_DB.prepare('SELECT ts, status, message FROM deploy_status ORDER BY ts DESC LIMIT 1').first();
    if (!row) {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        text: 'ℹ️ Henüz kayıtlı bir deploy durumu bulunmuyor.',
        reply_markup: mainMenuKeyboard(),
      });
      return;
    }
    const mins = Math.max(0, Math.round((Date.now() - Number(row.ts)) / 60000));
    const icon = row.status === 'success' ? '✅' : '❌';
    const timeStr = new Date(Number(row.ts)).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' });
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: `${icon} <b>Son Deploy Durumu</b>\n• Durum: <b>${escapeHtml(String(row.status).toUpperCase())}</b> (${escapeHtml(String(row.message || '-'))})\n• Zaman: ${escapeHtml(timeStr)} (${mins} dk önce)\n• Site: https://kriptonik.com`,
      disable_web_page_preview: true,
      reply_markup: mainMenuKeyboard(),
    });
  } catch (e: any) {
    await sendTelegramMessage(token, chatId, `Deploy durumu okunamadı: ${e?.message || 'Hata'}`);
  }
}

async function sendMarketSummary(token: string, chatId: string) {
  try {
    const payload = await getBroadcastPayload('morning_cockpit', 'https://kriptonik.com');
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: payload.telegramHtml,
      disable_web_page_preview: true,
      reply_markup: mainMenuKeyboard(),
    });
  } catch (e: any) {
    await sendTelegramMessage(token, chatId, `Piyasa özeti çekilemedi: ${e?.message || 'Hata'}`);
  }
}

async function sendRecentContacts(token: string, chatId: string, env: TelegramAdminEnv) {
  try {
    const rows = await env.LIQ_DB.prepare(
      'SELECT id, created_at, name, email, subject, message FROM contact_messages ORDER BY id DESC LIMIT 5'
    ).all();
    const list = rows?.results || [];
    if (!list.length) {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        text: '📭 İletişim kutusunda henüz mesaj yok.',
        reply_markup: mainMenuKeyboard(),
      });
      return;
    }
    const text = list
      .map(
        (m: any) =>
          `• <b>#${m.id} ${escapeHtml(String(m.name || 'Anonim'))}</b> (${escapeHtml(String(m.email || '-'))})\n  <i>${escapeHtml(String(m.subject || 'Konu yok'))}:</i> ${escapeHtml(String(m.message || '').slice(0, 180))}`
      )
      .join('\n\n');
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: `📩 <b>Son İletişim Mesajları</b>\n\n${text}`,
      reply_markup: mainMenuKeyboard(),
    });
  } catch {
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      text: '📭 İletişim mesajları okunamadı veya tablo henüz boş.',
      reply_markup: mainMenuKeyboard(),
    });
  }
}

export async function handleTelegramWebhook(request: Request, env: TelegramAdminEnv): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }
  const token = env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    return Response.json({ ok: false, error: 'TELEGRAM_BOT_TOKEN missing' }, { status: 500 });
  }

  let update: any = null;
  try {
    update = await request.json();
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  const adminId = String(env.ADMIN_TELEGRAM_CHAT_ID || DEFAULT_ADMIN_ID);

  // 1) Callback button press
  if (update?.callback_query) {
    const cq = update.callback_query;
    const fromId = String(cq.from?.id || '');
    const chatId = String(cq.message?.chat?.id || fromId);
    await tgCall(token, 'answerCallbackQuery', { callback_query_id: cq.id });

    if (fromId !== adminId && chatId !== adminId) {
      return Response.json({ ok: true, ignored: 'unauthorized' });
    }

    const data = String(cq.data || '');
    if (data === 'cb:menu') {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text: '🎛️ <b>Kriptonik Yönetici Kokpiti</b>\nAşağıdaki butonlardan işlem seçebilirsiniz:',
        reply_markup: mainMenuKeyboard(),
      });
    } else if (data === 'cb:deploy') {
      await sendDeploySummary(token, chatId, env);
    } else if (data === 'cb:ozet') {
      await sendMarketSummary(token, chatId);
    } else if (data === 'cb:mesajlar') {
      await sendRecentContacts(token, chatId, env);
    } else if (data === 'cb:yayin_menu') {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text: '📢 <b>Manuel Bülten &amp; İçerik Paylaşımı</b>\nSeçtiğiniz başlık anında kanala (ve bağlıysa X hesabına) gönderilir:',
        reply_markup: broadcastMenuKeyboard(),
      });
    } else if (data === 'cb:yardim') {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text: [
          'ℹ️ <b>Kullanılabilir Komutlar</b>',
          '• /menu — Yönetici buton menüsünü açar',
          '• /deploy — Son deploy ve canlılık durumunu gösterir',
          '• /ozet — Canlı piyasa, ETF ve likidasyon özetini çeker',
          '• /duyuru <i>Metin</i> — Siteye 0 saniyede Son Dakika duyurusu ekler',
          '• /duyuru_temizle — Manuel son dakika duyurularını temizler',
          '• /rehber — Rastgele bir rehber veya sözlük içeriği paylaşır',
          '• /mesajlar — Siteden gelen son iletişim mesajlarını gösterir',
        ].join('\n'),
        reply_markup: mainMenuKeyboard(),
      });
    } else if (data.startsWith('cb:run:')) {
      const jobKey = data.slice('cb:run:'.length) as BroadcastJobKey;
      await tgCall(token, 'sendMessage', { chat_id: chatId, text: `⏳ ${JOB_LABELS[jobKey] || jobKey} hazırlanıyor ve gönderiliyor...` });
      const res = await dispatchScheduledBroadcast(env as any, jobKey, 'https://kriptonik.com', true);
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text: res.ok
          ? `✅ <b>${escapeHtml(JOB_LABELS[jobKey] || jobKey)}</b> başarıyla yayınlandı!`
          : `❌ Gönderim hatası: ${escapeHtml(String(res.error || 'Bilinmeyen hata'))}`,
        reply_markup: mainMenuKeyboard(),
      });
    } else if (data.startsWith('cb:push_news:')) {
      const id = Number(data.slice('cb:push_news:'.length));
      await ensureLiveAnnouncementsTable(env.LIQ_DB);
      const row = await env.LIQ_DB.prepare('SELECT title, link FROM live_announcements WHERE id = ?').bind(id).first();
      if (row && env.TELEGRAM_CHAT_ID) {
        await sendTelegramMessage(
          token,
          env.TELEGRAM_CHAT_ID,
          `🚨 <b>SON DAKİKA · Kriptonik</b>\n\n${escapeHtml(String(row.title))}\n\n🔗 https://kriptonik.com${String(row.link || '/bulten/')}`
        );
        await tgCall(token, 'sendMessage', { chat_id: chatId, text: '✅ Son dakika duyurusu kanala da gönderildi!' });
      }
    }
    return Response.json({ ok: true });
  }

  // 2) Text commands
  const msg = update?.message;
  if (!msg || !msg.text) return Response.json({ ok: true });

  const chatId = String(msg.chat?.id || '');
  const fromId = String(msg.from?.id || '');
  if (fromId !== adminId && chatId !== adminId) {
    return Response.json({ ok: true, ignored: 'unauthorized' });
  }

  const text = String(msg.text).trim();
  const cmd = text.split(/\s+/)[0].toLowerCase().split('@')[0];

  if (cmd === '/start' || cmd === '/menu') {
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: '🎛️ <b>Kriptonik Yönetici Kokpitine Hoş Geldiniz</b>\nBuradan deploy durumunu izleyebilir, tek tıkla bülten/rehber paylaşabilir veya siteye anlık Son Dakika duyurusu girebilirsiniz:',
      reply_markup: mainMenuKeyboard(),
    });
  } else if (cmd === '/deploy') {
    await sendDeploySummary(token, chatId, env);
  } else if (cmd === '/ozet') {
    await sendMarketSummary(token, chatId);
  } else if (cmd === '/mesajlar') {
    await sendRecentContacts(token, chatId, env);
  } else if (cmd === '/rehber') {
    const res = await dispatchScheduledBroadcast(env as any, 'edu_spotlight', 'https://kriptonik.com', true);
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      text: res.ok ? '✅ Rastgele rehber/sözlük paylaşımı kanala gönderildi!' : `❌ Hata: ${res.error}`,
      reply_markup: mainMenuKeyboard(),
    });
  } else if (cmd === '/duyuru') {
    const bodyText = text.replace(/^\/duyuru(?:@\S+)?\s*/i, '').trim();
    if (!bodyText) {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text: '⚡ Kullanım: <code>/duyuru Bitcoin 100.000$ seviyesini test ediyor...</code>\nYazdığınız metin anında sitedeki canlı akış bandında görünür.',
      });
      return Response.json({ ok: true });
    }
    await ensureLiveAnnouncementsTable(env.LIQ_DB);
    const ins = await env.LIQ_DB.prepare(
      'INSERT INTO live_announcements (tag, title, link, created_at) VALUES (?, ?, ?, ?)'
    )
      .bind('SON DAKİKA', bodyText.slice(0, 240), '/bulten/', Date.now())
      .run();
    const insertedId = ins?.meta?.last_row_id;
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: `⚡ <b>Canlı Duyuru Siteye Eklendi (0 sn)!</b>\n\n"${escapeHtml(bodyText.slice(0, 240))}"`,
      reply_markup: {
        inline_keyboard: [
          ...(insertedId ? [[{ text: '📢 Kanala da Gönder', callback_data: `cb:push_news:${insertedId}` }]] : []),
          [{ text: '⬅️ Ana Menü', callback_data: 'cb:menu' }],
        ],
      },
    });
  } else if (cmd === '/duyuru_temizle') {
    await ensureLiveAnnouncementsTable(env.LIQ_DB);
    await env.LIQ_DB.prepare('DELETE FROM live_announcements').run();
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      text: '🧹 Manuel son dakika duyuruları temizlendi.',
      reply_markup: mainMenuKeyboard(),
    });
  } else if (cmd === '/yardim' || cmd === '/help') {
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: 'Komutlar: /menu · /deploy · /ozet · /duyuru · /duyuru_temizle · /rehber · /mesajlar',
      reply_markup: mainMenuKeyboard(),
    });
  } else {
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: 'Yönetici menüsü için butonları kullanabilirsiniz:',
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
      { command: 'deploy', description: 'Son deploy ve canlılık durumu' },
      { command: 'ozet', description: 'Canlı piyasa ve likidasyon özeti' },
      { command: 'duyuru', description: 'Siteye anlık son dakika duyurusu gir' },
      { command: 'duyuru_temizle', description: 'Manuel duyuruları temizle' },
      { command: 'rehber', description: 'Rastgele rehber/sözlük paylaş' },
      { command: 'mesajlar', description: 'İletişim formundan gelen son mesajlar' },
    ],
  });
  return Response.json({ ok: true, webhookRes, commandsRes });
}
