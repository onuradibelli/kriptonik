import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const ROOT = process.cwd();
const GUIDES_DIR = path.join(ROOT, 'content', 'guides');
const OUT_DIR = path.join(ROOT, 'public', 'rehber-gorseller');

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapTitle(title, maxCharsPerLine = 26, maxLines = 4) {
  const words = title.trim().split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) {
        // append remaining words if needed, truncate cleanly if huge
        continue;
      }
    }
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) {
    const trimmed = lines.slice(0, maxLines);
    trimmed[maxLines - 1] = trimmed[maxLines - 1].slice(0, Math.max(0, maxCharsPerLine - 3)) + '...';
    return trimmed;
  }
  return lines;
}

function getCategoryArtwork(category, accent) {
  const cat = category.toLowerCase();
  if (cat.includes('analiz') || cat.includes('piyasa verileri') || cat.includes('döngü')) {
    return `
      <g transform="translate(700, 145)">
        <rect x="0" y="0" width="430" height="320" rx="20" fill="#0B1628" stroke="#1E3A5F" stroke-width="1.5"/>
        <line x1="28" y1="70" x2="402" y2="70" stroke="#142847" stroke-width="1"/>
        <line x1="28" y1="140" x2="402" y2="140" stroke="#142847" stroke-width="1"/>
        <line x1="28" y1="210" x2="402" y2="210" stroke="#142847" stroke-width="1"/>
        <line x1="28" y1="270" x2="402" y2="270" stroke="#142847" stroke-width="1"/>
        <!-- Candlesticks -->
        <line x1="70" y1="165" x2="70" y2="245" stroke="#00E699" stroke-width="2.5"/>
        <rect x="59" y="185" width="22" height="42" rx="3" fill="#00E699"/>
        <line x1="120" y1="145" x2="120" y2="225" stroke="#00E699" stroke-width="2.5"/>
        <rect x="109" y="162" width="22" height="46" rx="3" fill="#00E699"/>
        <line x1="170" y1="150" x2="170" y2="215" stroke="#FF4D6A" stroke-width="2.5"/>
        <rect x="159" y="164" width="22" height="36" rx="3" fill="#FF4D6A"/>
        <line x1="220" y1="120" x2="220" y2="195" stroke="#00E699" stroke-width="2.5"/>
        <rect x="209" y="138" width="22" height="42" rx="3" fill="#00E699"/>
        <line x1="270" y1="88" x2="270" y2="160" stroke="#00E699" stroke-width="2.5"/>
        <rect x="259" y="102" width="22" height="44" rx="3" fill="#00E699"/>
        <line x1="320" y1="95" x2="320" y2="155" stroke="#FF4D6A" stroke-width="2.5"/>
        <rect x="309" y="110" width="22" height="28" rx="3" fill="#FF4D6A"/>
        <line x1="370" y1="55" x2="370" y2="132" stroke="#00D4FF" stroke-width="2.5"/>
        <rect x="359" y="72" width="22" height="44" rx="3" fill="#00D4FF"/>
        <path d="M55 215 Q 140 185, 220 155 T 375 88" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round" opacity="0.9"/>
        <circle cx="375" cy="88" r="7" fill="#00D4FF"/>
        <circle cx="375" cy="88" r="15" fill="#00D4FF" opacity="0.22"/>
      </g>`;
  }
  if (cat.includes('güvenlik') || cat.includes('cüzdan') || cat.includes('mevzuat')) {
    return `
      <g transform="translate(730, 130)">
        <circle cx="195" cy="175" r="150" fill="${accent}" opacity="0.08"/>
        <circle cx="195" cy="175" r="112" fill="none" stroke="#1E3A5F" stroke-width="1.5" stroke-dasharray="6 6"/>
        <path d="M195 45 L305 92 V176 C305 248 258 302 195 325 C132 302 85 248 85 176 V92 Z" fill="#0D1B32" stroke="${accent}" stroke-width="3"/>
        <path d="M195 72 L278 108 V174 C278 231 241 275 195 295 C149 275 112 231 112 174 V108 Z" fill="#102544" stroke="#1E4B7A" stroke-width="1.5"/>
        <rect x="163" y="165" width="64" height="52" rx="10" fill="${accent}" opacity="0.2" stroke="${accent}" stroke-width="2.5"/>
        <path d="M175 165 V147 C175 135 184 127 195 127 C206 127 215 135 215 147 V165" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>
        <circle cx="195" cy="189" r="6" fill="#FFFFFF"/>
        <line x1="195" y1="194" x2="195" y2="205" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
      </g>`;
  }
  if (cat.includes('türev') || cat.includes('risk') || cat.includes('kur')) {
    return `
      <g transform="translate(705, 145)">
        <rect x="0" y="0" width="420" height="320" rx="20" fill="#0B1628" stroke="#1E3A5F" stroke-width="1.5"/>
        <!-- Orderbook & Leverage bars -->
        <rect x="32" y="42" width="160" height="18" rx="4" fill="#00E699" opacity="0.25"/>
        <rect x="32" y="42" width="118" height="18" rx="4" fill="#00E699"/>
        <rect x="32" y="74" width="160" height="18" rx="4" fill="#00E699" opacity="0.25"/>
        <rect x="32" y="74" width="90" height="18" rx="4" fill="#00E699" opacity="0.85"/>
        <rect x="32" y="106" width="160" height="18" rx="4" fill="#00E699" opacity="0.25"/>
        <rect x="32" y="106" width="64" height="18" rx="4" fill="#00E699" opacity="0.7"/>
        <rect x="228" y="42" width="160" height="18" rx="4" fill="#FF4D6A" opacity="0.25"/>
        <rect x="278" y="42" width="110" height="18" rx="4" fill="#FF4D6A"/>
        <rect x="228" y="74" width="160" height="18" rx="4" fill="#FF4D6A" opacity="0.25"/>
        <rect x="304" y="74" width="84" height="18" rx="4" fill="#FF4D6A" opacity="0.85"/>
        <rect x="228" y="106" width="160" height="18" rx="4" fill="#FF4D6A" opacity="0.25"/>
        <rect x="330" y="106" width="58" height="18" rx="4" fill="#FF4D6A" opacity="0.7"/>
        <!-- Gauge arc -->
        <path d="M95 270 A 115 115 0 0 1 325 270" fill="none" stroke="#173154" stroke-width="18" stroke-linecap="round"/>
        <path d="M95 270 A 115 115 0 0 1 255 164" fill="none" stroke="${accent}" stroke-width="18" stroke-linecap="round"/>
        <circle cx="210" cy="270" r="12" fill="#FFFFFF"/>
        <line x1="210" y1="270" x2="262" y2="188" stroke="#00D4FF" stroke-width="4" stroke-linecap="round"/>
      </g>`;
  }
  if (cat.includes('tokenomics') || cat.includes('defi')) {
    return `
      <g transform="translate(725, 140)">
        <circle cx="195" cy="165" r="130" fill="none" stroke="#162D4D" stroke-width="28"/>
        <circle cx="195" cy="165" r="130" fill="none" stroke="#2962FF" stroke-width="28" stroke-dasharray="310 520" stroke-dashoffset="0"/>
        <circle cx="195" cy="165" r="130" fill="none" stroke="#00D4FF" stroke-width="28" stroke-dasharray="190 640" stroke-dashoffset="-325"/>
        <circle cx="195" cy="165" r="130" fill="none" stroke="#00E699" stroke-width="28" stroke-dasharray="140 690" stroke-dashoffset="-530"/>
        <circle cx="195" cy="165" r="68" fill="#0B1628" stroke="#1E3A5F" stroke-width="2"/>
        <polygon points="195,126 226,144 226,186 195,204 164,186 164,144" fill="none" stroke="#00D4FF" stroke-width="3"/>
        <circle cx="195" cy="165" r="10" fill="#FFFFFF"/>
      </g>`;
  }
  // Default: Temeller / Teknoloji (isometric blocks & nodes)
  return `
    <g transform="translate(705, 140)">
      <line x1="90" y1="220" x2="210" y2="155" stroke="${accent}" stroke-width="3" opacity="0.7"/>
      <line x1="210" y1="155" x2="335" y2="95" stroke="#00D4FF" stroke-width="3" opacity="0.7"/>
      <line x1="210" y1="155" x2="285" y2="255" stroke="#00E699" stroke-width="2.5" opacity="0.6"/>
      <!-- Block 1 -->
      <g transform="translate(45, 180)">
        <polygon points="45,0 90,24 45,48 0,24" fill="#17386B" stroke="#00D4FF" stroke-width="2"/>
        <polygon points="0,24 45,48 45,96 0,72" fill="#0D2242" stroke="#1E4B7A" stroke-width="1.5"/>
        <polygon points="90,24 45,48 45,96 90,72" fill="#112C54" stroke="#1E4B7A" stroke-width="1.5"/>
      </g>
      <!-- Block 2 (Center) -->
      <g transform="translate(165, 110)">
        <polygon points="45,0 90,24 45,48 0,24" fill="#2962FF" stroke="#70D6FF" stroke-width="2.5"/>
        <polygon points="0,24 45,48 45,96 0,72" fill="#133378" stroke="#2962FF" stroke-width="1.5"/>
        <polygon points="90,24 45,48 45,96 90,72" fill="#1A44A3" stroke="#2962FF" stroke-width="1.5"/>
      </g>
      <!-- Block 3 -->
      <g transform="translate(290, 48)">
        <polygon points="45,0 90,24 45,48 0,24" fill="#17386B" stroke="#00D4FF" stroke-width="2"/>
        <polygon points="0,24 45,48 45,96 0,72" fill="#0D2242" stroke="#1E4B7A" stroke-width="1.5"/>
        <polygon points="90,24 45,48 45,96 90,72" fill="#112C54" stroke="#1E4B7A" stroke-width="1.5"/>
      </g>
      <!-- Node 4 -->
      <circle cx="285" cy="255" r="24" fill="#0D2242" stroke="#00E699" stroke-width="2.5"/>
      <circle cx="285" cy="255" r="9" fill="#00E699"/>
    </g>`;
}

function buildSvg(guide) {
  const titleLines = wrapTitle(guide.title, 26, 4);
  const hash = crypto.createHash('sha1').update(guide.slug).digest('hex').slice(0, 8).toUpperCase();
  const catUpper = escapeXml(guide.category.toLocaleUpperCase('tr-TR'));
  const readMeta = `${guide.readMinutes || 4} DK OKUMA / KAYNAKLI REHBER`;

  const titleSize = titleLines.length >= 4 ? 40 : 44;
  const lineHeight = titleLines.length >= 4 ? 50 : 56;
  const startY = titleLines.length <= 2 ? 255 : titleLines.length === 3 ? 235 : 220;

  const titleSvg = titleLines
    .map(
      (line, idx) =>
        `<text x="56" y="${startY + idx * lineHeight}" fill="#FFFFFF" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="${titleSize}" font-weight="800" letter-spacing="-0.8">${escapeXml(line)}</text>`
    )
    .join('\n');

  const artwork = getCategoryArtwork(guide.category, '#2962FF');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#070C16"/>
      <stop offset="55%" stop-color="#0A1426"/>
      <stop offset="100%" stop-color="#0C1B36"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.78" cy="0.48" r="0.48">
      <stop offset="0%" stop-color="#2962FF" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#070C16" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#14233C" stroke-width="0.7" opacity="0.5"/>
    </pattern>
  </defs>

  <!-- Background -->
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>

  <!-- Right artwork -->
  ${artwork}

  <!-- Subtle diagonal watermark -->
  <g transform="rotate(-21 600 315)" opacity="0.065">
    <text x="120" y="140" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="22" font-weight="700" letter-spacing="3">KRİPTONİK · kriptonik.com</text>
    <text x="520" y="250" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="22" font-weight="700" letter-spacing="3">KRİPTONİK · kriptonik.com</text>
    <text x="200" y="380" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="22" font-weight="700" letter-spacing="3">KRİPTONİK · kriptonik.com</text>
    <text x="640" y="490" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="22" font-weight="700" letter-spacing="3">KRİPTONİK · kriptonik.com</text>
  </g>

  <!-- Top Header & Kriptonik Logo -->
  <g transform="translate(56, 52)">
    <!-- 3-column geometric K mark -->
    <rect x="0" y="0" width="11" height="11" rx="2" fill="#FFFFFF"/>
    <rect x="0" y="14" width="11" height="11" rx="2" fill="#00D4FF"/>
    <rect x="0" y="28" width="11" height="11" rx="2" fill="#FFFFFF"/>
    <rect x="14" y="14" width="11" height="11" rx="2" fill="#2962FF"/>
    <rect x="28" y="0" width="11" height="11" rx="2" fill="#FFFFFF"/>
    <rect x="28" y="28" width="11" height="11" rx="2" fill="#FFFFFF"/>
    <text x="54" y="28" fill="#FFFFFF" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="27" font-weight="800" letter-spacing="3.5">KRİPTONİK</text>
  </g>
  <line x1="56" y1="122" x2="1144" y2="122" stroke="#1B2E4B" stroke-width="1"/>

  <!-- Category -->
  <text x="56" y="176" fill="#00D4FF" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="16" font-weight="800" letter-spacing="1.6">${catUpper}</text>

  <!-- Title -->
  ${titleSvg}

  <!-- Read meta -->
  <text x="56" y="512" fill="#9FB2CE" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="15" font-weight="700" letter-spacing="1.2">${escapeXml(readMeta)}</text>

  <!-- Footer -->
  <line x1="56" y1="544" x2="1144" y2="544" stroke="#1B2E4B" stroke-width="1"/>
  <text x="56" y="582" fill="#CBD5E1" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="19" font-weight="700">kriptonik.com</text>
  <text x="1144" y="562" text-anchor="end" fill="#64748B" font-family="system-ui, sans-serif" font-size="12" font-weight="600">© 2026 KRİPTONİK / ${hash}</text>
  <text x="1144" y="586" text-anchor="end" fill="#8FA3BF" font-family="system-ui, sans-serif" font-size="13" font-weight="700" letter-spacing="0.6">BİLGİLENDİRME · YATIRIM TAVSİYESİ DEĞİLDİR</text>
</svg>`;
}

async function run() {
  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });
  const files = fs.readdirSync(GUIDES_DIR).filter((f) => f.endsWith('.json'));
  let generated = 0;

  for (const file of files) {
    const guide = JSON.parse(fs.readFileSync(path.join(GUIDES_DIR, file), 'utf-8'));
    if (guide.status === 'draft') continue;
    const socialPath = path.join(OUT_DIR, `${guide.slug}-sosyal-v2.png`);
    const kapakPath = path.join(OUT_DIR, `${guide.slug}-kapak-v2.webp`);
    const kucukPath = path.join(OUT_DIR, `${guide.slug}-kucuk-v2.webp`);

    if (fs.existsSync(socialPath) && fs.existsSync(kapakPath) && fs.existsSync(kucukPath)) {
      continue;
    }

    const svg = Buffer.from(buildSvg(guide));
    const pngBuf = await sharp(svg).png({ compressionLevel: 9 }).toBuffer();
    await fs.promises.writeFile(socialPath, pngBuf);
    await sharp(pngBuf).webp({ quality: 88 }).toFile(kapakPath);
    await sharp(pngBuf).resize(600, 315).webp({ quality: 84 }).toFile(kucukPath);
    generated++;
  }
  console.log(`Generated v2 image sets for ${generated} guides.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
