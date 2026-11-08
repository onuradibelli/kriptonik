export interface GlossaryTerm {
  slug: string;
  term: string;
  en: string;
  category: 'Temeller' | 'Cüzdan & Güvenlik' | 'Teknoloji' | 'Piyasa & İşlem' | 'Topluluk & Kültür';
  shortDef: string;
  body: string[];
  example?: string;
  related: string[];
}

export const GLOSSARY_CATEGORIES = ['Temeller', 'Cüzdan & Güvenlik', 'Teknoloji', 'Piyasa & İşlem', 'Topluluk & Kültür'] as const;