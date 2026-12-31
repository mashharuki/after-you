import { z } from 'zod';

export const MESSAGE_KEYS = ['coffee', 'cheer'] as const;
export const MessageKey = z.enum(MESSAGE_KEYS).meta({ id: 'MessageKey', description: '未来の自分への、決まった一言' });

export const Line = z
  .object({
    queueId: z.uuid(),
    minutesPerPerson: z.int().min(1).max(30),
    people: z.array(z.object({ placeId: z.uuid(), me: z.boolean() })).meta({ description: '前から順。名前は返さない' }),
    wallet: z.object({
      saved: z.int().min(0).meta({ description: 'ゆずって貯めた分' }),
      owed: z.int().min(0).max(20).meta({ description: '未来の自分に借りている分' }),
    }),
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

export const ErrorCode = z.enum([
  'BAD_REQUEST',
  'SIGN_IN_REQUIRED',
  'NOT_IN_LINE',
  'ALREADY_IN_LINE',
  'ALREADY_ASKING',
  'ASK_CLOSED',
  'LINE_MOVED',
  'NOBODY_CAN_YIELD',
  'UNAVAILABLE',
]);
export type ErrorCode = z.infer<typeof ErrorCode>;

export const ApiError = z
  .object({ code: ErrorCode })
  .meta({ id: 'ApiError', description: '説明の文は画面が言語ごとに持つ' });
export type ApiError = z.infer<typeof ApiError>;
