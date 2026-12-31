import { acceptAsk, closeAsk, openAsk, startDemo, yieldPlace } from '@after-you/api-client';
import { client } from '@after-you/api-client/client';
import { COPIES } from './copy';
import { forgetToken, guestToken } from './guest';
import { type Command, giversOf, type Note, type Scene, type StoryEvent, TRAIN_LEAVES_IN } from './story';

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

const explain = (error: unknown): Note =>
  typeof error === 'object' && error !== null && 'code' in error && isNote(error.code) ? error.code : 'OFFLINE';

/** 時間をおけば通るかもしれない失敗。ほかは同じことを頼んでも変わらないので、最初からやり直してもらう */
const PASSING: Note[] = ['OFFLINE', 'UNAVAILABLE', 'SIGN_IN_REQUIRED'];

const lookAround = () =>
  new Promise((done) => setTimeout(done, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : 1_300));

async function meet(): Promise<Scene> {
  const { data: line } = await startDemo({ body: { scene: 'hurry' }, throwOnError: true });
  const { data: ask } = await openAsk({
    body: { queueId: line.queueId, needed: TRAIN_LEAVES_IN, borrow: true },
    throwOnError: true,
  });
  const [first, ...rest] = giversOf(ask.helpers, new Date());
  if (first && ask.yielderPlaceId)
    return { phase: 'met', line, askId: ask.askId, yielderId: ask.yielderPlaceId, givers: [first, ...rest] };
  await closeAsk({ path: { id: ask.askId }, throwOnError: true });
  return { phase: 'limit', line };
}

async function next(command: Command): Promise<Scene> {
  switch (command.do) {
    case 'hurry': {
      const [scene] = await Promise.all([meet(), lookAround()]);
      return scene;
    }
    case 'accept': {
      const { line: before, askId, yielderId, givers } = command.met;
      const { data: after } = await acceptAsk({ path: { id: askId }, throwOnError: true });
      return { phase: 'arrived', before, after, yielderId, givers };
    }
    case 'wait':
      await closeAsk({ path: { id: command.met.askId }, throwOnError: true });
      return { phase: 'welcome', wallet: command.met.line.wallet };
    case 'calm': {
      const { data: line } = await startDemo({ body: { scene: 'calm' }, throwOnError: true });
      return { phase: 'calm', line };
    }
    case 'yield': {
      const { line: before, message } = command;
      const { data: after } = await yieldPlace({ path: { id: before.queueId }, body: { message }, throwOnError: true });
      return { phase: 'yielded', before, after, message };
    }
  }
}

export const perform = (command: Command): Promise<StoryEvent> =>
  next(command).then(
    (scene) => ({ type: 'finished', scene }),
    (error: unknown) => {
      const note = explain(error);
      return { type: 'failed', note, retry: PASSING.includes(note) ? command : null };
    },
  );
