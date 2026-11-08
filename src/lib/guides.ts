import guidesJson from '../../content/guides.json';

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface Guide {
  slug: string;
  title: string;
  description: string;
  category: string;
  readMinutes: number;
  relatedTool: { href: string; label: string };
  intro: string;
  sections: GuideSection[];
  faqs: { question: string; answer: string }[];
}

/**
 * Rehber verisi `content/guides.json` dosyasından gelir.
 * Admin paneli (/admin) üzerinden düzenlenebilir; CMS kaydet → commit → deploy akışıyla yayına gider.
 */
export const GUIDES: Guide[] = (guidesJson as unknown as { articles: Guide[] }).articles;

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
