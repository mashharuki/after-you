import type { Signs } from '@after-you/api-client';
import { Button } from '@astryxdesign/core/Button';
import type { Copy } from '@/lib/copy';
import type { Lang } from '@/lib/lang';
import type { Trade } from '@/lib/market';
import base from '../css/demo.module.css';
import css from '../css/market.module.css';

/** 4つの画面が同じように使うもの */
export type Tools = { copy: Copy; lang: Lang; busy: boolean; run: (command: Trade) => void };

/** act が無ければ、フォームを送るボタンになる */
export function Press({ tools, label, act, main }: { tools: Tools; label: string; act?: () => void; main?: boolean }) {
  return (
    <Button
      className={main ? `${base.button} ${base.main}` : base.button}
      type={act ? 'button' : 'submit'}
      label={label}
      onClick={() => tools.busy || act?.()}
      // disabled にすると、押したボタンからキーボードの位置が失われる
      aria-disabled={tools.busy || undefined}
    />
  );
}

export const clock = (time: string, lang: Lang) =>
  new Intl.DateTimeFormat(lang, { hour: 'numeric', minute: '2-digit' }).format(new Date(time));

/** 押した瞬間の選択肢の key。required なので、送れたときには必ず選ばれている */
export function picked<K extends string>(form: FormData, name: string, options: Record<K, string>): K {
  const keys = Object.keys(options) as K[];
  const key = keys.find((option) => option === form.get(name));
  if (!key) throw new Error(`${name} is not chosen`);
  return key;
}

export function Pick({
  name,
  label,
  options,
  copy,
}: {
  name: string;
  label: string;
  options: Record<string, string>;
  copy: Copy;
}) {
  return (
    <label className={css.field}>
      {label}
      <select name={name} required defaultValue="">
        <option value="" disabled>
          {copy.market.choose}
        </option>
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

export function SignFields({ copy }: { copy: Copy }) {
  const { signs, wears, words } = copy.market;
  return (
    <fieldset className={css.signs}>
      <legend>{signs.title}</legend>
      <p>{signs.note}</p>
      <Pick name="wear" label={signs.wear} options={wears} copy={copy} />
      <Pick name="word" label={signs.word} options={words} copy={copy} />
    </fieldset>
  );
}

export const signsOf = (form: FormData, { market }: Copy): Signs => ({
  wear: picked(form, 'wear', market.wears),
  word: picked(form, 'word', market.words),
});
