import 'server-only';
import { type ApiError, ErrorCode } from '@after-you/contract';
import { z } from 'zod';

const STATUS: Partial<Record<ErrorCode, number>> = { BAD_REQUEST: 400, SIGN_IN_REQUIRED: 401, UNAVAILABLE: 503 };

const fail = (code: ErrorCode) => Response.json({ code } satisfies ApiError, { status: STATUS[code] ?? 409 });

/** DB の関数が raise した文字列は message に入る。知らない文字列は null にする */
const Raised = z.object({ code: z.string().catch(''), message: ErrorCode.nullable().catch(null) });

type DbRoute<I extends z.ZodType> = {
  input: I;
  fn: string;
  args: (input: z.output<I>) => Record<string, unknown>;
  output: z.ZodType;
  status: 200 | 201 | 204;
};

/** 入力を確かめ、本人のトークンのまま DB の関数をひとつ呼ぶ。サーバーの特権は使わない */
export const dbRoute =
  <I extends z.ZodType>({ input, fn, args, output, status }: DbRoute<I>) =>
  async (req: Request, { params }: { params: Promise<object> }) => {
    const token = req.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
    if (!token) return fail('SIGN_IN_REQUIRED');
    const body: object | null = await req.json().catch(() => null);
    const given = input.safeParse({ ...body, ...(await params) });
    if (!given.success) return fail('BAD_REQUEST');

    const seen = { fn, status: 0, code: '' };
    try {
      const res = await fetch(`${process.env.AMPLIFY_BACKEND_URL}/rest/rpc/${fn}`, {
        method: 'POST',
        headers: {
          apikey: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? '',
          authorization: `Bearer ${token}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify(args(given.data)),
        signal: AbortSignal.timeout(8_000),
      });
      seen.status = res.status;
      if (res.status === 401) return fail('SIGN_IN_REQUIRED');
      const text = await res.text();
      const json: unknown = text ? JSON.parse(text) : null;
      if (res.ok) {
        const data = output.parse(json);
        return status === 204 ? new Response(null, { status }) : Response.json(data, { status });
      }
      const raised = Raised.parse(json);
      if (raised.message) return fail(raised.message);
      seen.code = raised.code;
    } catch (error) {
      seen.code = error instanceof Error ? error.name : '';
    }
    console.error('rpc failed', seen);
    return fail('UNAVAILABLE');
  };
