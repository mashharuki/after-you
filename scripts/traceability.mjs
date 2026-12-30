// .ael/ に書いた要件から docs/traceability.md を作る。実行は pnpm trace
import { execFileSync } from 'node:child_process';
import { globSync, readFileSync, writeFileSync } from 'node:fs';

const inspected = execFileSync('ael', ['inspect', '--all', '--json', '--max-tokens', '0'], {
  encoding: 'utf8',
  env: { ...process.env, AEL_NO_DAEMON: '1' },
});
const keyOf = ({ kind, id }) => `${kind}.${id}`;
const things = new Map(JSON.parse(inspected).matches.map((match) => [keyOf(match.entity.key), match]));
const read = (file) => readFileSync(file, 'utf8');

// AEL はテストの題名を小文字と _ に直した名前で指す
const tests = new Map(
  globSync(['tests/*.py', 'tests/screen/*.e2e.ts'])
    .sort()
    .flatMap((file) =>
      read(file)
        .split('\n')
        .flatMap((line, i) => {
          const title = line.match(/^test\('(.+?)'/)?.[1] ?? line.match(/^def (test_\w+)/)?.[1];
          return title ? [[title.toLowerCase().replace(/\W+/g, '_'), { file, title, line: i + 1 }]] : [];
        }),
    ),
);

const problems = [];
const link = (file, text, line) => `[${text}](<../${file}${line ? `#L${line}` : ''}>)`;
const cell = (parts) => (parts.length ? parts.join('<br>') : 'なし');

/**
 * 操作の purpose には SQL の関数名を書く。
 * AEL は SQL を読まないので、ここで行を探す
 */
const functionLinks = (file, names) =>
  names.split(' / ').map((name) => {
    const line = read(file)
      .split('\n')
      .findIndex((text) => text.includes(`function ${name}(`));
    if (line < 0) problems.push(`${name} という関数が ${file} に無い`);
    return link(file, `\`${name}\``, line + 1);
  });

const codeOf = (key) => {
  const { entity, impl_binding } = things.get(key);
  const links = (impl_binding?.code ?? []).flatMap(({ kind, name, file, path, purpose }) => {
    if (kind === 'symbol') return link(file, `\`${name}\``);
    return path.endsWith('.sql') && key.startsWith('operation.')
      ? functionLinks(path, purpose)
      : link(path, `\`${path.split('/').at(-1)}\``);
  });
  return `${entity.description.split('。')[0]}: ${links.join('、')}`;
};

const used = new Set();
const checkOf = ({ kind, name, path }) => {
  if (kind === 'file') return link(path, path);
  const found = tests.get(name);
  if (!found) {
    problems.push(`${name} というテストが見つからない`);
    return name;
  }
  used.add(name);
  return link(found.file, found.title, found.line);
};

const rowOf = ({ entity, impl_binding, incoming = [] }) => {
  const code = incoming.filter(({ rel }) => rel === 'satisfies' || rel === 'preserves').map(({ src }) => keyOf(src));
  const checks = impl_binding?.verified_by ?? [];
  return { entity, code, checks };
};
const rowsOf = (kind) =>
  [...things.values()]
    .filter(({ entity }) => entity.key.kind === kind)
    .map(rowOf)
    .sort((a, b) => a.entity.loc.file.localeCompare(b.entity.loc.file) || a.entity.loc.line - b.entity.loc.line);

const table = (prefix, rows) => [
  '| 番号 | 内容 | 出典 | 実装 | テストケース |',
  '| --- | --- | --- | --- | --- |',
  ...rows.map(({ entity, code, checks }, i) =>
    [
      '',
      `${prefix}${i + 1}`,
      `${entity.description}<br>\`${entity.key.id}\``,
      entity.rationale,
      cell(code.map(codeOf)),
      cell(checks.map(checkOf)),
      '',
    ]
      .join(' | ')
      .trim(),
  ),
];

const requirements = rowsOf('requirement');
const built = requirements.filter(({ code }) => code.length);
const planned = requirements.filter(({ code }) => !code.length);
const rules = rowsOf('invariant');
const submission = rowsOf('constraint');
for (const { entity, code, checks } of [...built, ...rules])
  if (!code.length || !checks.length) problems.push(`${keyOf(entity.key)}: 実装かテストが結び付いていない`);

const lines = [
  '# 要件・実装・テストの対応表',
  '',
  '<!-- pnpm trace が .ael/ から作る。手で直さない -->',
  '',
  '`.ael/` に書いた要件を、実装した場所と確かめるテストに結び付けた一覧です。',
  'この表が示すのは結び付きだけで、テストの合否は GitHub の `check` を見てください。',
  '',
  '| 区分 | 件数 | 実装 | テスト |',
  '| --- | --- | --- | --- |',
  `| 動いている要件 | ${built.length} | あり | あり |`,
  `| 必ず守る規則 | ${rules.length} | あり | あり |`,
  `| まだ動いていない要件 | ${planned.length} | なし | なし |`,
  `| 大会の提出物 | ${submission.length} | 対象外 | ${submission.filter(({ checks }) => checks.length).length}件だけ確認できる |`,
  '',
  '## 動いている要件',
  '',
  ...table('R', built),
  '',
  '## 必ず守る規則',
  '',
  ...table('K', rules),
  '',
  '## まだ動いていない要件',
  '',
  '| 番号 | 内容 | 出典 |',
  '| --- | --- | --- |',
  ...planned.map(
    ({ entity }, i) => `| P${i + 1} | ${entity.description}<br>\`${entity.key.id}\` | ${entity.rationale} |`,
  ),
  '',
  '## 大会の提出物',
  '',
  '| 番号 | 内容 | 出典 | 確認できるもの |',
  '| --- | --- | --- | --- |',
  ...submission.map(
    ({ entity, checks }, i) =>
      `| S${i + 1} | ${entity.description} | ${entity.rationale} | ${cell(checks.map(checkOf))} |`,
  ),
  '',
];
for (const [name, { file }] of tests)
  if (!used.has(name)) problems.push(`${file}: ${name} がどの要件にも結び付いていない`);

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
writeFileSync('docs/traceability.md', lines.join('\n'));
console.log(
  `要件 ${built.length}、規則 ${rules.length}、未実装 ${planned.length}、テスト ${tests.size} を docs/traceability.md に書いた`,
);
