export const LANGS = ['ja', 'en'] as const;
export type Lang = (typeof LANGS)[number];
export const isLang = (value: string): value is Lang => LANGS.some((lang) => lang === value);
