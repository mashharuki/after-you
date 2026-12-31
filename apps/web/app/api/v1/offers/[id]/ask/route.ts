import { AskOfferBody, Deal } from '@after-you/contract';
import { z } from 'zod';
import { dbRoute } from '@/lib/backend';

export const POST = dbRoute({
  input: AskOfferBody.extend({ id: z.uuid() }),
  fn: 'ask_offer',
  args: ({ id, signs }) => ({ p_offer: id, p_wear: signs.wear, p_word: signs.word }),
  output: Deal,
  status: 201,
});
