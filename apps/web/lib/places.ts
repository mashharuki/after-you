import type { FoundOffer } from '@after-you/api-client';

export type Place = { spot: FoundOffer['spot']; offers: FoundOffer[] };
type Point = { x: number; y: number };
/** 1本のピンが指す場所。近すぎて押し分けられない場所は、1本にまとめる */
export type Pin = [Place, ...Place[]];

/** 条件を場所ごとに分ける。早くなる順は、場所の中でも場所どうしでも保つ */
export function placesOf(offers: FoundOffer[]): Place[] {
  const places = new Map<string, Place>();
  for (const offer of offers) {
    const place = places.get(offer.spot.en);
    if (place) place.offers.push(offer);
    else places.set(offer.spot.en, { spot: offer.spot, offers: [offer] });
  }
  return [...places.values()];
}

/** ピンの大きさに少し余白を足した幅と高さ。これより近いと重なる */
const PIN = { width: 104, height: 64 };

export function pinsFor(places: Place[], locate: (place: Place) => Point): Pin[] {
  const pins: { at: Point; places: Pin }[] = [];
  for (const place of places) {
    const at = locate(place);
    const near = pins.find((pin) => Math.abs(pin.at.x - at.x) < PIN.width && Math.abs(pin.at.y - at.y) < PIN.height);
    if (near) near.places.push(place);
    else pins.push({ at, places: [place] });
  }
  return pins.map((pin) => pin.places);
}

const inTokyo = ({ spot: { lat, lng } }: Place) => lat > 35.5 && lat < 35.8 && lng > 139.6 && lng < 139.95;

/** 最初に見せる場所。遠くの1件のために東京が1本のピンにつぶれないよう、東京に条件があればそこから始める */
export function firstLook(places: Place[]): Place[] {
  const tokyo = places.filter(inTokyo);
  return tokyo.length ? tokyo : places;
}
