import type { Deal, Match, Signs } from '@after-you/api-client';
import base from '../css/demo.module.css';
import css from '../css/market.module.css';
import { Press, type Tools } from './press';
import { Terms } from './terms';

function MatchCard({ tools: { copy }, match, simulated }: { tools: Tools; match: Match; simulated: boolean }) {
  const { deal: words, meets, wears, words: passphrases } = copy.market;
  const signs = ({ wear, word }: Signs) => (
    <>
      <span>{wears[wear]}</span>
      <span>{passphrases[word]}</span>
    </>
  );
  return (
    <>
      <dl className={css.meeting}>
        <div>
          <dt>{words.meet}</dt>
          <dd>{meets[match.meet]}</dd>
        </div>
        <div>
          <dt>{words.partner}</dt>
          <dd>{signs(match.partner)}</dd>
        </div>
        <div>
          <dt>{words.mine}</dt>
          <dd>{signs(match.mine)}</dd>
        </div>
      </dl>
      <p aria-live="polite">
        {match.met.me
          ? words.iMet
          : `${match.met.partner ? words.partnerMet : ''}${simulated ? words.simulatedPress : words.bothPress}`}
      </p>
    </>
  );
}

function Wallet({ tools: { copy }, wallet }: { tools: Tools; wallet: Deal['wallet'] }) {
  return (
    <dl className={`${base.numbers} ${css.pair}`}>
      <div>
        <dt>{copy.numbers.saved}</dt>
        <dd>{copy.minutes(wallet.saved)}</dd>
      </div>
      <div>
        <dt>{copy.numbers.owed}</dt>
        <dd>{copy.minutes(wallet.owed)}</dd>
      </div>
    </dl>
  );
}

export function DealView({ tools, deal }: { tools: Tools; deal: Deal }) {
  const { copy, run } = tools;
  const { deal: words } = copy.market;
  const { status, offer, match, role, wallet } = deal;
  const { title, sub } = words[status];
  const live = status === 'waiting' || status === 'matched';
  return (
    <>
      <h2 className={base.title}>{title}</h2>
      <p className={base.sub}>{typeof sub === 'string' ? sub : sub(role, offer.thanks)}</p>
      {match && <MatchCard tools={tools} match={match} simulated={offer.simulated} />}
      <Terms tools={tools} offer={offer} />
      {status === 'done' && <Wallet tools={tools} wallet={wallet} />}
      {live && (
        <div className={base.actions}>
          {match && !match.met.me && (
            <Press tools={tools} label={words.met} act={() => run({ do: 'met', matchId: match.matchId })} main />
          )}
          {!offer.simulated && <Press tools={tools} label={words.refresh} act={() => run({ do: 'refresh' })} />}
          <Press
            tools={tools}
            label={match ? words.cancel : words.withdraw}
            act={() => run({ do: 'cancel', offerId: offer.offerId })}
          />
        </div>
      )}
    </>
  );
}
