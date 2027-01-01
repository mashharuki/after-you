import type { FoundOffer, OfferKind } from '@after-you/api-client';
import { useState } from 'react';
import { distanceTo, type Here, isLive, type Market } from '@/lib/market';
import { usdc } from '@/lib/story';
import base from '../css/demo.module.css';
import css from '../css/market.module.css';
import { clock, Press, type Tools } from './press';

type Props = { tools: Tools; market: Market; open: (offer: FoundOffer) => void; resume: () => void };

export function OfferSearch({ tools, market, open, resume }: Props) {
  const { copy, lang, busy, run } = tools;
  const { search: words, kinds, until, simulated } = copy.market;
  const { offers, search, deal } = market;
  const [query, setQuery] = useState(search.query);
  const [here, setHere] = useState<Here | 'unknown' | null>(null);

  const locate = () =>
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setHere({ lat: coords.latitude, lng: coords.longitude }),
      () => setHere('unknown'),
      { timeout: 10_000, maximumAge: 300_000 },
    );
  const chip = (kind: OfferKind | null, label: string) => (
    <button
      key={label}
      type="button"
      aria-pressed={offers !== null && search.kind === kind}
      onClick={() => busy || run({ do: 'search', query, kind, free: search.free })}
    >
      {label}
    </button>
  );

  return (
    <>
      <h2 className={base.title}>{words.title}</h2>
      <p className={base.sub}>{words.sub}</p>
      {deal && (
        <div className={`${base.actions} ${css.ongoing}`}>
          <Press tools={tools} label={isLive(deal) ? words.ongoing : words.ended} act={resume} main={isLive(deal)} />
        </div>
      )}
      <form
        className={css.search}
        onSubmit={(event) => {
          event.preventDefault();
          run({ ...search, do: 'search', query });
        }}
      >
        <label className={css.field}>
          {words.label}
          <input
            type="search"
            value={query}
            maxLength={60}
            placeholder={words.example}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <Press tools={tools} label={words.go} main />
      </form>
      <fieldset className={css.chips}>
        <legend className={css.hidden}>{words.kind}</legend>
        {chip(null, words.all)}
        {chip('platform', kinds.platform)}
        {chip('counter', kinds.counter)}
        {chip('facility', kinds.facility)}
        <button
          type="button"
          aria-pressed={search.free}
          onClick={() => busy || run({ do: 'search', query, kind: search.kind, free: !search.free })}
        >
          {words.free}
        </button>
      </fieldset>
      <p aria-live="polite">{offers === null ? words.hint : offers.length ? words.count(offers.length) : words.none}</p>
      {offers !== null && offers.length > 0 && (
        <>
          <ul className={css.cards}>
            {offers.map((offer) => (
              <li key={offer.offerId}>
                <button type="button" onClick={() => busy || open(offer)}>
                  <span className={css.place}>
                    <b>{offer.spot[lang]}</b>
                    {offer.simulated && <span className={css.badge}>{simulated}</span>}
                  </span>
                  <span>
                    {kinds[offer.kind]} · {offer.line}
                  </span>
                  <strong>{words.sooner(offer.minutesSooner)}</strong>
                  <span className={css.facts}>
                    <span>{offer.thanks > 0 ? words.thanks(usdc(offer.thanks)) : words.noThanks}</span>
                    <span>{until(clock(offer.until, lang))}</span>
                    {here && here !== 'unknown' && <span>{words.away(distanceTo(offer, here))}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {(!here || here === 'unknown') && (
            <div>
              <button type="button" className={base.link} onClick={locate}>
                {words.near}
              </button>
              <small>{here ? words.nearFailed : words.nearNote}</small>
            </div>
          )}
        </>
      )}
      {!isLive(deal) && (
        <div className={base.actions}>
          <Press tools={tools} label={words.post} act={() => run({ do: 'prepare' })} />
        </div>
      )}
    </>
  );
}
