import 'server-only';
import { z } from 'zod';

const Env = z.object({ AMPLIFY_BACKEND_URL: z.url(), AMPLIFY_BACKEND_PUBLISHABLE_KEY: z.string().min(1) });

/** 本人のトークンのまま DB の関数を呼ぶ。サーバーの特権は使わない */
export async function rpc(token: string, name: string, args: Record<string, unknown>) {
  const env = Env.parse(process.env);
  const res = await fetch(`${env.AMPLIFY_BACKEND_URL}/rest/rpc/${name}`, {
    method: 'POST',
    headers: {
      apikey: env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(args),
  });
  return res.ok ? z.uuid().parse(await res.json()) : null;
}
