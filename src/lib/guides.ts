import fs from 'node:fs';
import path from 'node:path';

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface Guide {
  slug: string;
  title: string;
  hero?: string;
  description: string;
  category: string;
  readMinutes: number;
  relatedTool: { href: string; label: string };
  intro: string;
  sections: GuideSection[];
  faqs: { question: string; answer: string }[];
  publishedAt?: string;
  updatedAt?: string;
  author?: string;
}

/**
 * Rehber verisi `content/guides/*.json` dosyalarından okunur (build anında, server).
 * Admin paneli (/admin) her makaleyi ayrı dosya olarak düzenler.
 */
function loadAll(): Guide[] {
  const dir = path.join(process.cwd(), 'content', 'guides');
  try {
    return fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.json'))
      .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf-8')) as Guide)
      .sort((a, b) => a.category.localeCompare(b.category, 'tr') || a.title.localeCompare(b.title, 'tr'));
  } catch {
    return [];
  }
}

export const GUIDES: Guide[] = loadAll();

export function getGuide(slug: string): Guide | undefined {
  try {
    return JSON.parse(
      fs.readFileSync(path.join(process.cwd(), 'content', 'guides', `${slug}.json`), 'utf-8')
    ) as Guide;
  } catch {
    return GUIDES.find((g) => g.slug === slug);
  }
}
