import type { Deal, MeetPoint, MessageKey, OfferKind, Wear } from '@after-you/api-client';
import { type Giver, type Note, PREVIEW_THANKS, TRAIN_LEAVES_IN, usdc, type When } from '../story';

const quotes: Record<MessageKey, string> = {
  coffee: '「コーヒー、ゆっくり飲めたよ」',
  cheer: '「がんばれ、わたし」',
};

const notes: Record<Note, string> = {
  OFFLINE: 'つながりませんでした。通信を確かめるか、少し待ってから、もう一度押してください。',
  NOT_FOR_SALE: 'USDC は買い足せません。だれかに「お先にどうぞ」と言った人だけが、貯められます。',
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
  DEAL_CHANGED: '押す前に、相手が動きました。今の様子を確かめて、もう一度選んでください。',
  WRONG_CODE: 'この番号では成立しませんでした。相手の画面に出ている番号を、もう一度確かめてください。',
  NOT_ENOUGH_USDC: 'お礼の USDC が足りません。だれかにゆずると貯まります。',
  UNAVAILABLE: 'つながりませんでした。少し待ってから、もう一度押してください。',
};

const kinds: Record<OfferKind, string> = { platform: '駅のホーム', counter: 'お店・レジ', facility: '施設' };

const meets: Record<MeetPoint, string> = {
  line_front: '列のいちばん前',
  line_end: '列のいちばん後ろ',
  entrance: '入口',
  staff: '係の人の近く',
};

const wears: Record<Wear, string> = {
  red_top: '赤い上着',
  blue_top: '青い上着',
  black_top: '黒い上着',
  white_top: '白い上着',
  hat: '帽子',
  yellow_bag: '黄色いかばん',
};

function self(when: When) {
  switch (when.unit) {
    case 'now':
      return 'ゆずったときのあなた';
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

const paying = (givers: Giver[]) => givers.map(({ when, amount }) => `${self(when)}が ${usdc(amount)} を`).join('、');

export const ja = {
  title: 'お先にどうぞ | After You',
  description: 'だれかにゆずったお礼を、急いでいる日の自分が使えます。払ってくれるのは、過去の自分です。',
  name: 'お先にどうぞ',
  minutes: (n: number) => `${n}分`,
  numbers: { wait: 'あなたの待ち', saved: 'ゆずって貯めた', trial: 'お試しの残り' },
  pretend: 'USDC はすべてお試しです。本物のお金ではなく、価値もありません。',
  me: 'あなた',
  hurried: '急いでいる人',
  footer:
    'この列に並んでいる人は、模擬の客です。入れ替わった順番と USDC の数字は、データベースに本当に記録されます。名前やメールアドレスは聞きません。',
  picture: (people: number, slot: number) => `カフェの列に並ぶ${people}人。あなたは前から${slot}番目です。`,
  actions: {
    giveWay: (quote: string) => `お先にどうぞ ${quote}`,
    busyDay: '急いでいる日へ',
    hurry: '急いでいます',
    topUp: 'USDC を買い足す',
    accept: 'ありがとう、先に行く',
    wait: 'やっぱり待つ',
    restart: '最初から見る',
    retry: 'もう一度',
  },
  quotes,
  notes,
  self,
  welcome: {
    title: '急いでいない日。いちばん後ろの人が、急いでいます。',
    sub: `場所を代わると、お礼は ${usdc(PREVIEW_THANKS)}。いつかの自分に残す一言を選んで、ゆずってください。`,
  },
  yielded: {
    title: (saved: number) => `${usdc(saved)} を、いつかの自分に残しました。`,
    sub: (was: number, now: number, between: number) => `待ち時間は${was}分から${now}分に。${unmoved(between)}`,
    kept: '急いでいる日のあなたが、この伝言を受け取ります',
  },
  busyDay: {
    title: `別の日。電車が出るまで、あと${TRAIN_LEAVES_IN}分。前に5人。`,
    sub: '知らない人に「先に行かせて」とは、なかなか言えません。',
  },
  searching: { title: 'だれかが、振り向きました。', sub: 'ゆずってくれる人を探しています。' },
  met: {
    title: '前の人がゆずります。お礼を払うのは、あの日のあなた。',
    sub: (amount: number) => `あなたがだれかにゆずって貯めた ${usdc(amount)} が、この人へのお礼になります。`,
    yielder: 'ゆずってくれる人',
  },
  arrived: {
    title: (was: number, now: number) =>
      `${now < TRAIN_LEAVES_IN ? '間に合います。' : '少し進みました。'}待ち時間は${was}分から${now}分に。`,
    sub: (slot: number, givers: Giver[], between: number) =>
      `今日入れ替わったのは、急いでいない${slot}番目の人。お礼は、${paying(givers)}払いました。${unmoved(between)}`,
  },
  short: {
    title: (missing: number) => `あと ${usdc(missing)} 足りません。`,
    sub: 'だれかにゆずると貯まります。急いでいない日から、もう一度どうぞ。',
  },
  gift: {
    withMessage: (who: When) => `${self(who)}が、いつかの自分に残した伝言です`,
    silent: (who: When) => `${self(who)}が、いつかの自分に残した USDC です`,
  },
  toast: { '@astryx.toast.dismiss': 'お知らせを閉じる', '@astryx.toast.viewport': 'お知らせ' },
  market: {
    open: '駅や施設で、待てる人を探す',
    pageTitle: '待てる人を探す | お先にどうぞ',
    story: '1人で試せる「お先にどうぞ」の話を見る',
    footer:
      '「模擬」と付いた条件は、試すためにアプリが用意したもので、本物の人ではありません。ほかは、使っている人が出した条件です。お礼の USDC はお試しで、本物のお金は使えません。名前やメールアドレスは聞きません。',
    simulated: '模擬',
    kinds,
    meets,
    wears,
    choose: '選んでください',
    back: '探す画面に戻る',
    until: (time: string) => `${time}まで`,
    terms: { sooner: '早くなる分', thanks: 'お礼', free: 'なし', until: '期限' },
    search: {
      title: '待てる人を、場所で探す。',
      sub: '「先にどうぞ」と言ってくれる人が、条件を出しています。',
      label: '駅名・施設名',
      example: '例：東京駅',
      go: '探す',
      hint: '何も入れずに探すと、出ている条件を全部見られます。',
      kind: '列の種類',
      all: 'すべて',
      count: (n: number, near: boolean) => `${n}件、${near ? '近い順' : '早くなる順'}`,
      only: (place: string, count: string) => `${place}：${count}`,
      allPlaces: '全部の場所に戻す',
      none: '今、ここで出ている条件はありません。場所か種類を変えてみてください。',
      sooner: (n: number) => `${n}分早くなる`,
      thanks: (amount: string) => `お礼 ${amount}`,
      noThanks: 'お礼なしでいいよ',
      free: 'お礼なしだけ',
      near: '現在地からの距離を出す',
      nearNote: '現在地はこの端末の中だけで使い、送りません。',
      nearFailed: '現在地が分かりませんでした。',
      away: (distance: string) => `約${distance}`,
      post: '待てるので、条件を出す',
      ongoing: '進んでいる約束を見る',
      ended: '前の約束の結果を見る',
    },
    map: {
      title: '待てる人の地図',
      canvas: '地図',
      and: '、',
      offers: (n: number) => `${n}件`,
      minutes: (n: number) => `${n}分早い`,
      upTo: (n: number) => `最大${n}分早い`,
      noThanks: 'お礼なし',
      partlySimulated: (n: number) => `うち模擬${n}件`,
      here: '現在地',
      everywhere: '地図で全部の場所を見る',
      note: '現在地は地図の会社にも送りません。地図を動かすと、見ている範囲は地図の会社に伝わります。',
      zoomIn: '拡大',
      zoomOut: '縮小',
      credit: '地図の出典',
      fingers: '地図は2本の指で動かせます',
      ctrl: 'Ctrl を押しながらスクロールすると拡大できます',
      command: '⌘ を押しながらスクロールすると拡大できます',
    },
    detail: {
      title: (n: number) => `${n}分早くなります。`,
      sub: '入れ替わるのは、あなたと相手の2人だけ。間の人は動きません。',
      picture: '列の図。あなたと相手の2人だけが入れ替わり、間の3人は動かない。人数は例です。',
      partner: '相手',
      between: '3人はそのまま',
      example: '図の人数は例です。',
      paidBy: ({ when, amount }: Giver) => `${self(when)}が ${usdc(amount)} を払います。`,
      paidByTrial: (amount: number) => `アプリが最初に渡したお試しから ${usdc(amount)} を払います。`,
      free: 'お礼はいりません。',
      paidAfter: 'お礼が動くのは、会って番号を確かめたあとです。',
      noReason: '急ぐ理由は聞きません。相手にも伝わりません。',
      ask: 'この条件でお願いする',
    },
    short: {
      title: (missing: string) => `あと ${missing} 足りません。`,
      sub: 'USDC は買い足せません。お礼なしの条件を選ぶか、待てる日にだれかへゆずると貯まります。',
      simulated: 'USDC は買い足せません。お礼なしの条件を選ぶか、1人で試せる話の中でゆずると貯まります。',
      free: 'お礼なしの条件を見る',
      story: 'ゆずる話を試す',
    },
    signs: {
      title: 'あなたの目印',
      note: '会う場所と服装は、マッチした相手にだけ見えます。',
      wear: '服装・持ち物',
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
      thanks: '欲しいお礼（0〜5.00 USDC、0.10 きざみ）',
      free: 'なし',
      stay: 'いつまで並ぶか',
      stayFor: (n: number) => `今から${n}分`,
      meet: '会う場所',
      post: 'この条件で出す',
    },
    deal: {
      waiting: {
        title: '条件を出しました。',
        sub: '急いでいる人が選ぶのを待っています。この画面を開いておくと、決まったときに自動で変わり、音でも知らせます。',
      },
      matched: { title: 'マッチしました。', sub: '会う場所へ行き、服装で相手を見つけてください。' },
      expired: { title: '期限が過ぎました。', sub: '選んだ人はいませんでした。USDC は動いていません。' },
      cancelled: { title: '取り消しになりました。', sub: 'USDC は動いていません。' },
      done: {
        title: '成立しました。',
        sub: (role: Deal['role'], thanks: number) =>
          thanks === 0
            ? 'お礼なしの、「お先にどうぞ」でした。'
            : role === 'hurrier'
              ? `お礼の ${usdc(thanks)} を渡しました。`
              : `お礼の ${usdc(thanks)} を受け取りました。`,
      },
      news: {
        matched: 'マッチしました！ 会う場所へ行ってください。',
        someoneElse: '別の相手に替わりました。服装を確かめてください。',
        waiting: 'マッチが取り消されました。次の人を待っています。',
        expired: '選ぶ人がいないまま、期限が過ぎました。',
        cancelled: '約束が取り消されました。',
        done: '番号が合いました。成立です！',
      },
      word: { ask: 'いつか急ぐ日の自分に、一言を残せます。', kept: 'と、いつかの自分に残しました。' },
      meet: '会う場所',
      partner: '相手の服装',
      mine: '相手に見えているあなたの服装',
      swapNow: '相手と場所を代わってください。',
      code: 'あなたの番号',
      show: '会えたら、この番号を相手に見せてください。相手が入力すると成立し、この画面が自動で変わります。会うまでは、だれにも教えないでください。',
      showSimulated:
        '会えたら、この番号を相手に見せます。模擬の相手は入力できないので、見せたことにして進めてください。',
      shown: '番号を見せた',
      spent:
        'まちがいが続いたので、前の番号は使えなくなりました。相手が目の前にいることを確かめてから、新しい番号を出してください。',
      renew: '新しい番号を出す',
      enter: '相手の画面に出ている4桁の番号',
      enterNote: '会えたら、相手の画面を見せてもらってください。番号が合うと成立です。',
      confirm: '成立させる',
      triesLeft: (n: number) => `この番号を試せるのは、あと${n}回です。`,
      askRenew:
        'まちがいが続いたので、この番号は使えなくなりました。相手に新しい番号を出してもらい、それを入力してください。',
      cancel: '取り消す',
      withdraw: '条件を取り下げる',
      refresh: '今の様子を見る',
      trySound: '音を試す',
      soundNote: '音が聞こえないときは、消音（マナーモード）と音量を確かめてください。',
    },
  },
};

export type Copy = typeof ja;
