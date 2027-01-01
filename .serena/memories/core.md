# After You（お先にどうぞ）

列をゆずるとお礼の USDC（お試し）が貯まり、急ぐ日の自分が使えるアプリ。AWS「Amplify Your Ideas」応募作。pnpm monorepo。

- ルールの正はルート `AGENTS.md`（変えてはいけないこと、変更手順、書き方）。作業前に読む。ここには複製しない。
- 依頼と会話は日本語。README だけ英語。

## 地図

- `migrations/`: 順番と USDC の規則のすべて（PostgreSQL 関数）→ `mem:db/core`
- `apps/web/`: Next.js の画面と `/api/v1` → `mem:web/core`
- `packages/contract`: zod の API 契約（手で直すのはここ）。`packages/api-client/src`, `openapi.json` は生成物
- `amplify.jsonc`: Amplify Gen 3 のバックエンドとデプロイ
- `.ael/`: 要件と規則。`docs/traceability.md` は生成物
- `tests/`: DB テストと画面テスト

## 参照先

- 版の固定と技術: `mem:tech_stack`
- 開発・テストのコマンド: `mem:suggested_commands`
- コード・AEL・テストの書き方の決まり: `mem:conventions`
- 完了前に流すもの: `mem:task_completion`
