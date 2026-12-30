import type { Helper, MessageKey } from '@after-you/api-client';
import { askedMinutes, type Giver, mySlot, paidBy, type Scene, TRAIN_LEAVES_IN, waitOf } from './story';

const QUOTES: Record<MessageKey, string> = {
  coffee: '「コーヒー、ゆっくり飲めたよ」',
  cheer: '「がんばれ、わたし」',
};

export const COPY = {
  name: 'お先にどうぞ',
  place: 'After You　朝のカフェ',
  wait: 'あなたの待ち',
  saved: '貯めた時間',
  owed: '未来への借り',
  me: 'あなた',
  hurried: '急いでいる人',
  notForSale: '時間は売っていません。100万円でも1分も買えません。待った人だけが持てます。',
  offline: 'つながりませんでした。通信を確かめるか、少し待ってから、もう一度押してください。',
  footer:
    'この列に並んでいる人は、模擬の客です。入れ替わった順番と分は、データベースに本当に記録されます。名前やメールアドレスは聞きません。',
  actions: {
    hurry: '急いでいます',
    pay: 'お金を払って前に行く',
    accept: 'ありがとう、先に行く',
    wait: 'やっぱり待つ',
    calm: '今度は、だれかにゆずる',
    restart: '最初から見る',
    hurryAgain: '急いでいる日に戻る',
    retry: 'もう一度',
    ...QUOTES,
  },
  picture: (people: number, slot: number) => `カフェの列に並ぶ${people}人。あなたは前から${slot}番目です。`,
};

/** 記録された日時から言えることだけを言う */
function ago(then: Date, now: Date) {
  if (now.getTime() - then.getTime() < 3_600_000) return 'さっき';
  const midnight = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((midnight(now) - midnight(then)) / 86_400_000);
  if (days === 0) return '今日';
  if (days === 1) return 'きのう';
  return days % 7 === 0 ? `${days / 7}週間前` : `${days}日前`;
}

export function giversOf(helpers: Helper[], now: Date): Giver[] {
  const givers = new Map<string, Giver>();
  for (const helper of helpers) {
    const past = helper.kind === 'past_self';
    const name = `${past ? ago(new Date(helper.earnedAt), now) : '未来'}のあなた`;
    const same = givers.get(name);
    givers.set(name, {
      kind: helper.kind,
      name,
      minutes: helper.minutes + (same?.minutes ?? 0),
      message: same?.message ?? (past ? helper.message : null),
    });
  }
  return [...givers.values()];
}

type Told = { title: string; sub: string; said?: { quote?: string; from: string } };

const saidBy = ({ kind, name, message }: Giver): Told['said'] => {
  if (kind === 'future_self')
    return {
      quote: '「先に行って。今度、だれかにゆずって返してね」',
      from: 'まだ会ったことのない自分からの前借りです',
    };
  return message
    ? { quote: QUOTES[message], from: `${name}が、列でゆずったときに残した伝言です` }
    : { from: `${name}が、列でゆずって貯めた分です` };
};

const stillWaiting = (between: number) => (between > 0 ? `間の${between}人の待ち時間は変わりません。` : '');

export function tell(scene: Scene): Told {
  switch (scene.phase) {
    case 'welcome':
      return {
        title: `電車が出るまで、あと${TRAIN_LEAVES_IN}分。前に5人。`,
        sub: '知らない人に「先に行かせて」とは、なかなか言えません。',
      };
    case 'searching':
      return { title: 'だれかが、振り向きました。', sub: 'ゆずってくれる人を探しています。' };
    case 'met': {
      const [first] = scene.givers;
      return {
        title: `前に並んでいたのは、${first.name}。`,
        sub: `${scene.givers.map(({ name, minutes }) => `${name}が${minutes}分`).join('、')}、出してくれます。`,
        said: saidBy(first),
      };
    }
    case 'arrived': {
      const [was, now] = [waitOf(scene.before), waitOf(scene.after)];
      const paid = paidBy(scene.givers, was - now).map(
        ({ kind, name, minutes }) => `${minutes}分は${name}が${kind === 'past_self' ? '払い' : '貸し'}`,
      );
      return {
        title: `${now < TRAIN_LEAVES_IN ? '間に合います。' : '少し進みました。'}待ち時間は${was}分から${now}分に。`,
        sub: `今日入れ替わったのは、急いでいない${mySlot(scene.after) + 1}番目の人。${paid.join('、')}ました。${stillWaiting(
          mySlot(scene.before) - mySlot(scene.after) - 1,
        )}`,
        said: saidBy(scene.givers[0]),
      };
    }
    case 'limit':
      return {
        title: '前借りできるのは、20分まで。',
        sub: `未来のあなたから、もう${scene.line.wallet.owed}分借りています。だれかにゆずると、また頼めます。`,
      };
    case 'calm':
      return {
        title: '今度は、急いでいない日。',
        sub: `いちばん後ろの人が${askedMinutes(scene.line)}分ほしいそうです。ゆずるなら、いつかの自分に一言どうぞ。`,
      };
    case 'yielded': {
      const { before, after, message } = scene;
      const repaid = before.wallet.owed - after.wallet.owed;
      const saved = after.wallet.saved - before.wallet.saved;
      const title =
        repaid === 0
          ? `${saved}分が、未来のあなたへ旅立ちました。`
          : saved === 0
            ? `未来のあなたに、${repaid}分返しました。`
            : `未来のあなたに${repaid}分返し、${saved}分を貯めました。`;
      return {
        title,
        sub: `待ち時間は${waitOf(before)}分から${waitOf(after)}分に。${stillWaiting(mySlot(after) - mySlot(before) - 1)}`,
        // 伝言は貯まった分に付く。全部返済にまわると、どこにも残らない
        said:
          saved > 0
            ? { quote: QUOTES[message], from: '急いでいる日のあなたが、この伝言を受け取ります' }
            : { from: '今回はすべて返済にあてたので、伝言は残りません' },
      };
    }
  }
}
