import { z } from 'zod';

export const MESSAGE_KEYS = ['coffee', 'cheer'] as const;
export const MessageKey = z.enum(MESSAGE_KEYS).meta({ id: 'MessageKey', description: '未来の自分への、決まった一言' });

const Wallet = z.object({
  saved: z.int().min(0).meta({ description: 'ゆずって貯めた分' }),
  owed: z.int().min(0).max(20).meta({ description: '未来の自分に借りている分' }),
});

export const Line = z
  .object({
    queueId: z.uuid(),
    minutesPerPerson: z.int().min(1).max(30),
    people: z.array(z.object({ placeId: z.uuid(), me: z.boolean() })).meta({ description: '前から順。名前は返さない' }),
    wallet: Wallet,
  })
  .meta({ id: 'Line' });
export type Line = z.infer<typeof Line>;

export const Helper = z
  .discriminatedUnion('kind', [
    z.object({
      kind: z.literal('past_self'),
      minutes: z.int().min(1),
      earnedAt: z.iso.datetime({ offset: true }),
      message: MessageKey.nullable(),
    }),
    z.object({ kind: z.literal('future_self'), minutes: z.int().min(1) }),
  ])
  .meta({ id: 'Helper' });
export type Helper = z.infer<typeof Helper>;

export const Ask = z
  .object({
    askId: z.uuid(),
    helpers: z.array(Helper).meta({ description: '分を出してくれた自分。古い順' }),
    yielderPlaceId: z.uuid().nullable().meta({ description: '集まった分で入れ替われる、いちばん前の人' }),
  })
  .meta({ id: 'Ask' });
export type Ask = z.infer<typeof Ask>;

export const StartDemoBody = z
  .object({ scene: z.enum(['hurry', 'calm']).meta({ description: 'hurry は急ぐ日、calm はゆずれる日' }) })
  .meta({ id: 'StartDemoBody' });

export const OpenAskBody = z
  .object({
    queueId: z.uuid(),
    needed: z.int().min(1).max(60).meta({ description: 'ほしい分数' }),
    borrow: z.boolean().default(false).meta({ description: '足りない分を未来の自分から借りる' }),
  })
  .meta({ id: 'OpenAskBody' });

export const YieldBody = z.object({ message: MessageKey }).meta({ id: 'YieldBody' });

const OfferKind = z.enum(['platform', 'counter', 'facility']).meta({
  id: 'OfferKind',
  description: 'platform は駅のホーム、counter はお店・レジ、facility は施設',
});
const MeetPoint = z.enum(['line_front', 'line_end', 'entrance', 'staff']).meta({ id: 'MeetPoint' });

/** 目印は決まった中から選ぶ。名前や連絡先が入らず、相手の言語でも読める */
const Signs = z
  .object({
    wear: z.enum(['red_top', 'blue_top', 'black_top', 'white_top', 'hat', 'yellow_bag']),
    word: z.enum(['penguin', 'melon', 'lighthouse', 'sunflower', 'umbrella', 'pancake']),
  })
  .meta({ id: 'Signs', description: '相手に見せる目印（服装と合言葉）。マッチした相手にだけ見せる' });

/** migrations の offers.line と同じ決まり。お金の話と連絡先は受け取らない */
const LineText = z
  .string()
  .trim()
  .min(1)
  .max(40)
  .regex(/^(?!.*([@¥￥$＄€]|:\/\/|[0-9０-９]{5}|[0-9０-９万千百][ 　]*円)).*$/)
  .meta({ description: 'どの列か。お金の話と連絡先は書けない' });

const Offer = z
  .object({
    offerId: z.uuid(),
    spot: z.object({ ja: z.string(), en: z.string(), lat: z.number(), lng: z.number() }),
    kind: OfferKind,
    line: z.string(),
    minutesSooner: z.int().min(1).max(60).meta({ description: '入れ替わると早くなる分' }),
    thanks: z.int().min(1).max(20).meta({ description: 'お礼の分' }),
    until: z.iso.datetime({ offset: true }).meta({ description: 'いつまで並ぶか' }),
    simulated: z.boolean().meta({ description: '模擬の人が出した、本人だけに見える条件' }),
  })
  .meta({ id: 'Offer', description: '出した人の名前、ID、目印、会う場所は含まない' });

const FoundOffer = Offer.extend({
  pay: z
    .object({ saved: z.int().min(0), borrowed: z.int().min(0) })
    .nullable()
    .meta({ description: 'お礼を自分の分と前借りのどちらで払うか。前借りの枠も足りなければ null' }),
}).meta({ id: 'FoundOffer' });

export const FoundOffers = z
  .object({ offers: z.array(FoundOffer).meta({ description: '早くなる順。時間切れは含まない' }) })
  .meta({ id: 'FoundOffers' });

const Match = z
  .object({
    matchId: z.uuid(),
    meet: MeetPoint,
    mine: Signs,
    partner: Signs,
    met: z
      .object({ me: z.boolean(), partner: z.boolean() })
      .meta({ description: '「会えた・入れ替わった」を押したか' }),
  })
  .meta({ id: 'Match' });

export const Deal = z
  .object({
    role: z.enum(['hurrier', 'yielder']).meta({ description: 'hurrier は急ぐ人、yielder は条件を出した人' }),
    status: z.enum(['waiting', 'matched', 'done', 'cancelled', 'expired']),
    offer: Offer,
    wallet: Wallet,
    match: Match.nullable().meta({ description: 'マッチしている間だけ入る' }),
  })
  .meta({ id: 'Deal', description: '本人から見た、いちばん新しい約束' });

/** 一度も条件を出したり選んだりしていなければ null */
export const MyDeal = Deal.nullable();

export const Spots = z
  .array(z.object({ key: z.string(), ja: z.string(), en: z.string() }))
  .meta({ id: 'Spots', description: '条件を出せる駅と施設' });

export const FindOffersBody = z
  .object({ query: z.string().max(60).default(''), kind: OfferKind.nullable().default(null) })
  .meta({ id: 'FindOffersBody' });

export const PostOfferBody = z
  .object({
    spot: z.string().min(1).max(40).meta({ description: 'Spots の key' }),
    kind: OfferKind,
    line: LineText,
    minutesSooner: z.int().min(1).max(60),
    thanks: z.int().min(1).max(20),
    stayMinutes: z.int().min(5).max(180).meta({ description: '今から何分並ぶか' }),
    meet: MeetPoint,
    signs: Signs,
  })
  .meta({ id: 'PostOfferBody' });

export const AskOfferBody = z.object({ signs: Signs }).meta({ id: 'AskOfferBody' });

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
  'NOT_ENOUGH_MINUTES',
  'UNAVAILABLE',
]);
export type ErrorCode = z.infer<typeof ErrorCode>;

export const ApiError = z
  .object({ code: ErrorCode })
  .meta({ id: 'ApiError', description: '説明の文は画面が言語ごとに持つ' });
export type ApiError = z.infer<typeof ApiError>;
