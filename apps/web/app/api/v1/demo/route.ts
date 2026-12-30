import { Line, StartDemoBody } from '@after-you/contract';
import { dbRoute } from '@/lib/backend';

export const POST = dbRoute({
  input: StartDemoBody,
  fn: 'start_demo',
  args: ({ scene }) => ({ p_scene: scene }),
  output: Line,
  status: 201,
});
