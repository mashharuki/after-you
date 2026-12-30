import { z } from 'zod';

export const OpenAskBody = z
  .object({
    placeId: z.uuid(),
    needed: z.int().min(1).max(60).meta({ description: 'ほしい分数' }),
    borrow: z.boolean().default(false).meta({ description: '足りない分を未来の自分から借りる' }),
  })
  .meta({ id: 'OpenAskBody' });

export const Ask = z.object({ askId: z.uuid(), shareUrl: z.url() }).meta({ id: 'Ask' });

export const ApiError = z
  .object({ code: z.enum(['BAD_REQUEST', 'SIGN_IN_REQUIRED', 'NOT_YOUR_PLACE', 'UNAVAILABLE']), message: z.string() })
  .meta({ id: 'ApiError' });
export type ApiError = z.infer<typeof ApiError>;
