import { GlossaryTerm, GLOSSARY_CATEGORIES } from './glossary-types';
import { GLOSSARY_PART1 } from './glossary-part1';
import { GLOSSARY_PART2 } from './glossary-part2';

export type { GlossaryTerm };
export { GLOSSARY_CATEGORIES };

export const GLOSSARY: GlossaryTerm[] = [...GLOSSARY_PART1, ...GLOSSARY_PART2];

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