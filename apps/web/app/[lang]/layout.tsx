import type { Metadata, Viewport } from 'next';
import { Zen_Maru_Gothic } from 'next/font/google';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { COPIES } from '@/lib/copy';
import { isLang, LANGS } from '@/lib/lang';
import { Providers } from './components/providers';
import './css/globals.css';

// 日本語の字は 100 以上のファイルに分かれて届くので、先読みはしない
const zen = Zen_Maru_Gothic({ weight: ['500', '700', '900'], preload: false, variable: '--font-zen' });

type Props = { params: Promise<{ lang: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => LANGS.map((lang) => ({ lang }));

/**
 * metadata
 * @param param0
 * @returns
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const { name, title, description } = COPIES[lang];
  return {
    // production のビルドにだけ入る。無いときは手元の URL になる
    metadataBase: process.env.AMPLIFY_APP_URL ? new URL(process.env.AMPLIFY_APP_URL) : undefined,
    title,
    description,
    manifest: `/${lang}/manifest.webmanifest`,
    alternates: { canonical: `/${lang}`, languages: { ja: '/ja', en: '/en', 'x-default': '/' } },
    icons: { icon: [{ url: '/icons/icon.svg', type: 'image/svg+xml' }], apple: '/icons/apple-touch-icon.png' },
    appleWebApp: { capable: true, title: name },
    openGraph: { title, description, images: [{ url: `/cover-${lang}.png`, width: 1920, height: 1080 }] },
    twitter: { card: 'summary_large_image' },
  };
}
export const viewport: Viewport = { themeColor: '#ffcf33' };

/**
 * Layout コンポーネント。
 * 各ページの共通レイアウトを提供する。
 * @param param0
 * @returns
 */
export default async function Layout({ children, params }: Props & { children: ReactNode }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <html lang={lang} className={zen.variable}>
      <body>
        <Providers lang={lang}>{children}</Providers>
      </body>
    </html>
  );
}
