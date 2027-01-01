import { Spots } from '@after-you/contract';
import { z } from 'zod';
import { dbRoute } from '@/lib/backend';

export const GET = dbRoute({ input: z.object({}), fn: 'list_spots', args: () => ({}), output: Spots, status: 200 });
