import { COPIES } from '@/lib/copy';
import type { Lang } from '@/lib/lang';
import css from '../css/footer.module.css';

export function Footer({ lang }: { lang: Lang }) {
  return <footer className={css.footer}>{COPIES[lang].footer}</footer>;
}
