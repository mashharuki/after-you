import type { Helper, Line, MessageKey } from '@after-you/api-client';

export type Wallet = Line['wallet'];
type Queue = Pick<Line, 'minutesPerPerson' | 'people'>;

/** 分を出してくれた自分。同じ呼び名の分はまとめてある */
export type Giver = { kind: Helper['kind']; name: string; minutes: number; message: MessageKey | null };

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

type Status = { kind: 'ready'; note?: string } | { kind: 'busy' } | { kind: 'failed'; note: string; retry: Command };

export type State = { scene: Scene; status: Status };

export type StoryEvent =
  | { type: 'newcomer' }
  | { type: 'noted'; note: string }
  | { type: 'started'; command: Command }
  | { type: 'finished'; scene: Scene }
  | { type: 'failed'; note: string; retry: Command }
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
      return { scene: { phase: 'welcome', wallet: walletOf(scene) }, status: { kind: 'ready' } };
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
