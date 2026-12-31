import { Deal, MessageBody } from '@after-you/contract';
import { z } from 'zod';
import { dbRoute } from '@/lib/backend';

export const POST = dbRoute({
  input: MessageBody.extend({ id: z.uuid() }),
  fn: 'leave_message',
  args: ({ id, message }) => ({ p_offer: id, p_message: message }),
  output: Deal,
  status: 200,
});
