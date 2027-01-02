import type { Deal, Match, MessageKey } from '@after-you/api-client';
import { tryChime } from '@/lib/chime';
import { usdc } from '@/lib/story';
import base from '../css/demo.module.css';
import css from '../css/market.module.css';
import { EnterCode, ShowCode } from './code';
import { Press, type Tools } from './press';
import { Terms } from './terms';

function Meeting({ tools: { copy }, match }: { tools: Tools; match: Match }) {
  const { deal: words, meets, wears } = copy.market;
  return (
    <dl className={css.meeting}>
      <div>
        <dt>{words.meet}</dt>
        <dd>{meets[match.meet]}</dd>
      </div>
      <div>
        <dt>{words.partner}</dt>
        <dd>{wears[match.partner]}</dd>
      </div>
      <div>
        <dt>{words.mine}</dt>
        <dd>{wears[match.mine]}</dd>
      </div>
    </dl>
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
      {status === 'done' && <p>{words.swapNow}</p>}
      {match && <Meeting tools={tools} match={match} />}
      {match && role === 'hurrier' && <ShowCode tools={tools} match={match} simulated={offer.simulated} />}
      {match && role === 'yielder' && <EnterCode key={match.matchId} tools={tools} match={match} />}
      <Terms tools={tools} offer={offer} />
      {status === 'done' && <Wallet tools={tools} wallet={wallet} />}
      {status === 'done' && role === 'yielder' && offer.thanks > 0 && <Word tools={tools} deal={deal} />}
      {live && (
        <div className={base.actions}>
          {!offer.simulated && <Press tools={tools} label={words.refresh} act={() => run({ do: 'refresh' })} />}
          {!offer.simulated && <Press tools={tools} label={words.trySound} act={tryChime} />}
          <Press
            tools={tools}
            label={match ? words.cancel : words.withdraw}
            act={() => run({ do: 'cancel', offerId: offer.offerId, matchId: match?.matchId ?? null })}
          />
        </div>
      )}
      {live && !offer.simulated && <p>{words.soundNote}</p>}
    </>
  );
}
