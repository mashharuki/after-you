import type { Copy } from './copy';
import { askedMinutes, type Giver, mySlot, paidBy, type Scene, waitOf } from './story';

type Told = { title: string; sub: string; said?: { quote?: string; from: string } };

const saidBy = ({ when, message }: Giver, { loan, gift, quotes }: Copy): Told['said'] => {
  if (when.unit === 'future') return loan;
  return message ? { quote: quotes[message], from: gift.withMessage(when) } : { from: gift.silent(when) };
};

export function tell(scene: Scene, copy: Copy): Told {
  switch (scene.phase) {
    case 'welcome':
    case 'searching':
      return copy[scene.phase];
    case 'met': {
      const [first] = scene.givers;
      return { title: copy.met.title(first.when), sub: copy.met.sub(scene.givers), said: saidBy(first, copy) };
    }
    case 'arrived': {
      const { before, after, givers } = scene;
      const [was, now] = [waitOf(before), waitOf(after)];
      return {
        title: copy.arrived.title(was, now),
        sub: copy.arrived.sub(mySlot(after) + 1, paidBy(givers, was - now), mySlot(before) - mySlot(after) - 1),
        said: saidBy(givers[0], copy),
      };
    }
    case 'limit':
      return { title: copy.limit.title, sub: copy.limit.sub(scene.line.wallet.owed) };
    case 'calm':
      return { title: copy.calm.title, sub: copy.calm.sub(askedMinutes(scene.line)) };
    case 'yielded': {
      const { before, after, message } = scene;
      const saved = after.wallet.saved - before.wallet.saved;
      return {
        title: copy.yielded.title(before.wallet.owed - after.wallet.owed, saved),
        sub: copy.yielded.sub(waitOf(before), waitOf(after), mySlot(after) - mySlot(before) - 1),
        // 伝言は貯まった分に付く。全部返済にまわると、どこにも残らない
        said: saved > 0 ? { quote: copy.quotes[message], from: copy.yielded.kept } : { from: copy.yielded.notKept },
      };
    }
  }
}
