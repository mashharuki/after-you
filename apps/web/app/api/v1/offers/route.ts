import { Deal, PostOfferBody } from '@after-you/contract';
import { dbRoute } from '@/lib/backend';

export const POST = dbRoute({
  input: PostOfferBody,
  fn: 'post_offer',
  args: ({ spot, kind, line, minutesSooner, thanks, stayMinutes, meet, wear }) => ({
    p_spot: spot,
    p_kind: kind,
    p_line: line,
    p_sooner: minutesSooner,
    p_thanks: thanks,
    p_stay: stayMinutes,
    p_meet: meet,
    p_wear: wear,
  }),
  output: Deal,
  status: 201,
});
