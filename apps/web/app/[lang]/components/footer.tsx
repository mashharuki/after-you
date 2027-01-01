import { COPIES } from '@/lib/copy';
import type { Lang } from '@/lib/lang';
import css from '../css/footer.module.css';

export function Footer({ lang, text = COPIES[lang].footer }: { lang: Lang; text?: string }) {
  return <footer className={css.footer}>{text}</footer>;
}
