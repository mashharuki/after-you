// チェックを飛ばす git は止め、AWS の本番や履歴を変えるコマンドは必ず人に聞く。
// うっかりを防ぐもので、すべての書き方は見分けられない
import { json } from 'node:stream/consumers';

const { tool_input: input } = await json(process.stdin);
// 引用符の中はコミットメッセージなどの文章なので見ない
const command = (input.command ?? '').replace(/'[^']*'|"(?:\\.|[^"\\])*"/g, '""');

const gitWrite = /\bgit\b[^\n;&|]*\s(?:commit|push)\b/;
const skipsChecks =
  gitWrite.test(command) && /\bLEFTHOOK=(?:0|false)\b|\s--no-verify\b|\bcommit\b[^\n;&|]*\s-[a-z]*n/.test(command);
const forcePush = /\bgit\b[^\n;&|]*\spush\b[^\n;&|]*\s(?:--force\S*|-[a-z]*f)\b/.test(command);
const amplify = [...command.matchAll(/\baws\s+amplifygen3\s+([^\n;&|]*)/g)].map(([, rest]) => rest);
// 見るだけの操作と、手元の環境を動かす操作のほかは聞く
const harmless =
  /^(?:help|local (?:run|init|status|logs|migrations?|backend)|(?:\S+ )?(?:get|list|info|help)|migration)\b/;
const changesAws = amplify.some((rest) => !harmless.test(rest) || /\b(?:reset|destroy|delete)\b/.test(rest));

const answer = (permissionDecision, permissionDecisionReason) =>
  console.log(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision, permissionDecisionReason },
    }),
  );

if (skipsChecks) answer('deny', 'チェックを飛ばさず、失敗の原因を直してください');
else if (forcePush) answer('ask', '公開した履歴を書き換えます');
else if (changesAws) answer('ask', 'AWS の環境かデータを変えるかもしれません。Haruki の確認が要ります');
