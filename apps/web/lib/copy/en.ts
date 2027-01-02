import { type Giver, PREVIEW_THANKS, TRAIN_LEAVES_IN, usdc, type When } from '../story';
import type { Copy } from './ja';

const ago = (count: number, unit: string) => `${count} ${unit}${count === 1 ? '' : 's'} ago`;

function self(when: When) {
  switch (when.unit) {
    case 'now':
      return 'your earlier self';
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
const each = (givers: Giver[]) => givers.map(({ when, amount }) => `${usdc(amount)} from ${self(when)}`).join('; ');
const unmoved = (between: number) =>
  between > 0 ? ` The ${between === 1 ? 'person' : `${between} people`} in between wait no longer than before.` : '';

export const en: Copy = {
  title: 'After You',
  description: 'Let someone go first today. On a day you are in a hurry, your past self pays the thanks for you.',
  name: 'After You',
  minutes: (n) => `${n} min`,
  numbers: { wait: 'Your wait', saved: 'Saved by yielding', trial: 'Trial left' },
  pretend: 'All USDC here is for trial. It is not real money and has no value.',
  me: 'You',
  hurried: 'In a hurry',
  footer:
    'The other people in this line are simulated. The order and the USDC numbers are really recorded in a database. We never ask for your name or email.',
  picture: (people, slot) => `${people} people in line at a café. You are number ${slot} from the front.`,
  actions: {
    giveWay: (quote) => `After you. ${quote}`,
    busyDay: 'On to a busy day',
    hurry: 'I’m in a hurry',
    topUp: 'Top up USDC',
    accept: 'Thanks, I’ll go ahead',
    wait: 'I’ll wait after all',
    restart: 'Start over',
    retry: 'Try again',
  },
  quotes: { coffee: '“I got to enjoy my coffee.”', cheer: '“You can do this, me.”' },
  notes: {
    OFFLINE: 'Could not connect. Check your connection, or wait a moment and try again.',
    NOT_FOR_SALE: 'You can’t top up USDC. Only people who let someone go first can save it.',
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
    DEAL_CHANGED: 'Things changed before you pressed. Check how it stands now and choose again.',
    WRONG_CODE: 'That number did not work. Check the number on the other person’s screen again.',
    NOT_ENOUGH_USDC: 'You don’t have enough USDC for the thanks. Let someone go first to save some.',
    UNAVAILABLE: 'Could not connect. Wait a moment and try again.',
  },
  self,
  welcome: {
    title: 'No hurry today. The last person in line is.',
    sub: `Swap places and the thanks are ${usdc(PREVIEW_THANKS)}. Pick a word to leave for a later you, and let them go first.`,
  },
  yielded: {
    title: (saved) => `You left ${usdc(saved)} for a later you.`,
    sub: (was, now, between) => `Your wait went from ${was} to ${now} minutes.${unmoved(between)}`,
    kept: 'You will hear this on a day when you are in a hurry',
  },
  busyDay: {
    title: `Another day. Your train leaves in ${TRAIN_LEAVES_IN} minutes. Five people are ahead of you.`,
    sub: 'It is hard to ask a stranger, “Could I go first?”',
  },
  searching: { title: 'Someone turned around.', sub: 'Looking for someone who can let you go first.' },
  met: {
    title: 'The person ahead lets you go first. Your past self pays the thanks.',
    sub: (amount) => `The ${usdc(amount)} you saved by letting someone go first will go to this person.`,
    yielder: 'Lets you go first',
  },
  arrived: {
    title: (was, now) =>
      `${now < TRAIN_LEAVES_IN ? 'You’ll make it.' : 'You moved up.'} Your wait went from ${was} to ${now} minutes.`,
    sub: (slot, givers, between) =>
      `Number ${slot} in line, who was not in a hurry, swapped with you today and got ${each(givers)}.${unmoved(between)}`,
  },
  short: {
    title: (missing) => `You are ${usdc(missing)} short.`,
    sub: 'Let someone go first to save some. Start again from a day without a hurry.',
  },
  gift: {
    withMessage: (who) => `${capital(self(who))}: the message you left for a later you`,
    silent: (who) => `${capital(self(who))}: USDC you left for a later you`,
  },
  toast: { '@astryx.toast.dismiss': 'Close this news', '@astryx.toast.viewport': 'News' },
  market: {
    open: 'Find someone who can wait, by station or place',
    pageTitle: 'Find someone who can wait | After You',
    story: 'See the After You story you can try alone',
    footer:
      'Offers marked “Simulated” are prepared by the app for you to try, not posted by real people. All other offers come from people using the app. Thanks are paid in trial USDC, never in real money. We never ask for your name or email.',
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
    choose: 'Choose one',
    back: 'Back to search',
    until: (time) => `Until ${time}`,
    terms: { sooner: 'Time gained', thanks: 'Thanks', free: 'None', until: 'Deadline' },
    search: {
      title: 'Find someone who can wait.',
      sub: 'People who can say “after you” have posted their terms.',
      label: 'Station or place',
      example: 'e.g. Tokyo Station',
      go: 'Search',
      hint: 'Leave it empty to see every open offer.',
      kind: 'Kind of line',
      all: 'All',
      count: (n, near) => `${n} ${n === 1 ? 'offer' : 'offers'}, ${near ? 'nearest' : 'most time gained'} first`,
      only: (place, count) => `${place}: ${count}`,
      allPlaces: 'Show every place again',
      none: 'No open offers here right now. Try another place or kind.',
      sooner: (n) => `${n} min sooner`,
      thanks: (amount) => `Thanks: ${amount}`,
      noThanks: 'No thanks needed',
      free: 'Free only',
      near: 'Show distance from here',
      nearNote: 'Your location stays on this device and is never sent.',
      nearFailed: 'Could not find your location.',
      away: (distance) => `About ${distance}`,
      post: 'I can wait: post an offer',
      ongoing: 'See your swap in progress',
      ended: 'See how your last swap ended',
    },
    map: {
      title: 'Map of open offers',
      canvas: 'Map',
      and: ', ',
      offers: (n) => `${n} offers`,
      minutes: (n) => `${n} min`,
      upTo: (n) => `up to ${n} min`,
      noThanks: 'No thanks',
      partlySimulated: (n) => `${n} simulated`,
      here: 'You are here',
      everywhere: 'See every place on the map',
      note: 'Your location is not sent to the map provider either. Moving the map tells the provider which area you are looking at.',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      credit: 'Map sources',
      fingers: 'Use two fingers to move the map',
      ctrl: 'Hold Ctrl and scroll to zoom',
      command: 'Hold ⌘ and scroll to zoom',
    },
    detail: {
      title: (n) => `You get in ${n} minutes sooner.`,
      sub: 'Only the two of you change places. Everyone in between stays put.',
      picture:
        'A line of people. Only you and the other person change places; the three in between stay. The number of people is an example.',
      partner: 'Them',
      between: 'These 3 stay',
      example: 'The number of people in the picture is an example.',
      paidBy: ({ when, amount }) => `${capital(self(when))}: pays ${usdc(amount)}.`,
      paidByTrial: (amount) => `The trial USDC from the app pays ${usdc(amount)}.`,
      free: 'They ask for nothing in return.',
      paidAfter: 'The thanks move only after you meet and the number is checked.',
      noReason: 'We never ask why you are in a hurry, and they will not know.',
      ask: 'Ask on these terms',
    },
    short: {
      title: (missing) => `You are ${missing} short.`,
      sub: 'You can’t top up USDC. Choose an offer that asks for nothing, or save some by letting someone go first when you can wait.',
      simulated:
        'You can’t top up USDC. Choose an offer that asks for nothing, or save some by letting someone go first in the story you can try alone.',
      free: 'See offers that ask for nothing',
      story: 'Try the story and give up a place',
    },
    signs: {
      title: 'How they can spot you',
      note: 'Only the person you match with sees the meeting point and what you wear.',
      wear: 'Clothing or item',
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
      thanks: 'Thanks you want (0–5.00 USDC, in steps of 0.10)',
      free: 'None',
      stay: 'How long you stay in line',
      stayFor: (n) => `${n} minutes from now`,
      meet: 'Where to meet',
      post: 'Post this offer',
    },
    deal: {
      waiting: {
        title: 'Your offer is up.',
        sub: 'Waiting for someone in a hurry to choose it. Keep this screen open: it changes by itself and makes a sound when they do.',
      },
      matched: { title: 'It’s a match.', sub: 'Go to the meeting point and look for what they wear.' },
      expired: { title: 'Time ran out.', sub: 'Nobody chose this offer. No USDC moved.' },
      cancelled: { title: 'This swap is off.', sub: 'No USDC moved.' },
      done: {
        title: 'The swap is confirmed.',
        sub: (role, thanks) =>
          thanks === 0
            ? 'It was a free “after you”.'
            : role === 'hurrier'
              ? `You gave ${usdc(thanks)} as thanks.`
              : `You received ${usdc(thanks)} as thanks.`,
      },
      news: {
        matched: 'It’s a match! Go to the meeting point.',
        someoneElse: 'You have a new match. Check what they wear.',
        waiting: 'The match is off. Waiting for the next person.',
        expired: 'Time is up, and nobody chose your offer.',
        cancelled: 'Your swap was called off.',
        done: 'The number is right. You have a swap!',
      },
      word: { ask: 'Leave a word for yourself on a busy day.', kept: 'That is waiting for a later you.' },
      meet: 'Meeting point',
      partner: 'Look for',
      mine: 'What they see about you',
      swapNow: 'Now change places with the other person.',
      code: 'Your number',
      show: 'When you meet, show this number. Once they enter it, the swap is confirmed and this screen changes by itself. Don’t tell anyone before you meet.',
      showSimulated:
        'When you meet, you show this number. The simulated person can’t type, so go on as if you had shown it.',
      shown: 'I showed the number',
      spent:
        'This number stopped working after too many wrong tries. Make sure the other person is in front of you, then show a new one.',
      renew: 'Show a new number',
      enter: 'The 4-digit number on their screen',
      enterNote: 'When you meet, ask to see their screen. The right number confirms the swap.',
      confirm: 'Confirm the swap',
      triesLeft: (n) => `${n} ${n === 1 ? 'try' : 'tries'} left with this number.`,
      askRenew:
        'This number stopped working after too many wrong tries. Ask the other person to show a new number, then enter that one.',
      cancel: 'Cancel',
      withdraw: 'Take the offer down',
      refresh: 'Check for news',
      trySound: 'Try the sound',
      soundNote: 'No sound? Check silent mode and the volume.',
    },
  },
};
