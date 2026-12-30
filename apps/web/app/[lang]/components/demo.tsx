'use client';

import { Button } from '@astryxdesign/core/Button';
import { useEffect, useReducer } from 'react';
import { COPIES } from '@/lib/copy';
import { isNewcomer } from '@/lib/guest';
import type { Lang } from '@/lib/lang';
import { readyForOffline } from '@/lib/offline';
import { perform } from '@/lib/perform';
import { type Command, queuesOf, reduce, START, waitOf, walletOf } from '@/lib/story';
import { tell } from '@/lib/tell';
import css from '../css/demo.module.css';
import { Queue } from './queue';

type Action = [label: string, act: () => void];

const OTHER = { ja: { lang: 'en', label: 'English' }, en: { lang: 'ja', label: '日本語' } } as const;

// 次に / を開いたとき、ここで選んだ言語に送る（next.config.ts の redirects）
const remember = (lang: Lang) => {
  // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store は非同期で、直後のページ移動に間に合わないことがある
  document.cookie = `lang=${lang}; path=/; max-age=31536000; samesite=lax`;
};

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
  const minutes = (value: number | undefined) => (value === undefined ? '―' : copy.minutes(value));
  const restart: Action = [actions.restart, () => dispatch({ type: 'restarted' })];
  const giveWay: Action = [actions.calm, () => run({ do: 'calm' })];

  const choices = (): [Action, Action?] => {
    if (status.kind === 'failed') return [[actions.retry, () => run(status.retry)], restart];
    switch (scene.phase) {
      case 'welcome':
      case 'searching':
        return [
          [actions.hurry, () => run({ do: 'hurry' })],
          [actions.pay, () => dispatch({ type: 'noted', note: 'NOT_FOR_SALE' })],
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
          [quotes.coffee, () => run({ do: 'yield', line: scene.line, message: 'coffee' })],
          [quotes.cheer, () => run({ do: 'yield', line: scene.line, message: 'cheer' })],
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

  const { title, sub, said } = tell(scene, copy);
  const note = 'note' in status && status.note;
  const wallet = walletOf(scene);

  return (
    <main className={css.page}>
      <header className={css.header}>
        <h1>{copy.name}</h1>
        <a
          href={`/${OTHER[lang].lang}`}
          hrefLang={OTHER[lang].lang}
          lang={OTHER[lang].lang}
          onClick={() => remember(OTHER[lang].lang)}
        >
          {OTHER[lang].label}
        </a>
      </header>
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
            <p>
              {said.quote}
              <small>{said.from}</small>
            </p>
          )
        )}
      </div>
      <dl className={css.numbers}>
        <div>
          <dt>{copy.numbers.wait}</dt>
          <dd>{minutes(waitOf(queuesOf(scene).after))}</dd>
        </div>
        <div>
          <dt>{copy.numbers.saved}</dt>
          <dd>{minutes(wallet?.saved)}</dd>
        </div>
        <div>
          <dt>{copy.numbers.owed}</dt>
          <dd>{minutes(wallet?.owed)}</dd>
        </div>
      </dl>
      <div className={css.actions}>
        <Button className={`${css.button} ${css.main}`} {...button(main)} />
        {other && <Button className={css.button} {...button(other)} />}
      </div>
      <footer className={css.footer}>{copy.footer}</footer>
    </main>
  );
}
