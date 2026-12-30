import { type ApiError, OpenAskBody } from '@after-you/contract';
import { rpc } from '@/lib/backend';

const fail = (status: number, code: ApiError['code'], message: string) =>
  Response.json({ code, message } satisfies ApiError, { status });

export async function POST(req: Request) {
  const token = req.headers.get('authorization')?.replace(/^Bearer /, '');
  const body = OpenAskBody.safeParse(await req.json().catch(() => null));
  if (!body.success) return fail(400, 'BAD_REQUEST', '入力を確かめてください');
  if (!token) return fail(401, 'SIGN_IN_REQUIRED', 'サインインしてください');
  const askId = await rpc(token, 'open_ask', {
    p_place: body.data.placeId,
    p_needed: body.data.needed,
    p_borrow: body.data.borrow,
  });
  if (!askId) return fail(503, 'UNAVAILABLE', '少し待ってからもう一度押してください');
  return Response.json({ askId, shareUrl: new URL(`/s/${askId}`, req.url).href }, { status: 201 });
}
