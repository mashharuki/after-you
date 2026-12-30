// 直したファイルをすぐ整え、自動で直せない問題は Claude に返す
import { spawnSync } from 'node:child_process';
import { json } from 'node:stream/consumers';

const { tool_input: input } = await json(process.stdin);
const root = process.env.CLAUDE_PROJECT_DIR ?? '.';
if (input.file_path?.startsWith(`${root}/`)) {
  const flags = ['--write', '--no-errors-on-unmatched', '--files-ignore-unknown=true', '--colors=off'];
  const { error, status, stdout, stderr } = spawnSync(
    `${root}/node_modules/.bin/biome`,
    ['check', ...flags, input.file_path],
    { cwd: root, encoding: 'utf8' },
  );
  // 依存を入れる前は何もしない
  if (!error && status) {
    console.error(`${stdout}${stderr}`);
    process.exitCode = 2;
  }
}
