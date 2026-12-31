import type { Deal, MeetPoint, MessageKey, OfferKind, Signs } from '@after-you/api-client';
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
  OFFER_GONE: 'この条件は、もう選べません。時間切れか、ほかの人が先に選びました。',
  DEAL_IN_PROGRESS: '進んでいる約束があります。先にそちらを終わらせてください。',
  NOT_ENOUGH_MINUTES: '前借りできる20分の枠が足りません。だれかにゆずると、また頼めます。',
  UNAVAILABLE: 'つながりませんでした。少し待ってから、もう一度押してください。',
};

const kinds: Record<OfferKind, string> = { platform: '駅のホーム', counter: 'お店・レジ', facility: '施設' };

const meets: Record<MeetPoint, string> = {
  line_front: '列のいちばん前',
  line_end: '列のいちばん後ろ',
  entrance: '入口',
  staff: '係の人の近く',
};

const wears: Record<Signs['wear'], string> = {
  red_top: '赤い上着',
  blue_top: '青い上着',
  black_top: '黒い上着',
  white_top: '白い上着',
  hat: '帽子',
  yellow_bag: '黄色いかばん',
};

// 相手が英語の画面を見ていても声で通じるように、両方の言葉を出す
const words: Record<Signs['word'], string> = {
  penguin: 'ペンギン（Penguin）',
  melon: 'メロン（Melon）',
  lighthouse: '灯台（Lighthouse）',
  sunflower: 'ひまわり（Sunflower）',
  umbrella: 'かさ（Umbrella）',
  pancake: 'ホットケーキ（Pancake）',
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
  market: {
    open: '駅や施設で、待てる人を探す',
    pageTitle: '待てる人を探す | お先にどうぞ',
    story: '1人で試せる「お先にどうぞ」の話を見る',
    footer:
      '「模擬」と付いた条件は、試すためにアプリが用意したもので、本物の人ではありません。ほかは、使っている人が出した条件です。お礼は分だけで、お金は使えません。名前やメールアドレスは聞きません。',
    simulated: '模擬',
    kinds,
    meets,
    wears,
    words,
    choose: '選んでください',
    back: '探す画面に戻る',
    until: (time: string) => `${time}まで`,
    terms: { sooner: '早くなる分', thanks: 'お礼', until: '期限' },
    search: {
      title: '待てる人を、場所で探す。',
      sub: '「先にどうぞ」と言ってくれる人が、条件を出しています。',
      label: '駅名・施設名',
      example: '例：東京駅',
      go: '探す',
      hint: '何も入れずに探すと、出ている条件を全部見られます。',
      kind: '列の種類',
      all: 'すべて',
      count: (n: number) => `${n}件、早くなる順`,
      none: '今、ここで出ている条件はありません。場所か種類を変えてみてください。',
      sooner: (n: number) => `${n}分早くなる`,
      thanks: (n: number) => `お礼${n}分`,
      near: '現在地からの距離を出す',
      nearNote: '現在地はこの端末の中だけで使い、送りません。',
      nearFailed: '現在地が分かりませんでした。',
      away: (distance: string) => `約${distance}`,
      post: '待てるので、条件を出す',
      ongoing: '進んでいる約束を見る',
    },
    detail: {
      title: (n: number) => `${n}分早くなります。`,
      sub: '入れ替わるのは、あなたと相手の2人だけ。間の人は動きません。',
      picture: '列の図。あなたと相手の2人だけが入れ替わり、間の3人は動かない。人数は例です。',
      partner: '相手',
      between: '3人はそのまま',
      example: '図の人数は例です。',
      paidBySaved: 'お礼は、あなたが貯めた分から払います。',
      paidByLoan: (n: number) => `お礼のうち${n}分は、未来のあなたが貸してくれます。`,
      paidAfter: 'お礼が動くのは、2人とも「会えた」と押したあとです。',
      noReason: '急ぐ理由は聞きません。相手にも伝わりません。',
      ask: 'この条件でお願いする',
    },
    signs: {
      title: 'あなたの目印',
      note: '会う場所と目印は、マッチした相手にだけ見えます。',
      wear: '服装・持ち物',
      word: '合言葉',
    },
    form: {
      title: '待てるなら、条件を出す。',
      sub: '急いでいる人が、あなたの条件を見て選びます。',
      spot: '場所',
      kind: '列の種類',
      line: 'どの列か',
      lineExample: '例：2番線 3号車',
      lineNote: '40文字まで。お金の話と連絡先は書けません。',
      sooner: '何分前と入れ替われるか（1〜60分）',
      thanks: '欲しいお礼（1〜20分）',
      stay: 'いつまで並ぶか',
      stayFor: (n: number) => `今から${n}分`,
      meet: '会う場所',
      post: 'この条件で出す',
    },
    deal: {
      waiting: { title: '条件を出しました。', sub: '急いでいる人が選ぶのを待っています。' },
      matched: { title: 'マッチしました。', sub: '会う場所へ行き、目印で相手を見つけてください。' },
      expired: { title: '期限が過ぎました。', sub: '選んだ人はいませんでした。分は動いていません。' },
      cancelled: { title: '取り消しになりました。', sub: '分は動いていません。' },
      done: {
        title: '入れ替わりました。',
        sub: (role: Deal['role'], n: number) =>
          role === 'hurrier'
            ? `お礼の${n}分を渡しました。`
            : `お礼の${n}分を受け取りました。借りがあれば、先に返しています。`,
      },
      meet: '会う場所',
      partner: '相手の目印',
      mine: '相手に見えているあなたの目印',
      bothPress: '2人とも「会えた」と押すと、お礼の分が動きます。',
      simulatedPress: '模擬の相手は、あなたが押すと一緒に押します。',
      iMet: 'あなたは押しました。相手が押すのを待っています。',
      partnerMet: '相手は「会えた」と押しました。',
      met: '会えた・入れ替わった',
      cancel: '取り消す',
      withdraw: '条件を取り下げる',
      refresh: '今の様子を見る',
    },
  },
};

export type Copy = typeof ja;
