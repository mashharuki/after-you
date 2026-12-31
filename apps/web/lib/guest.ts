import { createClient } from '@aws-amplifygen3/backend-client-js';

const connect = () =>
  createClient(process.env.AMPLIFY_BACKEND_URL ?? '', process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? '');

let backend: ReturnType<typeof connect> | undefined;
let entering: Promise<string> | undefined;

/**
 * セッション情報を取得する
 * @returns
 */
async function currentSession() {
  backend ??= connect();
  const { data, error } = await backend.auth.getSession();
  if (error) throw error;
  return data.session;
}

/**
 * サインイン済みのセッションがあればそのトークンを返す。
 * なければゲスト登録してトークンを返す
 * @returns
 */
async function enter() {
  const session = await currentSession();
  if (session) return session.access_token;
  backend ??= connect();
  // 匿名サインインが無いので、使い捨ての宛先で登録する。パスワードはどこにも残さない
  const { data, error } = await backend.auth.signUp.email({
    email: `guest-${crypto.randomUUID()}@example.com`,
    password: crypto.randomUUID(),
    name: 'Guest',
  });
  if (!data.session) throw error ?? new Error('sign-up returned no session');
  return data.session.access_token;
}

/** 有効なトークン。はじめての人はここで登録する。同時に呼ばれても登録は一度だけ */
export function guestToken() {
  entering ??= enter().finally(() => {
    entering = undefined;
  });
  return entering;
}

export const isNewcomer = async () => (await currentSession()) === null;

/** 拒まれたトークンは SDK が覚えたままなので、クライアントごと作り直して読み直させる */
export function forgetToken() {
  backend = undefined;
}
