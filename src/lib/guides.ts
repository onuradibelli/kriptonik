import fs from 'node:fs';
import path from 'node:path';

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  sourceIds?: string[];
}

export interface GuideSource {
  id: string;
  title: string;
  url: string;
  organization: string;
  accessedAt: string;
}

export interface Guide {
  slug: string;
  title: string;
  hero?: string;
  heroAlt?: string;
  heroWidth?: number;
  heroHeight?: number;
  imageVersion?: string;
  socialImage?: string;
  thumbnail?: string;
  reviewedAt?: string;
  relatedGuides?: string[];
  status?: 'published' | 'draft';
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
  keywords?: string[];
  summary?: string;
  sources?: GuideSource[];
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
      .filter((guide) => guide.status !== 'draft')
      .sort((a, b) => a.category.localeCompare(b.category, 'tr') || a.title.localeCompare(b.title, 'tr'));
  } catch (error) {
    throw new Error('Rehber içerikleri okunamadı', { cause: error });
  }
}

export const GUIDES: Guide[] = loadAll();

export function getGuide(slug: string): Guide | undefined {
  try {
    const guide = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), 'content', 'guides', `${slug}.json`), 'utf-8')
    ) as Guide;
    return guide.status === 'draft' ? undefined : guide;
  } catch {
    return GUIDES.find((g) => g.slug === slug);
  }
}
