import { Deal, PostOfferBody } from '@after-you/contract';
import { dbRoute } from '@/lib/backend';

export const POST = dbRoute({
  input: PostOfferBody,
  fn: 'post_offer',
  args: ({ spot, kind, line, minutesSooner, thanks, stayMinutes, meet, signs }) => ({
    p_spot: spot,
    p_kind: kind,
    p_line: line,
    p_sooner: minutesSooner,
    p_thanks: thanks,
    p_stay: stayMinutes,
    p_meet: meet,
    p_wear: signs.wear,
    p_word: signs.word,
  }),
  output: Deal,
  status: 201,
});
