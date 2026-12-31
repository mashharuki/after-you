import { FindOffersBody, FoundOffers } from '@after-you/contract';
import { dbRoute } from '@/lib/backend';

export const POST = dbRoute({
  input: FindOffersBody,
  fn: 'find_offers',
  args: ({ query, kind }) => ({ p_query: query, p_kind: kind }),
  output: FoundOffers,
  status: 200,
});
