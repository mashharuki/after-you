import { notFound } from 'next/navigation';
import { isLang } from '@/lib/lang';
import { Demo } from './components/demo';

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return <Demo lang={lang} />;
}
