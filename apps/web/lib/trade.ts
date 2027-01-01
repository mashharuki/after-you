import {
  askOffer,
  cancelOffer,
  type Deal,
  enterCode,
  findOffers,
  leaveMessage,
  listSpots,
  myDeal,
  postOffer,
  renewCode,
} from '@after-you/api-client';
import { canRetry, explain } from './client';
import { isLive, type MarketEvent, type Trade } from './market';
import type { Note } from './story';

type Finished = Extract<MarketEvent, { type: 'finished' }>;

const showing = (deal: Deal): Finished => ({ type: 'finished', changes: { deal, view: { at: 'deal' } } });

const latest = async () => (await myDeal({ throwOnError: true })).data;

async function next(trade: Trade): Promise<Finished> {
  switch (trade.do) {
    case 'look': {
      const deal = await latest();
      if (deal && isLive(deal)) return showing(deal);
      const { data } = await findOffers({ body: {}, throwOnError: true });
      return { type: 'finished', changes: { deal, offers: data.offers } };
    }
    case 'search': {
      const { query, kind, free } = trade;
      const { data } = await findOffers({ body: { query, kind, free }, throwOnError: true });
      return { type: 'finished', changes: { offers: data.offers, view: { at: 'search' } } };
    }
    case 'prepare': {
      const { data: spots } = await listSpots({ throwOnError: true });
      return { type: 'finished', changes: { view: { at: 'post', spots } } };
    }
    case 'post':
      return showing((await postOffer({ body: trade.body, throwOnError: true })).data);
    case 'ask': {
      const { offer, wear } = trade;
      return showing((await askOffer({ path: { id: offer.offerId }, body: { wear }, throwOnError: true })).data);
    }
    case 'enter': {
      const { matchId: id, code } = trade;
      const { data } = await enterCode({ path: { id }, body: { code }, throwOnError: true });
      return data.status === 'matched' ? { ...showing(data), note: 'WRONG_CODE' } : showing(data);
    }
    case 'renew':
      return showing((await renewCode({ path: { id: trade.matchId }, throwOnError: true })).data);
    case 'cancel': {
      const { offerId: id, matchId } = trade;
      return showing((await cancelOffer({ path: { id }, body: { matchId }, throwOnError: true })).data);
    }
    case 'say': {
      const { offerId: id, message } = trade;
      return showing((await leaveMessage({ path: { id }, body: { message }, throwOnError: true })).data);
    }
    case 'refresh': {
      const deal = await latest();
      return deal ? showing(deal) : { type: 'finished', changes: { deal, view: { at: 'search' } } };
    }
  }
}

/** 返事だけが届かなかったときや、相手が先に動いたとき。サーバーにある今の約束を見せる */
const MOVED: Note[] = ['DEAL_IN_PROGRESS', 'DEAL_CHANGED', 'ASK_CLOSED'];

export async function trade(command: Trade): Promise<MarketEvent> {
  try {
    return await next(command);
  } catch (error) {
    const note = explain(error);
    if (MOVED.includes(note)) {
      const deal = await latest().catch(() => null);
      if (deal) return { ...showing(deal), note };
    }
    return { type: 'failed', note, retry: canRetry(note) ? command : null };
  }
}
