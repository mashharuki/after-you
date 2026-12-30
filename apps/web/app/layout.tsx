import type { Metadata, Viewport } from 'next';
import { Zen_Maru_Gothic } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';
import { Providers } from './providers';

// 日本語の字は 100 以上のファイルに分かれて届くので、先読みはしない
const zen = Zen_Maru_Gothic({ weight: ['500', '700', '900'], preload: false, variable: '--font-zen' });

export const metadata: Metadata = {
  title: 'お先にどうぞ | After You',
  description: '急いでいる日に、過去か未来の自分が列に現れて、場所をゆずってくれます。',
};
export const viewport: Viewport = { themeColor: '#ffcf33' };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja" className={zen.variable}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
