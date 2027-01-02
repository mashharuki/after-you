import { LngLatBounds, Map as MapView, Marker, NavigationControl, setWorkerUrl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Copy } from '@/lib/copy';
import type { Lang } from '@/lib/lang';
import type { Here } from '@/lib/market';
import { firstLook, type Pin, type Place, pinsFor } from '@/lib/places';
import { usdc } from '@/lib/story';
import base from '../css/demo.module.css';
import css from '../css/map.module.css';

setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString());

type Props = {
  copy: Copy;
  lang: Lang;
  styleUrl: string;
  places: Place[];
  here: Here | null;
  /** 選んでいる場所の英語名 */
  chosen: string[];
  choose: (names: string[]) => void;
};

const namesOf = (pin: Pin) => pin.map(({ spot }) => spot.en);

function frame(map: MapView, places: Place[]) {
  const bounds = new LngLatBounds();
  for (const { spot } of places) bounds.extend([spot.lng, spot.lat]);
  if (bounds.isEmpty()) return;
  map.fitBounds(bounds, { padding: { top: 72, bottom: 62, left: 58, right: 58 }, maxZoom: 14, animate: false });
}

/** Amazon の地図は、どこでも英語名を先に出す。画面の言語の名前を先にする */
function nameIn(lang: Lang, map: MapView) {
  for (const layer of map.getStyle().layers) {
    const text = layer.type === 'symbol' && layer.layout?.['text-field'];
    if (!text) continue;
    const named = JSON.stringify(text).replaceAll('"name:en"', `"name:${lang}"`);
    map.setLayoutProperty(layer.id, 'text-field', JSON.parse(named));
  }
}

/** 地図の上の決まった場所に、React の部品を置く */
function At({
  map,
  lat,
  lng,
  anchor,
  children,
}: Here & { map: MapView; anchor: 'bottom' | 'center'; children: ReactNode }) {
  const [element] = useState(() => document.createElement('div'));
  useEffect(() => {
    const marker = new Marker({ element, anchor }).setLngLat([lng, lat]).addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, element, anchor, lat, lng]);
  return createPortal(children, element);
}

function PinLabel({ copy, lang, pin }: { copy: Copy; lang: Lang; pin: Pin }) {
  const { map: words, simulated } = copy.market;
  const offers = pin.flatMap((place) => place.offers);
  const pretend = offers.filter((offer) => offer.simulated).length;
  const [first] = offers;
  if (!first) return null;
  const soonest = Math.max(...offers.map((offer) => offer.minutesSooner));
  return (
    <>
      <span className={css.name}>{pin.map(({ spot }) => spot[lang]).join(words.and)} </span>
      <b>{offers.length > 1 ? words.offers(offers.length) : words.minutes(soonest)}</b>{' '}
      <span>{offers.length > 1 ? words.upTo(soonest) : first.thanks > 0 ? usdc(first.thanks) : words.noThanks}</span>
      {pretend > 0 && <i> {pretend === offers.length ? simulated : words.partlySimulated(pretend)}</i>}
    </>
  );
}

export function OfferMap({ copy, lang, styleUrl, places, here, chosen, choose }: Props) {
  const { map: words } = copy.market;
  const box = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapView | null>(null);
  const [broken, setBroken] = useState(false);
  const [pins, setPins] = useState<Pin[]>([]);

  const start = useEffectEvent((container: HTMLElement) => {
    const view = new MapView({
      container,
      style: styleUrl,
      validateStyle: false,
      // 1本の指は、画面を下へ送るために残す
      cooperativeGestures: true,
      dragRotate: false,
      touchPitch: false,
      locale: {
        'Map.Title': words.canvas,
        'NavigationControl.ZoomIn': words.zoomIn,
        'NavigationControl.ZoomOut': words.zoomOut,
        'AttributionControl.ToggleAttribution': words.credit,
        'CooperativeGesturesHandler.MobileHelpText': words.fingers,
        'CooperativeGesturesHandler.WindowsHelpText': words.ctrl,
        'CooperativeGesturesHandler.MacHelpText': words.command,
      },
    });
    view.touchZoomRotate.disableRotation();
    view.keyboard.disableRotation();
    view.addControl(new NavigationControl({ showCompass: false }), 'bottom-left');
    return view;
  });
  const speak = useEffectEvent((view: MapView) => nameIn(lang, view));
  useEffect(() => {
    if (!box.current) return;
    let view: MapView;
    try {
      view = start(box.current);
    } catch {
      setBroken(true); // WebGL が使えない端末。カードだけで選んでもらう
      return;
    }
    let ready = false;
    view.once('style.load', () => {
      ready = true;
      speak(view);
      setMap(view);
    });
    // 出たあとに一部の画像が届かなくても、ピンは使えるので残す
    view.on('error', () => {
      if (!ready) setBroken(true);
    });
    return () => {
      setMap(null);
      view.remove();
    };
  }, []);

  // 条件のある場所が変わったときだけ合わせ直す。自分で動かした人の地図を勝手に戻さない
  const names = places
    .map(({ spot }) => spot.en)
    .sort()
    .join('|');
  const lookAgain = useEffectEvent(() => {
    if (map) frame(map, firstLook(places));
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: names が変わったときに合わせ直す
  useEffect(() => {
    lookAgain();
  }, [map, names]);

  useEffect(() => {
    if (!map) return;
    const draw = () => {
      const { clientWidth, clientHeight } = map.getContainer();
      const locate = ({ spot }: Place) => map.project([spot.lng, spot.lat]);
      // 枠の外のピンは、キーボードでも押せないように置かない
      const shown = places.filter((place) => {
        const { x, y } = locate(place);
        return x >= 0 && x <= clientWidth && y >= 0 && y <= clientHeight;
      });
      setPins(pinsFor(shown, locate));
    };
    draw();
    map.on('move', draw);
    map.on('resize', draw);
    return () => {
      map.off('move', draw);
      map.off('resize', draw);
    };
  }, [map, places]);

  if (broken) return null;
  return (
    <section aria-label={words.title}>
      <div ref={box} className={css.map} />
      {map &&
        pins.map((pin) => {
          const pinned = namesOf(pin);
          const pressed = pinned.every((name) => chosen.includes(name));
          const pretend = pin.every((place) => place.offers.every((offer) => offer.simulated));
          return (
            <At key={pinned.join('|')} map={map} lat={pin[0].spot.lat} lng={pin[0].spot.lng} anchor="bottom">
              <button
                type="button"
                className={pretend ? `${css.pin} ${css.pretend}` : css.pin}
                aria-pressed={pressed}
                onClick={() => choose(pressed ? [] : pinned)}
              >
                <PinLabel copy={copy} lang={lang} pin={pin} />
              </button>
            </At>
          );
        })}
      {map && here && (
        <At map={map} lat={here.lat} lng={here.lng} anchor="center">
          <div role="img" aria-label={words.here} className={css.here} />
        </At>
      )}
      {map && pins.flat().length < places.length && (
        <button type="button" className={base.link} onClick={() => frame(map, places)}>
          {words.everywhere}
        </button>
      )}
      <small>{words.note}</small>
    </section>
  );
}
