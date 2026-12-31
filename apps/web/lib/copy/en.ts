import { type Giver, TRAIN_LEAVES_IN, type When } from '../story';
import type { Copy } from './ja';

const ago = (count: number, unit: string) => `${count} ${unit}${count === 1 ? '' : 's'} ago`;

function self(when: When) {
  switch (when.unit) {
    case 'future':
      return 'future you';
    case 'now':
      return 'you, just now';
    case 'today':
      return 'you, earlier today';
    case 'yesterday':
      return 'you, yesterday';
    case 'days':
      return `you, ${ago(when.count, 'day')}`;
    case 'weeks':
      return `you, ${ago(when.count, 'week')}`;
  }
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const each = (givers: Giver[]) => givers.map(({ when, minutes }) => `${minutes} min from ${self(when)}`).join('; ');
const unmoved = (between: number) =>
  between > 0 ? ` The ${between === 1 ? 'person' : `${between} people`} in between wait no longer than before.` : '';

export const en: Copy = {
  title: 'After You',
  description: 'When you are in a hurry, your past or future self turns up in line and lets you go first.',
  name: 'After You',
  minutes: (n) => `${n} min`,
  numbers: { wait: 'Your wait', saved: 'Time saved up', owed: 'Time you owe' },
  me: 'You',
  hurried: 'In a hurry',
  footer:
    'The other people in this line are simulated. The order and the minutes are really recorded in a database. We never ask for your name or email.',
  picture: (people, slot) => `${people} people in line at a café. You are number ${slot} from the front.`,
  actions: {
    hurry: 'I’m in a hurry',
    pay: 'Pay to skip ahead',
    accept: 'Thanks, I’ll go ahead',
    wait: 'I’ll wait after all',
    calm: 'Now let someone else go first',
    restart: 'Start over',
    hurryAgain: 'Back to a busy day',
    retry: 'Try again',
  },
  quotes: { coffee: '“I got to enjoy my coffee.”', cheer: '“You can do this, me.”' },
  notes: {
    OFFLINE: 'Could not connect. Check your connection, or wait a moment and try again.',
    NOT_FOR_SALE: 'Time is not for sale. Even $10,000 won’t buy a minute. Only people who waited have any.',
    BAD_REQUEST: 'Something in that request was not right.',
    SIGN_IN_REQUIRED: 'Your connection expired. Please try again.',
    NOT_IN_LINE: 'You are no longer in this line.',
    ALREADY_IN_LINE: 'You are already in another line.',
    ALREADY_ASKING: 'You have already asked.',
    ASK_CLOSED: 'This request has already ended.',
    LINE_MOVED: 'The line moved in the meantime.',
    NOBODY_CAN_YIELD: 'Nobody can swap with you right now.',
    UNAVAILABLE: 'Could not connect. Wait a moment and try again.',
  },
  self,
  welcome: {
    title: `Your train leaves in ${TRAIN_LEAVES_IN} minutes. Five people are ahead of you.`,
    sub: 'It is hard to ask a stranger, “Could I go first?”',
  },
  searching: { title: 'Someone turned around.', sub: 'Looking for someone who can let you go first.' },
  met: {
    title: (who) => `The person ahead of you was ${self(who)}.`,
    sub: (givers) => `You are offered ${each(givers)}.`,
  },
  arrived: {
    title: (was, now) =>
      `${now < TRAIN_LEAVES_IN ? 'You’ll make it.' : 'You moved up.'} Your wait went from ${was} to ${now} minutes.`,
    sub: (slot, paid, between) =>
      `Number ${slot} in line, who was not in a hurry, swapped with you today. That took ${each(paid)}.${unmoved(between)}`,
  },
  limit: {
    title: 'You can borrow up to 20 minutes.',
    sub: (owed) => `You already owe future you ${owed} minutes. Let someone go first and you can ask again.`,
  },
  calm: {
    title: 'Another day. No hurry this time.',
    sub: (asked) =>
      `The last person in line needs ${asked} minutes. If you let them go first, leave a word for yourself.`,
  },
  yielded: {
    title: (repaid, saved) =>
      repaid === 0
        ? `${saved} minutes are on their way to future you.`
        : saved === 0
          ? `You paid future you back ${repaid} minutes.`
          : `You paid back ${repaid} minutes and saved up ${saved}.`,
    sub: (was, now, between) => `Your wait went from ${was} to ${now} minutes.${unmoved(between)}`,
    kept: 'You will hear this on a day when you are in a hurry',
    notKept: 'It all went to paying back your loan, so no message was kept',
  },
  loan: {
    quote: '“Go ahead. Pay me back by letting someone else go first.”',
    from: 'A loan from a you that you have not met yet',
  },
  gift: {
    withMessage: (who) => `${capital(self(who))}: the message you left when you gave up your place`,
    silent: (who) => `${capital(self(who))}: minutes you saved by giving up your place`,
  },
};
