import { Ask, OpenAskBody } from '@after-you/contract';
import { dbRoute } from '@/lib/backend';

export const POST = dbRoute({
  input: OpenAskBody,
  fn: 'ask_in_line',
  args: ({ queueId }) => ({ p_queue: queueId }),
  output: Ask,
  status: 201,
});
