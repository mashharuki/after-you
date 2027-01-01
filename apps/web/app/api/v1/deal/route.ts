import { MyDeal } from '@after-you/contract';
import { z } from 'zod';
import { dbRoute } from '@/lib/backend';

export const GET = dbRoute({ input: z.object({}), fn: 'my_deal', args: () => ({}), output: MyDeal, status: 200 });
