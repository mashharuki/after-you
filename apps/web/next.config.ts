import type { NextConfig } from 'next';

const config: NextConfig = {
  transpilePackages: ['@after-you/contract', '@after-you/api-client'],
  // どちらも公開してよい値。ブラウザが直接サインインするために埋め込む
  env: {
    AMPLIFY_BACKEND_URL: process.env.AMPLIFY_BACKEND_URL,
    AMPLIFY_BACKEND_PUBLISHABLE_KEY: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
  },
  // 選んだ言語、ブラウザの言語、英語の順で決める
  redirects: async () => [
    { source: '/', has: [{ type: 'cookie', key: 'lang', value: 'ja' }], destination: '/ja', permanent: false },
    { source: '/', has: [{ type: 'cookie', key: 'lang', value: 'en' }], destination: '/en', permanent: false },
    {
      source: '/',
      has: [{ type: 'header', key: 'accept-language', value: 'ja.*' }],
      destination: '/ja',
      permanent: false,
    },
    { source: '/', destination: '/en', permanent: false },
  ],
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
    { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
  ],
};
export default config;
