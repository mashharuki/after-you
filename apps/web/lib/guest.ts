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

const TRIES = 4;
/** これより長く待つなら、黙って待たせずに「もう一度」を出す */
const LONGEST_WAIT = 10_000;

/**
 * 匿名サインインが無いので、使い捨ての宛先で登録する。パスワードはどこにも残さない。
 * バックエンドはパスワードの計算を同時に数人分しか受けず、重なると 429 で断る。
 * 言われた秒数に、人ごとに違う長さを足して待つ。そろって待つと、また重なる
 */
async function signUp(tries = TRIES, giveUpAt = Date.now() + LONGEST_WAIT): Promise<string> {
  backend ??= connect();
  const { data, error } = await backend.auth.signUp.email({
    email: `guest-${crypto.randomUUID()}@example.com`,
    password: crypto.randomUUID(),
    name: 'Guest',
  });
  if (data.session) return data.session.access_token;
  const wait = (error?.retryAfter ?? 2) * (1 + Math.random()) * 1_000;
  if (error?.status !== 429 || tries <= 1 || Date.now() + wait > giveUpAt)
    throw error ?? new Error('sign-up returned no session');
  await new Promise((done) => setTimeout(done, wait));
  return signUp(tries - 1, giveUpAt);
}

/**
 * サインイン済みのセッションがあればそのトークンを返す。
 * なければゲスト登録してトークンを返す
 * @returns
 */
async function enter() {
  const session = await currentSession();
  if (session) return session.access_token;
  return signUp();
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
