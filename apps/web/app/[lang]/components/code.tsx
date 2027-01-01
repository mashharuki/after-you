import type { Match } from '@after-you/api-client';
import css from '../css/market.module.css';
import { Press, type Tools } from './press';

/** 払う人が、会えた相手に見せる番号 */
export function ShowCode({ tools, match, simulated }: { tools: Tools; match: Match; simulated: boolean }) {
  const { copy, run } = tools;
  const { deal: words } = copy.market;
  const { matchId, code } = match;
  if (!code)
    return (
      <div className={css.panel}>
        <p>{words.spent}</p>
        <Press tools={tools} label={words.renew} act={() => run({ do: 'renew', matchId })} main />
      </div>
    );
  return (
    <div className={css.panel}>
      <output className={css.code} aria-label={words.code}>
        {code}
      </output>
      <p>{simulated ? words.showSimulated : words.show}</p>
      {simulated && (
        <Press tools={tools} label={words.shown} act={() => run({ do: 'enter', matchId, code: null })} main />
      )}
    </div>
  );
}

/** ゆずる人が、相手の画面で見た番号を入れる */
export function EnterCode({ tools, match: { matchId, triesLeft } }: { tools: Tools; match: Match }) {
  const { copy, busy, run } = tools;
  const { deal: words } = copy.market;
  return (
    <form
      className={css.panel}
      onSubmit={(event) => {
        event.preventDefault();
        if (busy) return;
        // 日本語の入力のまま打った全角の数字も受け取る
        const code = String(new FormData(event.currentTarget).get('code')).normalize('NFKC');
        event.currentTarget.reset();
        run({ do: 'enter', matchId, code });
      }}
    >
      <p>{triesLeft === 0 ? words.askRenew : words.enterNote}</p>
      <label className={css.field}>
        {words.enter}
        <input
          className={css.code}
          name="code"
          inputMode="numeric"
          autoComplete="off"
          required
          maxLength={4}
          pattern="[0-9０-９]{4}"
        />
      </label>
      {triesLeft > 0 && triesLeft < 5 && <p>{words.triesLeft(triesLeft)}</p>}
      <Press tools={tools} label={words.confirm} main />
    </form>
  );
}
