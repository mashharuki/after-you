import { CancelOfferBody, Deal } from '@after-you/contract';
import { z } from 'zod';
import { dbRoute } from '@/lib/backend';

export const POST = dbRoute({
  input: CancelOfferBody.extend({ id: z.uuid() }),
  fn: 'cancel_offer',
  args: ({ id, matchId }) => ({ p_offer: id, p_match: matchId }),
  output: Deal,
  status: 200,
});
