import { z } from 'zod';
import { dbRoute } from '@/lib/backend';

export const POST = dbRoute({
  input: z.object({ id: z.uuid() }),
  fn: 'close_ask',
  args: ({ id }) => ({ p_ask: id }),
  output: z.unknown(),
  status: 204,
});
