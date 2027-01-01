import type { Deal, Match, MessageKey, Signs } from '@after-you/api-client';
import { usdc } from '@/lib/story';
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
    <dl className={base.numbers}>
      <div>
        <dt>{copy.numbers.saved}</dt>
        <dd>{usdc(wallet.saved)}</dd>
      </div>
      <div>
        <dt>{copy.numbers.trial}</dt>
        <dd>{usdc(wallet.trial)}</dd>
      </div>
    </dl>
  );
}

/** ゆずってお礼が届いた人だけが、いつかの自分に一言を残せる */
function Word({ tools, deal: { message, offer } }: { tools: Tools; deal: Deal }) {
  const { copy, run } = tools;
  const { word } = copy.market.deal;
  if (message)
    return (
      <p>
        {copy.quotes[message]} {word.kept}
      </p>
    );
  const say = (key: MessageKey) => (
    <Press
      tools={tools}
      label={copy.quotes[key]}
      act={() => run({ do: 'say', offerId: offer.offerId, message: key })}
    />
  );
  return (
    <>
      <p>{word.ask}</p>
      <div className={base.actions}>
        {say('coffee')}
        {say('cheer')}
      </div>
    </>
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
      {status === 'done' && role === 'yielder' && offer.thanks > 0 && <Word tools={tools} deal={deal} />}
      {live && (
        <div className={base.actions}>
          {match && !match.met.me && (
            <Press tools={tools} label={words.met} act={() => run({ do: 'met', matchId: match.matchId })} main />
          )}
          {!offer.simulated && <Press tools={tools} label={words.refresh} act={() => run({ do: 'refresh' })} />}
          {match?.cancellable !== false && (
            <Press
              tools={tools}
              label={match ? words.cancel : words.withdraw}
              act={() => run({ do: 'cancel', offerId: offer.offerId, matchId: match?.matchId ?? null })}
            />
          )}
        </div>
      )}
      {match?.cancellable === false && <p>{words.locked}</p>}
    </>
  );
}
