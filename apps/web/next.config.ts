import type { NextConfig } from 'next';

const config: NextConfig = {
  transpilePackages: ['@after-you/contract', '@after-you/api-client'],
  // どちらも公開してよい値。ブラウザが直接サインインするために埋め込む
  env: {
    AMPLIFY_BACKEND_URL: process.env.AMPLIFY_BACKEND_URL,
    AMPLIFY_BACKEND_PUBLISHABLE_KEY: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
  },
  headers: async () => [
    {
      source: '/(.*)',
      headers: [
        { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        {
          key: 'Content-Security-Policy',
          value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
        },
      ],
    },
    // 配置用の部品は画面に max-age=3600 を付け、古い画面が1時間残る。開くたびに新しい版を確かめさせる
    {
      source: '/:lang(ja|en)/:path*',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=0, s-maxage=3600' }],
    },
    { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
  ],
};
export default config;
