import { client } from '@after-you/api-client/client';
import { COPIES } from './copy';
import { forgetToken, guestToken } from './guest';
import type { Note } from './story';

client.setConfig({
  auth: guestToken,
  fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(15_000) }),
});
client.interceptors.response.use((response) => {
  if (response.status === 401) forgetToken();
  return response;
});

/** 通信やサインインの失敗には、知っている code が付かない */
const isNote = (code: unknown): code is Note => typeof code === 'string' && code in COPIES.ja.notes;

export const explain = (error: unknown): Note =>
  typeof error === 'object' && error !== null && 'code' in error && isNote(error.code) ? error.code : 'OFFLINE';

/** 時間をおけば通るかもしれない失敗。ほかは、同じことを頼んでも変わらない */
export const canRetry = (note: Note) => ['OFFLINE', 'UNAVAILABLE', 'SIGN_IN_REQUIRED'].includes(note);
