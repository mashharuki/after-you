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
    OFFER_GONE: 'This offer is gone. Its time ran out, or someone else chose it first.',
    DEAL_IN_PROGRESS: 'You already have a swap in progress. Finish that one first.',
    NOT_ENOUGH_MINUTES: 'That is more than the 20 minutes you can borrow. Let someone go first and you can ask again.',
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
  market: {
    open: 'Find someone who can wait, by station or place',
    pageTitle: 'Find someone who can wait | After You',
    story: 'See the After You story you can try alone',
    footer:
      'Offers marked “Simulated” are prepared by the app for you to try, not posted by real people. All other offers come from people using the app. Thanks are paid in minutes, never in money. We never ask for your name or email.',
    simulated: 'Simulated',
    kinds: { platform: 'Platforms', counter: 'Shops', facility: 'Facilities' },
    meets: {
      line_front: 'Front of the line',
      line_end: 'End of the line',
      entrance: 'Entrance',
      staff: 'Near a staff member',
    },
    wears: {
      red_top: 'Red top',
      blue_top: 'Blue top',
      black_top: 'Black top',
      white_top: 'White top',
      hat: 'Hat',
      yellow_bag: 'Yellow bag',
    },
    words: {
      penguin: 'Penguin (ペンギン)',
      melon: 'Melon (メロン)',
      lighthouse: 'Lighthouse (灯台)',
      sunflower: 'Sunflower (ひまわり)',
      umbrella: 'Umbrella (かさ)',
      pancake: 'Pancake (ホットケーキ)',
    },
    choose: 'Choose one',
    back: 'Back to search',
    until: (time) => `Until ${time}`,
    terms: { sooner: 'Time gained', thanks: 'Thanks', until: 'Deadline' },
    search: {
      title: 'Find someone who can wait.',
      sub: 'People who can say “after you” have posted their terms.',
      label: 'Station or place',
      example: 'e.g. Tokyo Station',
      go: 'Search',
      hint: 'Leave it empty to see every open offer.',
      kind: 'Kind of line',
      all: 'All',
      count: (n) => `${n} ${n === 1 ? 'offer' : 'offers'}, most time gained first`,
      none: 'No open offers here right now. Try another place or kind.',
      sooner: (n) => `${n} min sooner`,
      thanks: (n) => `Thanks: ${n} min`,
      near: 'Show distance from here',
      nearNote: 'Your location stays on this device and is never sent.',
      nearFailed: 'Could not find your location.',
      away: (distance) => `About ${distance}`,
      post: 'I can wait: post an offer',
      ongoing: 'See your swap in progress',
    },
    detail: {
      title: (n) => `You get in ${n} minutes sooner.`,
      sub: 'Only the two of you change places. Everyone in between stays put.',
      picture:
        'A line of people. Only you and the other person change places; the three in between stay. The number of people is an example.',
      partner: 'Them',
      between: 'These 3 stay',
      example: 'The number of people in the picture is an example.',
      paidBySaved: 'The thanks come from minutes you saved.',
      paidByLoan: (n) => `Future you lends ${n} min of the thanks.`,
      paidAfter: 'The thanks move only after you both press “We met”.',
      noReason: 'We never ask why you are in a hurry, and they will not know.',
      ask: 'Ask on these terms',
    },
    signs: {
      title: 'How they can spot you',
      note: 'Only the person you match with sees the meeting point and the signs.',
      wear: 'Clothing or item',
      word: 'Passphrase',
    },
    form: {
      title: 'Can you wait? Post an offer.',
      sub: 'Someone in a hurry will see your terms and choose.',
      spot: 'Place',
      kind: 'Kind of line',
      line: 'Which line',
      lineExample: 'e.g. Platform 2, car 3',
      lineNote: 'Up to 40 characters. No money and no contact details.',
      sooner: 'How far ahead they can swap (1–60 min)',
      thanks: 'Thanks you want (1–20 min)',
      stay: 'How long you stay in line',
      stayFor: (n) => `${n} minutes from now`,
      meet: 'Where to meet',
      post: 'Post this offer',
    },
    deal: {
      waiting: { title: 'Your offer is up.', sub: 'Waiting for someone in a hurry to choose it.' },
      matched: { title: 'It’s a match.', sub: 'Go to the meeting point and look for the signs.' },
      expired: { title: 'Time ran out.', sub: 'Nobody chose this offer. No minutes moved.' },
      cancelled: { title: 'This swap is off.', sub: 'No minutes moved.' },
      done: {
        title: 'You swapped places.',
        sub: (role, n) =>
          role === 'hurrier'
            ? `You gave ${n} minutes as thanks.`
            : `You received ${n} minutes as thanks. Any loan was paid back first.`,
      },
      meet: 'Meeting point',
      partner: 'Look for',
      mine: 'What they see about you',
      bothPress: 'The thanks move once you both press “We met”.',
      simulatedPress: 'The simulated person presses together with you.',
      iMet: 'You pressed it. Waiting for the other person.',
      partnerMet: 'The other person pressed “We met”.',
      met: 'We met and swapped',
      cancel: 'Cancel',
      withdraw: 'Take the offer down',
      refresh: 'Check for news',
    },
  },
};
