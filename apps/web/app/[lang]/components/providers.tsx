'use client';

import { InternationalizationProvider } from '@astryxdesign/core/i18n';
import { LayerProvider } from '@astryxdesign/core/Layer';
import { LinkProvider } from '@astryxdesign/core/Link';
import { Theme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { COPIES } from '@/lib/copy';
import type { Lang } from '@/lib/lang';

export function Providers({ lang, children }: { lang: Lang; children: ReactNode }) {
  return (
    <Theme theme={neutralTheme} mode="light">
      <InternationalizationProvider locale={lang} overrides={{ [lang]: COPIES[lang].toast }}>
        <LayerProvider toast={{ position: 'topEnd', maxVisible: 1 }}>
          <LinkProvider component={Link}>{children}</LinkProvider>
        </LayerProvider>
      </InternationalizationProvider>
    </Theme>
  );
}
