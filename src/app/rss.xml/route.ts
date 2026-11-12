import { GUIDES } from '../../lib/guides';
import { SITE_URL } from '../../lib/site-url';

export const dynamic = 'force-static';
const xmlEscape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
export async function GET() {
  const items = [...GUIDES].sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || '')).map((g) => `
    <item>
      <title>${xmlEscape(g.title)}</title>
      <link>${SITE_URL}/rehber/${g.slug}/</link>
      <description>${xmlEscape(g.description)}</description>
      <category>${xmlEscape(g.category)}</category>
      <guid isPermaLink="true">${SITE_URL}/rehber/${g.slug}/</guid>
      ${g.publishedAt ? `<pubDate>${new Date(g.publishedAt).toUTCString()}</pubDate>` : ''}
      ${g.hero ? `<media:content url="${SITE_URL}${xmlEscape(g.hero)}" medium="image" type="image/webp" width="1200" height="630"/>` : ''}
    </item>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Kriptonik Rehberleri</title>
    <link>${SITE_URL}/rehber/</link>
    <description>Kripto kavramları, piyasa verileri ve cüzdan güvenliği üzerine kaynaklı Türkçe rehberler</description>
    <language>tr-tr</language>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
