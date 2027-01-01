import type { ApiError, Line, MessageKey, PastSelf } from '@after-you/api-client';

export type Wallet = Line['wallet'];
type Queue = Pick<Line, 'minutesPerPerson' | 'people'>;

/** 払ってくれる自分が、いつの自分か。呼び方は言語ごとに決める */
export type When = { unit: 'now' | 'today' | 'yesterday' } | { unit: 'days' | 'weeks'; count: number };

/** 払ってくれる過去の自分。同じ時の束はまとめてある */
export type Giver = { when: When; amount: number; message: MessageKey | null };

/** 金額は100万分の1 USDC の整数で届く */
export const usdc = (amount: number) => `${(amount / 1_000_000).toFixed(2)} USDC`;

/** 画面に出す短い知らせ */
export type Note = ApiError['code'] | 'OFFLINE' | 'NOT_FOR_SALE' | 'WRONG_CODE';

type Met = {
  phase: 'met';
  line: Line;
  askId: string;
  yielderId: string;
  thanks: number;
  givers: [Giver, ...Giver[]];
};

/** 急いでいない日（welcome）にゆずり、続く急ぐ日（busyDay）に、その日の自分が払ってくれる */
export type Scene =
  | { phase: 'welcome'; wallet: Wallet | null }
  | { phase: 'yielded'; before: Line; after: Line; message: MessageKey }
  | { phase: 'busyDay'; wallet: Wallet | null }
  | { phase: 'searching'; wallet: Wallet | null }
  | Met
  | { phase: 'arrived'; before: Line; after: Line; yielderId: string; thanks: number; givers: Met['givers'] }
  | { phase: 'short'; line: Line; missing: number };

/** before は、もう並んだ列。返事が届かずにやり直すとき、別の列で二重にゆずらないように引き継ぐ */
export type Command =
  | { do: 'yield'; message: MessageKey; before?: Line }
  | { do: 'hurry' }
  | { do: 'accept'; met: Met }
  | { do: 'wait'; met: Met };

type Status = { kind: 'ready'; note?: Note } | { kind: 'busy' } | { kind: 'failed'; note: Note; retry: Command | null };

export type State = { scene: Scene; status: Status };

export type StoryEvent =
  | { type: 'newcomer' }
  | { type: 'hurried' }
  | { type: 'noted'; note: Note }
  | { type: 'started'; command: Command }
  | { type: 'finished'; scene: Scene }
  | { type: 'failed'; note: Note; retry: Command | null }
  | { type: 'restarted' };

/** 電車が出るまでの分。待ち時間がこれより短くなれば間に合う */
export const TRAIN_LEAVES_IN = 8;

/** 並ぶ前に見せる列とお礼。start_demo が作る列と同じ形で、まだ DB には無い */
const preview = (minutesPerPerson: number, mine: number): Queue => ({
  minutesPerPerson,
  people: Array.from({ length: 6 }, (_, slot) => ({ placeId: `preview-${slot}`, me: slot === mine })),
});
const CALM_DAY = preview(4, 1);
const BUSY_DAY = preview(2, 5);
export const PREVIEW_THANKS = 500_000;

export const START: State = { scene: { phase: 'welcome', wallet: null }, status: { kind: 'ready' } };

export function reduce(state: State, event: StoryEvent): State {
  const { scene } = state;
  switch (event.type) {
    case 'newcomer':
      return 'wallet' in scene && !scene.wallet
        ? { ...state, scene: { ...scene, wallet: { saved: 0, trial: 0 } } }
        : state;
    case 'hurried':
      return { scene: { phase: 'busyDay', wallet: walletOf(scene) }, status: { kind: 'ready' } };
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
        scene: scene.phase === 'searching' ? { ...scene, phase: 'busyDay' } : scene,
        status: { kind: 'failed', note: event.note, retry: event.retry },
      };
    case 'restarted':
      // 返事だけが届かず、サーバーでは USDC が動いていることがある。失敗のあとは古い数字を見せない
      return {
        scene: { phase: 'welcome', wallet: state.status.kind === 'failed' ? null : walletOf(scene) },
        status: { kind: 'ready' },
      };
  }
}

export function queuesOf(scene: Scene): { before: Queue; after: Queue } {
  if ('after' in scene) return scene;
  const queue = 'line' in scene ? scene.line : scene.phase === 'welcome' ? CALM_DAY : BUSY_DAY;
  return { before: queue, after: queue };
}

/** まだ一度も読んでいなければ null */
export function walletOf(scene: Scene): Wallet | null {
  if ('wallet' in scene) return scene.wallet;
  return 'after' in scene ? scene.after.wallet : scene.line.wallet;
}

export const mySlot = ({ people }: Queue) => people.findIndex(({ me }) => me);

export const waitOf = (queue: Queue) => mySlot(queue) * queue.minutesPerPerson;

/** 記録された日時から言えることだけを言う */
function when(then: Date, now: Date): When {
  if (now.getTime() - then.getTime() < 3_600_000) return { unit: 'now' };
  const midnight = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((midnight(now) - midnight(then)) / 86_400_000);
  if (days === 0) return { unit: 'today' };
  if (days === 1) return { unit: 'yesterday' };
  return days % 7 === 0 ? { unit: 'weeks', count: days / 7 } : { unit: 'days', count: days };
}

export function giversOf(helpers: PastSelf[], now: Date): Giver[] {
  const givers = new Map<string, Giver>();
  for (const { amount, earnedAt, message } of helpers) {
    const at = when(new Date(earnedAt), now);
    const key = JSON.stringify(at);
    const same = givers.get(key);
    givers.set(key, { when: at, amount: amount + (same?.amount ?? 0), message: same?.message ?? message });
  }
  return [...givers.values()];
}
