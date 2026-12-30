'use client';

import { Button } from '@astryxdesign/core/Button';
import { useEffect, useReducer } from 'react';
import { COPY, tell } from '@/lib/copy';
import { isNewcomer } from '@/lib/guest';
import { perform } from '@/lib/perform';
import { type Command, queuesOf, reduce, START, waitOf, walletOf } from '@/lib/story';
import css from './demo.module.css';
import { Queue } from './queue';

type Action = [label: string, act: () => void];

const minutes = (value: number | undefined) => (value === undefined ? '―' : `${value}分`);

export function Demo() {
  const [{ scene, status }, dispatch] = useReducer(reduce, START);

  useEffect(() => {
    isNewcomer().then(
      (newcomer) => newcomer && dispatch({ type: 'newcomer' }),
      () => {}, // 残高を先に見せられないだけ。最初に押したときに分かる
    );
  }, []);

  const run = async (command: Command) => {
    dispatch({ type: 'started', command });
    dispatch(await perform(command));
  };

  const { actions } = COPY;
  const restart: Action = [actions.restart, () => dispatch({ type: 'restarted' })];
  const giveWay: Action = [actions.calm, () => run({ do: 'calm' })];

  const choices = (): [Action, Action?] => {
    if (status.kind === 'failed') return [[actions.retry, () => run(status.retry)], restart];
    switch (scene.phase) {
      case 'welcome':
      case 'searching':
        return [
          [actions.hurry, () => run({ do: 'hurry' })],
          [actions.pay, () => dispatch({ type: 'noted', note: COPY.notForSale })],
        ];
      case 'met':
        return [
          [actions.accept, () => run({ do: 'accept', met: scene })],
          [actions.wait, () => run({ do: 'wait', met: scene })],
        ];
      case 'arrived':
      case 'limit':
        return [giveWay, restart];
      case 'calm':
        return [
          [actions.coffee, () => run({ do: 'yield', line: scene.line, message: 'coffee' })],
          [actions.cheer, () => run({ do: 'yield', line: scene.line, message: 'cheer' })],
        ];
      case 'yielded':
        return [[actions.hurryAgain, () => run({ do: 'hurry' })]];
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

  const { title, sub, said } = tell(scene);
  const note = 'note' in status && status.note;
  const wallet = walletOf(scene);

  return (
    <main className={css.page}>
      <header className={css.header}>
        <h1>{COPY.name}</h1>
        <span>{COPY.place}</span>
      </header>
      <div className={css.told} aria-live="polite">
        <h2 className={css.title}>{title}</h2>
        <p className={css.sub}>{sub}</p>
      </div>
      <Queue scene={scene} />
      <div className={css.bubble} aria-live="polite">
        {note ? (
          <p className={css.note}>{note}</p>
        ) : (
          said && (
            <p>
              {said.quote}
              <small>{said.from}</small>
            </p>
          )
        )}
      </div>
      <dl className={css.numbers}>
        <div>
          <dt>{COPY.wait}</dt>
          <dd>{minutes(waitOf(queuesOf(scene).after))}</dd>
        </div>
        <div>
          <dt>{COPY.saved}</dt>
          <dd>{minutes(wallet?.saved)}</dd>
        </div>
        <div>
          <dt>{COPY.owed}</dt>
          <dd>{minutes(wallet?.owed)}</dd>
        </div>
      </dl>
      <div className={css.actions}>
        <Button className={`${css.button} ${css.main}`} {...button(main)} />
        {other && <Button className={css.button} {...button(other)} />}
      </div>
      <footer className={css.footer}>{COPY.footer}</footer>
    </main>
  );
}
