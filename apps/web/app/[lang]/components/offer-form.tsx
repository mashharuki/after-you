import type { Spots } from '@after-you/api-client';
import { useState } from 'react';
import base from '../css/demo.module.css';
import css from '../css/market.module.css';
import { Pick, Press, picked, type Tools, WearField } from './press';

const STAYS = [15, 30, 60, 90, 120];
const PRICES = ['0', '0.10', '0.50', '1.00'];

function Price({ tools: { copy } }: { tools: Tools }) {
  const { form: words } = copy.market;
  const [price, setPrice] = useState('');
  return (
    <div>
      <label className={css.field}>
        {words.thanks}
        <input
          name="thanks"
          type="number"
          inputMode="decimal"
          required
          min={0}
          max={5}
          step={0.1}
          value={price}
          onChange={(event) => setPrice(event.target.value)}
        />
      </label>
      <div className={css.chips}>
        {PRICES.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={price !== '' && Number(price) === Number(value)}
            onClick={() => setPrice(value)}
          >
            {value === '0' ? words.free : value}
          </button>
        ))}
      </div>
    </div>
  );
}

export function OfferForm({ tools, spots }: { tools: Tools; spots: Spots }) {
  const { copy, lang, run } = tools;
  const { form: words, kinds, meets, wears } = copy.market;
  const places = Object.fromEntries(spots.map((spot) => [spot.key, spot[lang]]));
  const stays = Object.fromEntries(STAYS.map((n) => [n, words.stayFor(n)]));

  const post = (form: FormData) =>
    run({
      do: 'post',
      body: {
        spot: picked(form, 'spot', places),
        kind: picked(form, 'kind', kinds),
        line: String(form.get('line')),
        minutesSooner: Number(form.get('sooner')),
        thanks: Math.round(Number(form.get('thanks')) * 10) * 100_000,
        stayMinutes: Number(form.get('stay')),
        meet: picked(form, 'meet', meets),
        wear: picked(form, 'wear', wears),
      },
    });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        post(new FormData(event.currentTarget));
      }}
    >
      <h2 className={base.title}>{words.title}</h2>
      <p className={base.sub}>{words.sub}</p>
      <div className={css.panel}>
        <Pick name="spot" label={words.spot} options={places} copy={copy} />
        <Pick name="kind" label={words.kind} options={kinds} copy={copy} />
        <label className={css.field}>
          {words.line}
          <input name="line" required maxLength={40} placeholder={words.lineExample} aria-describedby="line-note" />
        </label>
        <small id="line-note">{words.lineNote}</small>
        <label className={css.field}>
          {words.sooner}
          <input name="sooner" type="number" inputMode="numeric" required min={1} max={60} />
        </label>
        <Price tools={tools} />
        <Pick name="stay" label={words.stay} options={stays} copy={copy} />
        <Pick name="meet" label={words.meet} options={meets} copy={copy} />
      </div>
      <WearField copy={copy} />
      <div className={base.actions}>
        <Press tools={tools} label={words.post} main />
      </div>
    </form>
  );
}
