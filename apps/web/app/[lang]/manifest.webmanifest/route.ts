import type { MetadataRoute } from 'next';
import { COPIES } from '@/lib/copy';
import { isLang, LANGS } from '@/lib/lang';

export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = () => LANGS.map((lang) => ({ lang }));

export async function GET(_: Request, { params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) return new Response(null, { status: 404 });
  const { name, description } = COPIES[lang];
  const manifest: MetadataRoute.Manifest = {
    // 言語を替えても、同じひとつのアプリとして扱わせる
    id: '/',
    lang,
    name,
    short_name: name,
    description,
    start_url: `/${lang}`,
    scope: '/',
    display: 'standalone',
    background_color: '#ffcf33',
    theme_color: '#ffcf33',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return Response.json(manifest, { headers: { 'content-type': 'application/manifest+json' } });
}
