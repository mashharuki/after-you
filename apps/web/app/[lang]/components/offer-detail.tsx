import type { FoundOffer } from '@after-you/api-client';
import type { Copy } from '@/lib/copy';
import { giversOf, usdc } from '@/lib/story';
import { saidBy } from '@/lib/tell';
import base from '../css/demo.module.css';
import css from '../css/market.module.css';
import { Press, picked, type Tools, WearField } from './press';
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

/** 頼む前に、いつの自分がいくら払うかと、その日に残した一言を見せる */
function Payers({ copy, pay }: { copy: Copy; pay: FoundOffer['pay'] }) {
  const { detail } = copy.market;
  const givers = giversOf(
    pay.helpers.filter((helper) => helper.kind === 'past_self'),
    new Date(),
  );
  const trial = pay.helpers.find((helper) => helper.kind === 'trial');
  const spoken = givers.find(({ message }) => message);
  const said = spoken && saidBy(spoken, copy);
  return (
    <div className={`${base.bubble} ${css.payers}`}>
      <p>
        {givers.map((giver) => (
          <span key={JSON.stringify(giver.when)}>{detail.paidBy(giver)}</span>
        ))}
        {trial && <span>{detail.paidByTrial(trial.amount)}</span>}
        {pay.helpers.length === 0 && <span>{detail.free}</span>}
        {said && (
          <small>
            {said.quote} {said.from}
          </small>
        )}
      </p>
    </div>
  );
}

/** 足りないときに、買い足す代わりにできること */
function Short({ tools, offer }: { tools: Tools; offer: FoundOffer }) {
  const { copy, lang, run } = tools;
  const { short } = copy.market;
  return (
    <>
      <h3 className={css.short}>{short.title(usdc(offer.pay.missing))}</h3>
      <p>{offer.simulated ? short.simulated : short.sub}</p>
      <div className={base.actions}>
        <Press
          tools={tools}
          label={short.free}
          act={() => run({ do: 'search', query: '', kind: null, free: true })}
          main
        />
        {!offer.simulated && <Press tools={tools} label={copy.market.search.post} act={() => run({ do: 'prepare' })} />}
      </div>
      {offer.simulated && (
        <a className={base.link} href={`/${lang}`}>
          {short.story}
        </a>
      )}
    </>
  );
}

export function OfferDetail({ tools, offer, gone }: { tools: Tools; offer: FoundOffer; gone: boolean }) {
  const { copy, run } = tools;
  const { detail } = copy.market;
  const { pay } = offer;
  const short = pay.missing > 0;
  return (
    <>
      <h2 className={base.title}>{detail.title(offer.minutesSooner)}</h2>
      <p className={base.sub}>{detail.sub}</p>
      <SwapPicture copy={copy} />
      <small>{detail.example}</small>
      <Terms tools={tools} offer={offer} />
      {short ? <Short tools={tools} offer={offer} /> : <Payers copy={copy} pay={pay} />}
      <ul className={css.promises}>
        {!short && offer.thanks > 0 && <li>{detail.paidAfter}</li>}
        <li>{detail.noReason}</li>
      </ul>
      {!short && !gone && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            run({ do: 'ask', offer, wear: picked(new FormData(event.currentTarget), 'wear', copy.market.wears) });
          }}
        >
          <WearField copy={copy} />
          <div className={base.actions}>
            <Press tools={tools} label={detail.ask} main />
          </div>
        </form>
      )}
    </>
  );
}
