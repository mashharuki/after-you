import type { MessageKey } from '@after-you/api-client';
import { type Giver, type Note, TRAIN_LEAVES_IN, type When } from '../story';

const quotes: Record<MessageKey, string> = {
  coffee: '「コーヒー、ゆっくり飲めたよ」',
  cheer: '「がんばれ、わたし」',
};

const notes: Record<Note, string> = {
  OFFLINE: 'つながりませんでした。通信を確かめるか、少し待ってから、もう一度押してください。',
  NOT_FOR_SALE: '時間は売っていません。100万円でも1分も買えません。待った人だけが持てます。',
  BAD_REQUEST: '入力を確かめてください。',
  SIGN_IN_REQUIRED: '接続の期限が切れました。もう一度押してください。',
  NOT_IN_LINE: 'この列には、もう並んでいません。',
  ALREADY_IN_LINE: 'もう、ほかの列に並んでいます。',
  ALREADY_ASKING: 'もう、頼んでいる途中です。',
  ASK_CLOSED: 'この頼みは、もう終わっています。',
  LINE_MOVED: 'その間に、列が動きました。',
  NOBODY_CAN_YIELD: '今は、入れ替われる人がいません。',
  UNAVAILABLE: 'つながりませんでした。少し待ってから、もう一度押してください。',
};

function self(when: When) {
  switch (when.unit) {
    case 'future':
      return '未来のあなた';
    case 'now':
      return 'さっきのあなた';
    case 'today':
      return '今日のあなた';
    case 'yesterday':
      return 'きのうのあなた';
    case 'days':
      return `${when.count}日前のあなた`;
    case 'weeks':
      return `${when.count}週間前のあなた`;
  }
}

const unmoved = (between: number) => (between > 0 ? `間の${between}人の待ち時間は変わりません。` : '');

export const ja = {
  title: 'お先にどうぞ | After You',
  description: '急いでいる日に、過去か未来の自分が列に現れて、場所をゆずってくれます。',
  name: 'お先にどうぞ',
  minutes: (n: number) => `${n}分`,
  numbers: { wait: 'あなたの待ち', saved: '貯めた時間', owed: '未来への借り' },
  me: 'あなた',
  hurried: '急いでいる人',
  footer:
    'この列に並んでいる人は、模擬の客です。入れ替わった順番と分は、データベースに本当に記録されます。名前やメールアドレスは聞きません。',
  picture: (people: number, slot: number) => `カフェの列に並ぶ${people}人。あなたは前から${slot}番目です。`,
  actions: {
    hurry: '急いでいます',
    pay: 'お金を払って前に行く',
    accept: 'ありがとう、先に行く',
    wait: 'やっぱり待つ',
    calm: '今度は、だれかにゆずる',
    restart: '最初から見る',
    hurryAgain: '急いでいる日に戻る',
    retry: 'もう一度',
  },
  quotes,
  notes,
  self,
  welcome: {
    title: `電車が出るまで、あと${TRAIN_LEAVES_IN}分。前に5人。`,
    sub: '知らない人に「先に行かせて」とは、なかなか言えません。',
  },
  searching: { title: 'だれかが、振り向きました。', sub: 'ゆずってくれる人を探しています。' },
  met: {
    title: (who: When) => `前に並んでいたのは、${self(who)}。`,
    sub: (givers: Giver[]) =>
      `${givers.map(({ when, minutes }) => `${self(when)}が${minutes}分`).join('、')}、出してくれます。`,
  },
  arrived: {
    title: (was: number, now: number) =>
      `${now < TRAIN_LEAVES_IN ? '間に合います。' : '少し進みました。'}待ち時間は${was}分から${now}分に。`,
    sub: (slot: number, paid: Giver[], between: number) =>
      `今日入れ替わったのは、急いでいない${slot}番目の人。${paid
        .map(({ when, minutes }) => `${minutes}分は${self(when)}が${when.unit === 'future' ? '貸し' : '払い'}`)
        .join('、')}ました。${unmoved(between)}`,
  },
  limit: {
    title: '前借りできるのは、20分まで。',
    sub: (owed: number) => `未来のあなたから、もう${owed}分借りています。だれかにゆずると、また頼めます。`,
  },
  calm: {
    title: '今度は、急いでいない日。',
    sub: (asked: number) => `いちばん後ろの人が${asked}分ほしいそうです。ゆずるなら、いつかの自分に一言どうぞ。`,
  },
  yielded: {
    title: (repaid: number, saved: number) =>
      repaid === 0
        ? `${saved}分が、未来のあなたへ旅立ちました。`
        : saved === 0
          ? `未来のあなたに、${repaid}分返しました。`
          : `未来のあなたに${repaid}分返し、${saved}分を貯めました。`,
    sub: (was: number, now: number, between: number) => `待ち時間は${was}分から${now}分に。${unmoved(between)}`,
    kept: '急いでいる日のあなたが、この伝言を受け取ります',
    notKept: '今回はすべて返済にあてたので、伝言は残りません',
  },
  loan: {
    quote: '「先に行って。今度、だれかにゆずって返してね」',
    from: 'まだ会ったことのない自分からの前借りです',
  },
  gift: {
    withMessage: (who: When) => `${self(who)}が、列でゆずったときに残した伝言です`,
    silent: (who: When) => `${self(who)}が、列でゆずって貯めた分です`,
  },
};

export type Copy = typeof ja;
