import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { COPIES } from '@/lib/copy';
import { isLang } from '@/lib/lang';
import { Market } from '../components/market';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return {
    title: COPIES[lang].market.pageTitle,
    alternates: {
      canonical: `/${lang}/offers`,
      languages: { ja: '/ja/offers', en: '/en/offers', 'x-default': '/en/offers' },
    },
  };
}

export default async function Page({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return <Market lang={lang} />;
}
