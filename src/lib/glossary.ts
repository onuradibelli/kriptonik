import { GlossaryTerm, GLOSSARY_CATEGORIES } from './glossary-types';
import glossaryJson from '../../content/glossary.json';

export type { GlossaryTerm };
export { GLOSSARY_CATEGORIES };

/**
 * Sözlük verisi `content/glossary.json` dosyasından gelir.
 * Bu dosya admin paneli (Sveltia CMS, /admin) üzerinden düzenlenebilir;
 * CMS kaydet → GitHub commit → CI build → Cloudflare deploy akışıyla yayına gider.
 */
export const GLOSSARY: GlossaryTerm[] = (glossaryJson as unknown as { terms: GlossaryTerm[] }).terms;

export function getTerm(slug: string): GlossaryTerm | undefined {
  return GLOSSARY.find((t) => t.slug === slug);
}

export function getTermsByCategory(category: string): GlossaryTerm[] {
  return GLOSSARY.filter((t) => t.category === category);
}

export function getRelatedTerms(term: GlossaryTerm): GlossaryTerm[] {
  return term.related
    .map((s) => getTerm(s))
    .filter((t): t is GlossaryTerm => Boolean(t));
}
