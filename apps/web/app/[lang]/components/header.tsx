import { COPIES } from '@/lib/copy';
import type { Lang } from '@/lib/lang';
import css from '../css/header.module.css';

const OTHER = { ja: { lang: 'en', label: 'English' }, en: { lang: 'ja', label: '日本語' } } as const;

// 次に / を開いたとき、ここで選んだ言語に送る（next.config.ts の redirects）
const remember = (lang: Lang) => {
  // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store は非同期で、直後のページ移動に間に合わないことがある
  document.cookie = `lang=${lang}; path=/; max-age=31536000; samesite=lax`;
};

export function Header({ lang, path = '' }: { lang: Lang; path?: string }) {
  return (
    <header className={css.header}>
      <h1>{COPIES[lang].name}</h1>
      <a
        href={`/${OTHER[lang].lang}${path}`}
        hrefLang={OTHER[lang].lang}
        lang={OTHER[lang].lang}
        onClick={() => remember(OTHER[lang].lang)}
      >
        {OTHER[lang].label}
      </a>
    </header>
  );
}
