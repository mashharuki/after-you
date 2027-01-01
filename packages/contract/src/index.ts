import { z } from 'zod';

export const MESSAGE_KEYS = ['coffee', 'cheer'] as const;
export const MessageKey = z.enum(MESSAGE_KEYS).meta({ id: 'MessageKey', description: '未来の自分への、決まった一言' });

/** USDC はすべてお試しで、本物のお金ではない */
const Usdc = z.int().min(0).meta({ description: '100万分の1 USDC の整数。500000 が 0.50 USDC' });

const Wallet = z.object({
  saved: Usdc.meta({ description: 'ゆずって貯めた USDC' }),
  trial: Usdc.meta({ description: 'アプリが最初に一度だけ渡した USDC の残り' }),
});

export const Line = z
  .object({
    queueId: z.uuid(),
    minutesPerPerson: z.int().min(1).max(30),
    thanks: Usdc.nullable().meta({ description: '自分がゆずると受け取るお礼。ゆずる場面でなければ null' }),
    people: z.array(z.object({ placeId: z.uuid(), me: z.boolean() })).meta({ description: '前から順。名前は返さない' }),
    wallet: Wallet,
  })
  .meta({ id: 'Line' });
export type Line = z.infer<typeof Line>;

const PastSelf = z
  .object({
    kind: z.literal('past_self'),
    amount: Usdc,
    earnedAt: z.iso.datetime({ offset: true }),
    message: MessageKey.nullable(),
  })
  .meta({ id: 'PastSelf' });

const Trial = z.object({ kind: z.literal('trial'), amount: Usdc }).meta({ id: 'Trial' });

export const Ask = z
  .object({
    askId: z.uuid(),
    thanks: Usdc.meta({ description: 'ゆずる人が決めたお礼' }),
    missing: Usdc.meta({ description: '足りない額' }),
    helpers: z.array(PastSelf).meta({ description: '払ってくれる過去の自分。古い順' }),
    yielderPlaceId: z.uuid().nullable().meta({ description: '入れ替われる、いちばん前の人。足りなければ null' }),
  })
  .meta({ id: 'Ask' });
export type Ask = z.infer<typeof Ask>;

export const StartDemoBody = z
  .object({ scene: z.enum(['hurry', 'calm']).meta({ description: 'hurry は急ぐ日、calm はゆずれる日' }) })
  .meta({ id: 'StartDemoBody' });

export const OpenAskBody = z.object({ queueId: z.uuid() }).meta({ id: 'OpenAskBody' });

export const MessageBody = z.object({ message: MessageKey }).meta({ id: 'MessageBody' });

const OfferKind = z.enum(['platform', 'counter', 'facility']).meta({
  id: 'OfferKind',
  description: 'platform は駅のホーム、counter はお店・レジ、facility は施設',
});
const MeetPoint = z.enum(['line_front', 'line_end', 'entrance', 'staff']).meta({ id: 'MeetPoint' });

/** 目印は決まった中から選ぶ。名前や連絡先が入らず、相手の言語でも読める */
const Wear = z
  .enum(['red_top', 'blue_top', 'black_top', 'white_top', 'hat', 'yellow_bag'])
  .meta({ id: 'Wear', description: '相手に見せる目印（服装・持ち物）。マッチした相手にだけ見せる' });

/** migrations の offers.line と同じ決まり。お金の話と連絡先は受け取らない */
const LineText = z
  .string()
  .trim()
  .min(1)
  .max(40)
  .regex(
    /^(?!.*([@＠¥￥$＄€]|[uU][sS][dD]|:\/\/|[0-9０-９]{5}|[0-9０-９](?:[-‐-―−－ー.．・()（） 　]*[0-9０-９]){8}|[0-9０-９万千百][ 　]*円)).*$/,
  )
  .meta({ description: 'どの列か。お金の話と連絡先は書けない' });

const Thanks = z
  .int()
  .min(0)
  .max(5_000_000)
  .multipleOf(100_000)
  .meta({ description: 'ゆずる人が決めるお礼。0〜5.00 USDC を 0.10 きざみで。0 はお礼なし' });

const Offer = z
  .object({
    offerId: z.uuid(),
    spot: z.object({ ja: z.string(), en: z.string(), lat: z.number(), lng: z.number() }),
    kind: OfferKind,
    line: z.string(),
    minutesSooner: z.int().min(1).max(60).meta({ description: '入れ替わると早くなる分' }),
    thanks: Thanks,
    until: z.iso.datetime({ offset: true }).meta({ description: 'いつまで並ぶか' }),
    simulated: z.boolean().meta({ description: '模擬の人が出した、本人だけに見える条件' }),
  })
  .meta({ id: 'Offer', description: '出した人の名前、ID、目印、会う場所は含まない' });

const FoundOffer = Offer.extend({
  pay: z.object({ helpers: z.array(z.discriminatedUnion('kind', [PastSelf, Trial])), missing: Usdc }).meta({
    description: 'お礼をだれがいくら払うか。ゆずって貯めた分を古い順に使い、お試しは最後。missing は足りない額',
  }),
}).meta({ id: 'FoundOffer' });

export const FoundOffers = z
  .object({ offers: z.array(FoundOffer).meta({ description: '早くなる順。時間切れは含まない' }) })
  .meta({ id: 'FoundOffers' });

const Match = z
  .object({
    matchId: z.uuid(),
    meet: MeetPoint,
    mine: Wear,
    partner: Wear,
    code: z.string().nullable().meta({
      description: '会えたときに見せる4桁の番号。払う側（hurrier）にだけ返す。まちがいが続いて使えなくなると null',
    }),
    triesLeft: z.int().min(0).max(5).meta({ description: 'この番号を、あと何回まちがえられるか' }),
  })
  .meta({ id: 'Match' });

export const Deal = z
  .object({
    role: z.enum(['hurrier', 'yielder']).meta({ description: 'hurrier は急ぐ人、yielder は条件を出した人' }),
    status: z.enum(['waiting', 'matched', 'done', 'cancelled', 'expired']),
    offer: Offer,
    wallet: Wallet,
    message: MessageKey.nullable().meta({ description: '届いたお礼に付けた、いつかの自分への一言' }),
    match: Match.nullable().meta({ description: 'マッチしている間だけ入る' }),
  })
  .meta({ id: 'Deal', description: '本人から見た、いちばん新しい約束' });

/** 一度も条件を出したり選んだりしていなければ null */
export const MyDeal = Deal.nullable();

export const Spots = z
  .array(z.object({ key: z.string(), ja: z.string(), en: z.string() }))
  .meta({ id: 'Spots', description: '条件を出せる駅と施設' });

export const FindOffersBody = z
  .object({
    query: z.string().max(60).default(''),
    kind: OfferKind.nullable().default(null),
    free: z.boolean().default(false).meta({ description: 'お礼なしの条件だけに絞る' }),
  })
  .meta({ id: 'FindOffersBody' });

export const PostOfferBody = z
  .object({
    spot: z.string().min(1).max(40).meta({ description: 'Spots の key' }),
    kind: OfferKind,
    line: LineText,
    minutesSooner: z.int().min(1).max(60),
    thanks: Thanks,
    stayMinutes: z.int().min(5).max(180).meta({ description: '今から何分並ぶか' }),
    meet: MeetPoint,
    wear: Wear,
  })
  .meta({ id: 'PostOfferBody' });

export const AskOfferBody = z.object({ wear: Wear }).meta({ id: 'AskOfferBody' });

export const EnterCodeBody = z
  .object({
    code: z
      .string()
      .regex(/^[0-9]{4}$/)
      .nullable()
      .meta({ description: '相手の画面に出ている番号。模擬の相手に見せたときは null' }),
  })
  .meta({ id: 'EnterCodeBody' });

export const CancelOfferBody = z
  .object({ matchId: z.uuid().nullable().meta({ description: '画面に出ていたマッチ。まだ無ければ null' }) })
  .meta({ id: 'CancelOfferBody' });

export const ErrorCode = z.enum([
  'BAD_REQUEST',
  'SIGN_IN_REQUIRED',
  'NOT_IN_LINE',
  'ALREADY_IN_LINE',
  'ALREADY_ASKING',
  'ASK_CLOSED',
  'LINE_MOVED',
  'NOBODY_CAN_YIELD',
  'OFFER_GONE',
  'DEAL_IN_PROGRESS',
  'DEAL_CHANGED',
  'NOT_ENOUGH_USDC',
  'UNAVAILABLE',
]);
export type ErrorCode = z.infer<typeof ErrorCode>;

export const ApiError = z
  .object({ code: ErrorCode })
  .meta({ id: 'ApiError', description: '説明の文は画面が言語ごとに持つ' });
export type ApiError = z.infer<typeof ApiError>;
