import { Deal } from '@after-you/contract';
import { z } from 'zod';
import { dbRoute } from '@/lib/backend';

export const POST = dbRoute({
  input: z.object({ id: z.uuid() }),
  fn: 'confirm_meeting',
  args: ({ id }) => ({ p_match: id }),
  output: Deal,
  status: 200,
});
