import type { Offer } from '@after-you/api-client';
import { usdc } from '@/lib/story';
import base from '../css/demo.module.css';
import css from '../css/market.module.css';
import { clock, type Tools } from './press';

/** 条件の場所と、早くなる分・お礼・期限。詳細と約束の画面で同じ形に見せる */
export function Terms({ tools: { copy, lang }, offer }: { tools: Tools; offer: Offer }) {
  const { kinds, simulated, terms } = copy.market;
  return (
    <>
      <p className={css.place}>
        <b>{offer.spot[lang]}</b>
        {offer.simulated && <span className={css.badge}>{simulated}</span>}
      </p>
      <p>
        {kinds[offer.kind]} · {offer.line}
      </p>
      <dl className={`${base.numbers} ${css.terms}`}>
        <div>
          <dt>{terms.sooner}</dt>
          <dd>{copy.minutes(offer.minutesSooner)}</dd>
        </div>
        <div>
          <dt>{terms.thanks}</dt>
          <dd>{offer.thanks > 0 ? usdc(offer.thanks) : terms.free}</dd>
        </div>
        <div>
          <dt>{terms.until}</dt>
          <dd>{clock(offer.until, lang)}</dd>
        </div>
      </dl>
    </>
  );
}
