import { FindOffersBody, FoundOffers } from '@after-you/contract';
import { dbRoute } from '@/lib/backend';

export const POST = dbRoute({
  input: FindOffersBody,
  fn: 'find_offers',
  args: ({ query, kind, free }) => ({ p_query: query, p_kind: kind, p_free: free }),
  output: FoundOffers,
  status: 200,
});
