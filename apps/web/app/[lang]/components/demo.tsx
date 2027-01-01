'use client';

import { Button } from '@astryxdesign/core/Button';
import { useEffect, useReducer } from 'react';
import { COPIES } from '@/lib/copy';
import { isNewcomer } from '@/lib/guest';
import type { Lang } from '@/lib/lang';
import { readyForOffline } from '@/lib/offline';
import { perform } from '@/lib/perform';
import { type Command, queuesOf, reduce, START, usdc, waitOf, walletOf } from '@/lib/story';
import { tell } from '@/lib/tell';
import css from '../css/demo.module.css';
import { Footer } from './footer';
import { Header } from './header';
import { PastSelf, Queue } from './queue';

type Action = [label: string, act: () => void];

export function Demo({ lang }: { lang: Lang }) {
  const copy = COPIES[lang];
  const [{ scene, status }, dispatch] = useReducer(reduce, START);

  useEffect(() => {
    isNewcomer().then(
      (newcomer) => newcomer && dispatch({ type: 'newcomer' }),
      () => {}, // 残高を先に見せられないだけ。最初に押したときに分かる
    );
    readyForOffline().catch(() => {}); // 保存できなくても、つながっていれば使える
  }, []);

  const run = async (command: Command) => {
    dispatch({ type: 'started', command });
    dispatch(await perform(command));
  };

  const { actions, quotes } = copy;
  const offers = `/${lang}/offers`;
  const restart: Action = [actions.restart, () => dispatch({ type: 'restarted' })];

  const choices = (): [Action, Action?] => {
    if (status.kind === 'failed') {
      const { retry } = status;
      return retry ? [[actions.retry, () => run(retry)], restart] : [restart];
    }
    switch (scene.phase) {
      case 'welcome':
        return [
          [actions.giveWay(quotes.coffee), () => run({ do: 'yield', message: 'coffee' })],
          [actions.giveWay(quotes.cheer), () => run({ do: 'yield', message: 'cheer' })],
        ];
      case 'yielded':
        return [[actions.busyDay, () => dispatch({ type: 'hurried' })]];
      case 'busyDay':
      case 'searching':
        return [
          [actions.hurry, () => run({ do: 'hurry' })],
          [actions.topUp, () => dispatch({ type: 'noted', note: 'NOT_FOR_SALE' })],
        ];
      case 'met':
        return [
          [actions.accept, () => run({ do: 'accept', met: scene })],
          [actions.wait, () => run({ do: 'wait', met: scene })],
        ];
      case 'arrived':
        return [[copy.market.open, () => window.location.assign(offers)], restart];
      case 'short':
        return [restart];
    }
  };

  const [main, other] = choices();
  const busy = status.kind === 'busy';
  // disabled にすると、押したボタンからキーボードの位置が失われる
  const button = ([label, act]: Action) => ({
    label,
    onClick: () => busy || act(),
    'aria-disabled': busy || undefined,
  });

  const { title, sub, said } = tell(scene, copy);
  const note = 'note' in status && status.note;
  const wallet = walletOf(scene);

  return (
    <main className={css.page}>
      <Header lang={lang} />
      <div className={css.told} aria-live="polite">
        <h2 className={css.title}>{title}</h2>
        <p className={css.sub}>{sub}</p>
      </div>
      <Queue scene={scene} copy={copy} />
      <div className={css.bubble} aria-live="polite">
        {note ? (
          <p className={css.note}>{copy.notes[note]}</p>
        ) : (
          said && (
            <p className={css.spoken}>
              {'givers' in scene && <PastSelf paying={scene.phase === 'met'} />}
              <span>
                {said.quote}
                <small>{said.from}</small>
              </span>
            </p>
          )
        )}
      </div>
      <dl className={css.numbers}>
        <div>
          <dt>{copy.numbers.wait}</dt>
          <dd>{copy.minutes(waitOf(queuesOf(scene).after))}</dd>
        </div>
        <div>
          <dt>{copy.numbers.saved}</dt>
          <dd>{wallet ? usdc(wallet.saved) : '―'}</dd>
        </div>
      </dl>
      <p className={css.pretend}>{copy.pretend}</p>
      <div className={css.actions}>
        <Button className={`${css.button} ${css.main}`} {...button(main)} />
        {other && <Button className={css.button} {...button(other)} />}
      </div>
      {scene.phase !== 'arrived' && (
        <p>
          <a className={css.link} href={offers}>
            {copy.market.open}
          </a>
        </p>
      )}
      <Footer lang={lang} />
    </main>
  );
}
