import type { ApiError, Helper, Line, MessageKey } from '@after-you/api-client';

export type Wallet = Line['wallet'];
type Queue = Pick<Line, 'minutesPerPerson' | 'people'>;

/** 分を出してくれた自分が、いつの自分か。呼び方は言語ごとに決める */
export type When = { unit: 'future' | 'now' | 'today' | 'yesterday' } | { unit: 'days' | 'weeks'; count: number };

/** 分を出してくれた自分。同じ時の分はまとめてある */
export type Giver = { when: When; minutes: number; message: MessageKey | null };

/** 画面に出す短い知らせ */
export type Note = ApiError['code'] | 'OFFLINE' | 'NOT_FOR_SALE';

type Met = {
  phase: 'met';
  line: Line;
  askId: string;
  yielderId: string;
  givers: [Giver, ...Giver[]];
};

export type Scene =
  | { phase: 'welcome'; wallet: Wallet | null }
  | { phase: 'searching'; wallet: Wallet | null }
  | Met
  | { phase: 'arrived'; before: Line; after: Line; yielderId: string; givers: Met['givers'] }
  | { phase: 'limit'; line: Line }
  | { phase: 'calm'; line: Line }
  | { phase: 'yielded'; before: Line; after: Line; message: MessageKey };

export type Command =
  | { do: 'hurry' }
  | { do: 'accept'; met: Met }
  | { do: 'wait'; met: Met }
  | { do: 'calm' }
  | { do: 'yield'; line: Line; message: MessageKey };

type Status = { kind: 'ready'; note?: Note } | { kind: 'busy' } | { kind: 'failed'; note: Note; retry: Command | null };

export type State = { scene: Scene; status: Status };

export type StoryEvent =
  | { type: 'newcomer' }
  | { type: 'noted'; note: Note }
  | { type: 'started'; command: Command }
  | { type: 'finished'; scene: Scene }
  | { type: 'failed'; note: Note; retry: Command | null }
  | { type: 'restarted' };

/** 電車が出るまでの分。待ち時間がこれより短くなれば間に合う */
export const TRAIN_LEAVES_IN = 8;

/** 並ぶ前に見せる列。急ぐ日の列と同じ形で、まだ DB には無い */
const PREVIEW: Queue = {
  minutesPerPerson: 2,
  people: Array.from({ length: 6 }, (_, slot) => ({ placeId: `preview-${slot}`, me: slot === 5 })),
};

export const START: State = { scene: { phase: 'welcome', wallet: null }, status: { kind: 'ready' } };

export function reduce(state: State, event: StoryEvent): State {
  const { scene } = state;
  switch (event.type) {
    case 'newcomer':
      return 'wallet' in scene && !scene.wallet
        ? { ...state, scene: { ...scene, wallet: { saved: 0, owed: 0 } } }
        : state;
    case 'noted':
      return { scene, status: { kind: 'ready', note: event.note } };
    case 'started':
      return {
        scene: event.command.do === 'hurry' ? { phase: 'searching', wallet: walletOf(scene) } : scene,
        status: { kind: 'busy' },
      };
    case 'finished':
      return { scene: event.scene, status: { kind: 'ready' } };
    case 'failed':
      return {
        scene: scene.phase === 'searching' ? { ...scene, phase: 'welcome' } : scene,
        status: { kind: 'failed', note: event.note, retry: event.retry },
      };
    case 'restarted':
      // 返事だけが届かず、サーバーでは分が動いていることがある。失敗のあとは古い数字を見せない
      return {
        scene: { phase: 'welcome', wallet: state.status.kind === 'failed' ? null : walletOf(scene) },
        status: { kind: 'ready' },
      };
  }
}

export function queuesOf(scene: Scene): { before: Queue; after: Queue } {
  if ('after' in scene) return scene;
  const queue = 'line' in scene ? scene.line : PREVIEW;
  return { before: queue, after: queue };
}

/** まだ一度も読んでいなければ null */
export function walletOf(scene: Scene): Wallet | null {
  if ('wallet' in scene) return scene.wallet;
  return 'after' in scene ? scene.after.wallet : scene.line.wallet;
}

export const mySlot = ({ people }: Queue) => people.findIndex(({ me }) => me);

export const waitOf = (queue: Queue) => mySlot(queue) * queue.minutesPerPerson;

/** いちばん後ろの急いでいる人に、ゆずると動く分 */
export const askedMinutes = (queue: Queue) => (queue.people.length - 1 - mySlot(queue)) * queue.minutesPerPerson;

/** 実際に払われた分。余りは後から出した人に戻るので、先に出した人から数える */
export function paidBy(givers: Giver[], cost: number) {
  let rest = cost;
  return givers.flatMap((giver) => {
    const minutes = Math.min(giver.minutes, rest);
    rest -= minutes;
    return minutes > 0 ? [{ ...giver, minutes }] : [];
  });
}

/** 記録された日時から言えることだけを言う */
function when(then: Date, now: Date): When {
  if (now.getTime() - then.getTime() < 3_600_000) return { unit: 'now' };
  const midnight = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((midnight(now) - midnight(then)) / 86_400_000);
  if (days === 0) return { unit: 'today' };
  if (days === 1) return { unit: 'yesterday' };
  return days % 7 === 0 ? { unit: 'weeks', count: days / 7 } : { unit: 'days', count: days };
}

export function giversOf(helpers: Helper[], now: Date): Giver[] {
  const givers = new Map<string, Giver>();
  for (const helper of helpers) {
    const past = helper.kind === 'past_self';
    const at: When = past ? when(new Date(helper.earnedAt), now) : { unit: 'future' };
    const key = JSON.stringify(at);
    const same = givers.get(key);
    givers.set(key, {
      when: at,
      minutes: helper.minutes + (same?.minutes ?? 0),
      message: same?.message ?? (past ? helper.message : null),
    });
  }
  return [...givers.values()];
}
