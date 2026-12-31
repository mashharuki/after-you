import type { FoundOffer } from '@after-you/api-client';
import type { Copy } from '@/lib/copy';
import base from '../css/demo.module.css';
import css from '../css/market.module.css';
import { Press, SignFields, signsOf, type Tools } from './press';
import { Customer, LOOKS, MY_LOOK } from './queue';
import { Terms } from './terms';

function SwapPicture({ copy }: { copy: Copy }) {
  const { detail } = copy.market;
  return (
    <svg className={base.picture} viewBox="0 -36 720 306" role="img" aria-label={detail.picture}>
      <path d="M0 222H720" stroke="#201a33" strokeWidth="4" />
      {LOOKS.slice(0, 4).map((look, i) => (
        <Customer
          key={look.coat + look.skin}
          look={look}
          slot={i + 1}
          label={(i === 0 && detail.partner) || (i === 2 && detail.between)}
        />
      ))}
      <Customer look={MY_LOOK} slot={5} label={copy.me} />
      <path
        d="M258 26Q462-58 666 26M258 26L282 0M258 26L292 30M666 26L642 0M666 26L632 30"
        fill="none"
        stroke="#1f4fd8"
        strokeWidth="7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function OfferDetail({ tools, offer, gone }: { tools: Tools; offer: FoundOffer; gone: boolean }) {
  const { copy, run } = tools;
  const { detail } = copy.market;
  const { pay } = offer;
  return (
    <>
      <h2 className={base.title}>{detail.title(offer.minutesSooner)}</h2>
      <p className={base.sub}>{detail.sub}</p>
      <SwapPicture copy={copy} />
      <small>{detail.example}</small>
      <Terms tools={tools} offer={offer} />
      <ul className={css.promises}>
        {pay && <li>{pay.borrowed > 0 ? detail.paidByLoan(pay.borrowed) : detail.paidBySaved}</li>}
        <li>{pay ? detail.paidAfter : copy.notes.NOT_ENOUGH_MINUTES}</li>
        <li>{detail.noReason}</li>
      </ul>
      {pay && !gone && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            run({ do: 'ask', offer, signs: signsOf(new FormData(event.currentTarget), copy) });
          }}
        >
          <SignFields copy={copy} />
          <div className={base.actions}>
            <Press tools={tools} label={detail.ask} main />
          </div>
        </form>
      )}
    </>
  );
}
