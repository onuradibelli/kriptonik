import fs from 'node:fs';
import path from 'node:path';
import { GlossaryTerm, GLOSSARY_CATEGORIES } from './glossary-types';

export type { GlossaryTerm };
export { GLOSSARY_CATEGORIES };

/**
 * Sözlük verisi `content/glossary/*.json` dosyalarından okunur (build anında, server).
 * Admin paneli (/admin) her terimi ayrı dosya olarak düzenler; Publish → commit → deploy ile yayına gider.
 * NOT: Bu modül yalnızca server component / build tarafında kullanılabilir (fs importu).
 */
function loadAll(): GlossaryTerm[] {
  const dir = path.join(process.cwd(), 'content', 'glossary');
  try {
    return fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.json'))
      .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf-8')) as GlossaryTerm)
      .sort((a, b) => a.term.localeCompare(b.term, 'tr'));
  } catch {
    return [];
  }
}

export const GLOSSARY: GlossaryTerm[] = loadAll();

export function getTerm(slug: string): GlossaryTerm | undefined {
  try {
    return JSON.parse(
      fs.readFileSync(path.join(process.cwd(), 'content', 'glossary', `${slug}.json`), 'utf-8')
    ) as GlossaryTerm;
  } catch {
    return GLOSSARY.find((t) => t.slug === slug);
  }
}

export function getTermsByCategory(category: string): GlossaryTerm[] {
  return GLOSSARY.filter((t) => t.category === category);
}

export function getRelatedTerms(term: GlossaryTerm): GlossaryTerm[] {
  return term.related
    .map((s) => getTerm(s))
    .filter((t): t is GlossaryTerm => Boolean(t));
}
