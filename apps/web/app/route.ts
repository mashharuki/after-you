import { cookies } from 'next/headers';
import { isLang } from '@/lib/lang';

/**
 * / を開いた人を、選んだ言語、ブラウザの言語、英語の順で振り分ける。
 * next.config の redirects では書けない。Amplify の変換が「ja で始まる」という条件を、文字そのものとの比較に変えてしまう
 */
export async function GET(request: Request) {
  const chosen = (await cookies()).get('lang')?.value ?? '';
  const preferred = request.headers.get('accept-language')?.startsWith('ja') ? 'ja' : 'en';
  return new Response(null, {
    status: 307,
    headers: { Location: `/${isLang(chosen) ? chosen : preferred}`, 'Cache-Control': 'private, no-store' },
  });
}
