import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const GUIDES_DIR = path.join(ROOT, 'content', 'guides');
const GLOSSARY_DIR = path.join(ROOT, 'content', 'glossary');
const OUT_FILE = path.join(ROOT, 'src', 'lib', 'edu-catalog.ts');

const guides = fs
  .readdirSync(GUIDES_DIR)
  .filter((f) => f.endsWith('.json'))
  .sort()
  .map((f) => JSON.parse(fs.readFileSync(path.join(GUIDES_DIR, f), 'utf-8')))
  .filter((g) => g.status !== 'draft')
  .map((g) => ({
    type: 'guide',
    slug: g.slug,
    title: g.title,
    description: g.description,
    category: g.category,
    readMinutes: g.readMinutes || 4,
    image: `https://kriptonik.com${g.socialImage || `/rehber-gorseller/${g.slug}-sosyal-v2.png`}`,
    url: `https://kriptonik.com/rehber/${g.slug}/`,
  }));

const glossary = fs
  .readdirSync(GLOSSARY_DIR)
  .filter((f) => f.endsWith('.json'))
  .sort()
  .map((f) => JSON.parse(fs.readFileSync(path.join(GLOSSARY_DIR, f), 'utf-8')))
  .map((t) => ({
    type: 'glossary',
    slug: t.slug,
    term: t.term,
    en: t.en,
    category: t.category,
    shortDef: t.shortDef,
    example: t.example ?? null,
    image: `https://kriptonik.com/sozluk/${t.slug}/opengraph-image`,
    url: `https://kriptonik.com/sozluk/${t.slug}/`,
  }));

const content = `/**
 * Kriptonik Rehber & Sözlük İçerik Kataloğu
 * Otomatik sosyal medya paylaşımları ve eğitici spotlar için statik veri havuzu.
 */

export interface EduGuideItem {
  type: "guide";
  slug: string;
  title: string;
  description: string;
  category: string;
  readMinutes: number;
  image: string;
  url: string;
}

export interface EduGlossaryItem {
  type: "glossary";
  slug: string;
  term: string;
  en: string;
  category: string;
  shortDef: string;
  example: string | null;
  image: string;
  url: string;
}

export type EduItem = EduGuideItem | EduGlossaryItem;

export const EDU_GUIDES: EduGuideItem[] = ${JSON.stringify(guides, null, 2)};

export const EDU_GLOSSARY: EduGlossaryItem[] = ${JSON.stringify(glossary, null, 2)};

export const ALL_EDU_ITEMS: EduItem[] = [...EDU_GUIDES, ...EDU_GLOSSARY];
`;

fs.writeFileSync(OUT_FILE, content, 'utf-8');
console.log(`Synced edu-catalog.ts: ${guides.length} guides + ${glossary.length} glossary = ${guides.length + glossary.length} items.`);
