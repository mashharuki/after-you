import type { Deal, FoundOffer, MessageKey, Offer, OfferKind, PostOfferBody, Spots, Wear } from '@after-you/api-client';
import type { Note } from './story';

type Search = { query: string; kind: OfferKind | null; free: boolean };

export type View =
  { at: 'search' } | { at: 'detail'; offer: FoundOffer } | { at: 'post'; spots: Spots } | { at: 'deal' };

export type Trade =
  | { do: 'look' }
  | ({ do: 'search' } & Search)
  | { do: 'prepare' }
  | { do: 'post'; body: PostOfferBody }
  | { do: 'ask'; offer: FoundOffer; wear: Wear }
  /** code が null なら、模擬の相手に番号を見せた */
  | { do: 'enter'; matchId: string; code: string | null }
  | { do: 'renew'; matchId: string }
  | { do: 'cancel'; offerId: string; matchId: string | null }
  | { do: 'say'; offerId: string; message: MessageKey }
  | { do: 'refresh' };

type Status =
  { kind: 'ready'; note?: Note | undefined } | { kind: 'busy' } | { kind: 'failed'; note: Note; retry: Trade | null };

export type Market = {
  search: Search;
  /** まだ一度も探していなければ null */
  offers: FoundOffer[] | null;
  deal: Deal | null;
  view: View;
  status: Status;
};

type Changes = Partial<Pick<Market, 'offers' | 'deal' | 'view'>>;

export type MarketEvent =
  | { type: 'started'; trade: Trade }
  | { type: 'finished'; changes: Changes; note?: Note }
  | { type: 'failed'; note: Note; retry: Trade | null }
  /** 見ている画面はそのままで、約束だけが分かった */
  | { type: 'learned'; deal: Deal | null }
  | { type: 'opened'; view: View };

export const OPENING: Market = {
  search: { query: '', kind: null, free: false },
  offers: null,
  deal: null,
  view: { at: 'search' },
  status: { kind: 'ready' },
};

export function reduceMarket(market: Market, event: MarketEvent): Market {
  switch (event.type) {
    case 'started': {
      const { trade } = event;
      const search = trade.do === 'search' ? { query: trade.query, kind: trade.kind, free: trade.free } : market.search;
      return { ...market, search, status: { kind: 'busy' } };
    }
    case 'finished':
      return { ...market, ...event.changes, status: { kind: 'ready', note: event.note } };
    case 'failed':
      return { ...market, status: { kind: 'failed', note: event.note, retry: event.retry } };
    case 'learned':
      return { ...market, deal: event.deal };
    case 'opened':
      return { ...market, view: event.view, status: { kind: 'ready' } };
  }
}

export const isLive = (deal: Deal | null) => deal?.status === 'waiting' || deal?.status === 'matched';

export type Here = { lat: number; lng: number };

/** 現在地から場所までの直線距離。現在地を送らずに済むよう、端末の中で計算する */
export function kilometersTo({ spot }: Offer, here: Here): number {
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const half =
    Math.sin(rad(spot.lat - here.lat) / 2) ** 2 +
    Math.cos(rad(here.lat)) * Math.cos(rad(spot.lat)) * Math.sin(rad(spot.lng - here.lng) / 2) ** 2;
  return 12_742 * Math.asin(Math.sqrt(half));
}

export function distanceTo(offer: Offer, here: Here): string {
  const km = kilometersTo(offer, here);
  // 場所の座標は約100メートル単位なので、それより細かくは言わない
  if (km < 1) return `${Math.max(1, Math.round(km * 10)) * 100}m`;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)}km`;
}

export type News = Deal['status'] | 'someoneElse';

/** 約束に、知らせるほどのことが起きたか */
export function newsOf(before: Deal | null, now: Deal | null | undefined): News | null {
  if (!now || (now.status === before?.status && now.match?.matchId === before.match?.matchId)) return null;
  return now.status === 'matched' && before?.status === 'matched' ? 'someoneElse' : now.status;
}
