// 道具が作るファイルを手で直そうとしたら止め、元のファイルを教える
import { relative } from 'node:path';
import { json } from 'node:stream/consumers';

const MADE_BY = [
  [/^packages\/api-client\/src\//, 'packages/contract/src/index.ts を直して pnpm gen を流す'],
  [/^packages\/contract\/openapi\.json$/, 'packages/contract/src/index.ts を直して pnpm gen を流す'],
  [/^docs\/traceability\.md$/, '.ael/ を直して pnpm trace を流す'],
  [/^\.ael\/ael\.lock$|^ael\.lock$/, 'pnpm exec ael lock を流す'],
  [/^pnpm-lock\.yaml$/, 'package.json を直して pnpm install を流す'],
  [/^\.github\/workflows\/actions\.lock$/, 'uses: を直して gh actions-lock を流す'],
];

const { tool_input: input } = await json(process.stdin);
const path = relative(process.env.CLAUDE_PROJECT_DIR ?? '.', input.file_path ?? '');
const how = MADE_BY.find(([pattern]) => pattern.test(path))?.[1];
if (how) {
  const permissionDecisionReason = `${path} は道具が作るファイルです。${how}`;
  const answer = { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason };
  console.log(JSON.stringify({ hookSpecificOutput: answer }));
}
