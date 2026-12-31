import { Line } from '@after-you/contract';
import { z } from 'zod';
import { dbRoute } from '@/lib/backend';

export const POST = dbRoute({
  input: z.object({ id: z.uuid() }),
  fn: 'accept_by_demo',
  args: ({ id }) => ({ p_ask: id }),
  output: Line,
  status: 200,
});
