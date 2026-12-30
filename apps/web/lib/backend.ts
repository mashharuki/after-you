import 'server-only';
import { type ApiError, ErrorCode } from '@after-you/contract';
import { z } from 'zod';

const FAILURES: Record<ErrorCode, { status: number; message: string }> = {
  BAD_REQUEST: { status: 400, message: '入力を確かめてください。' },
  SIGN_IN_REQUIRED: { status: 401, message: '接続の期限が切れました。もう一度押してください。' },
  NOT_IN_LINE: { status: 409, message: 'この列には、もう並んでいません。' },
  ALREADY_IN_LINE: { status: 409, message: 'もう、ほかの列に並んでいます。' },
  ALREADY_ASKING: { status: 409, message: 'もう、頼んでいる途中です。' },
  ASK_CLOSED: { status: 409, message: 'この頼みは、もう終わっています。' },
  LINE_MOVED: { status: 409, message: 'その間に、列が動きました。' },
  NOBODY_CAN_YIELD: { status: 409, message: '今は、入れ替われる人がいません。' },
  UNAVAILABLE: { status: 503, message: 'つながりませんでした。少し待ってから、もう一度押してください。' },
};

const fail = (code: ErrorCode) =>
  Response.json({ code, message: FAILURES[code].message } satisfies ApiError, { status: FAILURES[code].status });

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
