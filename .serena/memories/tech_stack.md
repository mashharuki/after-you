# 技術

- pnpm（`packageManager` で固定、workspace は `apps/*`, `packages/*`）。版は範囲にせず固定（`savePrefix: ""`）。
- TypeScript 6.0.3 固定。7 では API クライアント生成が起動しなかった。
- Node: 開発 26 以上。Amplify のビルドと実行は 24 → `apps/web` は `@types/node` 24 系で、24 に無い機能は使わない。CI の画面テストは 26 と 24。
- Web: Next.js + React、`@astryxdesign/core`、CSS Modules、`@aws-amplifygen3/backend-client-js` / `adapter-nextjs`。
- 契約: zod + `zod-openapi` → `@hey-api/openapi-ts` でクライアント生成。
- DB: PostgreSQL（CI は 17）。RPC は PostgREST 形式（`/rest/rpc/<関数>`）。
- 整形と lint: Biome。未使用: Knip。重複: jscpd（threshold 0）。
- 要件: AEL 0.2.0 固定。公式サイトは新しい書き方なので `pnpm exec ael doc <名前>` で確かめる。
- テスト: Python + psycopg（DB）、`e2e` + `@e2e-dev/web`（画面）。
- GitHub Actions の版は `.github/workflows/actions.lock` で固定。
