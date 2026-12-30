import { Ask, OpenAskBody } from '@after-you/contract';
import { dbRoute } from '@/lib/backend';

export const POST = dbRoute({
  input: OpenAskBody,
  fn: 'ask_in_line',
  args: ({ queueId, needed, borrow }) => ({ p_queue: queueId, p_needed: needed, p_borrow: borrow }),
  output: Ask,
  status: 201,
});
