// 始めるたびに、締切までの残りと、記事のための記録の新しさを伝える
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';

const root = process.env.CLAUDE_PROJECT_DIR ?? '.';
const DAY = 86_400_000;
const left = Date.parse('2027-01-16T16:59:00+09:00') - Date.now();
const lines = [
  left > 0
    ? `大会の提出締切（2027-01-16 16:59 日本時間）まで、あと ${Math.floor(left / DAY)} 日 ${Math.floor((left % DAY) / 3_600_000)} 時間。`
    : '大会の提出締切は過ぎた。審査が終わるまで、公開アプリが開けることを毎日確かめる。',
];

const notes = `${root}/docs/build-notes.md`;
const last =
  existsSync(notes) &&
  readFileSync(notes, 'utf8')
    .match(/\d{4}-\d{2}-\d{2}/g)
    ?.sort()
    .at(-1);
lines.push(
  `docs/build-notes.md の最後の記録は ${last || 'まだ無い'}。発見やつまずきがあれば record-build-note で残す。`,
);

if (![`${homedir()}/.claude`, `${root}/.claude`].some((dir) => existsSync(`${dir}/skills/aws-amplify`)))
  lines.push(
    'aws-amplify スキルが入っていない。大会の必須条件なので、`aws agent-toolkit add-skill --skill-name aws-amplify --agent claude-code` を流し、画面を証拠に残すよう Haruki に伝える。',
  );
console.log(lines.join('\n'));
