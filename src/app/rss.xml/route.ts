import { GUIDES } from '../../lib/guides';
import { getAnnouncements } from '../../lib/site-content';

export const dynamic = 'force-static';

export async function GET() {
  const items = GUIDES.map((g) => `
    <item>
      <title>${g.title}</title>
      <link>https://kriptonik.com/rehber/${g.slug}/</link>
      <description>${g.description.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</description>
      <category>${g.category}</category>
      <guid>https://kriptonik.com/rehber/${g.slug}/</guid>
    </item>`).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Kriptonik Rehberleri</title>
    <link>https://kriptonik.com/rehber/</link>
    <description>Kripto para terimleri ve kavramlar üzerine sade Türkçe rehberler</description>
    <language>tr-tr</language>
    <atom:link href="https://kriptonik.com/rss.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
