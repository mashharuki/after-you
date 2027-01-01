import { Deal, EnterCodeBody } from '@after-you/contract';
import { z } from 'zod';
import { dbRoute } from '@/lib/backend';

export const POST = dbRoute({
  input: EnterCodeBody.extend({ id: z.uuid() }),
  fn: 'enter_code',
  args: ({ id, code }) => ({ p_match: id, p_code: code }),
  output: Deal,
  status: 200,
});
