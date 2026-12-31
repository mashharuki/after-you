import { Line, MessageBody } from '@after-you/contract';
import { z } from 'zod';
import { dbRoute } from '@/lib/backend';

export const POST = dbRoute({
  input: MessageBody.extend({ id: z.uuid() }),
  fn: 'yield_in_demo',
  args: ({ id, message }) => ({ p_queue: id, p_message: message }),
  output: Line,
  status: 200,
});
