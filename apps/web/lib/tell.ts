import type { Copy } from './copy';
import { type Giver, mySlot, type Scene, waitOf } from './story';

type Told = { title: string; sub: string; said?: { quote?: string; from: string } };

export const saidBy = ({ when, message }: Giver, { gift, quotes }: Copy): Told['said'] =>
  message ? { quote: quotes[message], from: gift.withMessage(when) } : { from: gift.silent(when) };

export function tell(scene: Scene, copy: Copy): Told {
  switch (scene.phase) {
    case 'welcome':
    case 'busyDay':
    case 'searching':
      return copy[scene.phase];
    case 'yielded': {
      const { before, after, message } = scene;
      return {
        title: copy.yielded.title(after.wallet.saved - before.wallet.saved),
        sub: copy.yielded.sub(waitOf(before), waitOf(after), mySlot(after) - mySlot(before) - 1),
        said: { quote: copy.quotes[message], from: copy.yielded.kept },
      };
    }
    case 'met': {
      const { givers } = scene;
      const amount = givers.reduce((sum, giver) => sum + giver.amount, 0);
      return { title: copy.met.title, sub: copy.met.sub(amount), said: saidBy(givers[0], copy) };
    }
    case 'arrived': {
      const { before, after, givers } = scene;
      return {
        title: copy.arrived.title(waitOf(before), waitOf(after)),
        sub: copy.arrived.sub(mySlot(after) + 1, givers, mySlot(before) - mySlot(after) - 1),
        said: saidBy(givers[0], copy),
      };
    }
    case 'short':
      return { title: copy.short.title(scene.missing), sub: copy.short.sub };
  }
}
