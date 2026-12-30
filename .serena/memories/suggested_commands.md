# コマンド（リポジトリ直下）

- `pnpm install`（lefthook の git フックも入る）
- `aws amplifygen3 local run`: バックエンド + migrations + web（Docker 必須）
- `pnpm dev`: web だけ
- `pnpm gen`: 契約 → `openapi.json` → API クライアント
- `pnpm format`: Biome 整形
- `pnpm check`: 一括チェック
- `pnpm test:db`: `TEST_PG` が必要。`after_you_test` を作り直す
- `pnpm test:screen`: `TEST_PG`、psql、Docker、`pnpm exec e2e-web install chromium` が必要。`after_you_e2e` を作り直す。ポート 3100（web）/ 3101（代役）/ 3102（PostgREST）
- `pnpm exec ael lock` → `pnpm trace`: `.ael` や結び付けたテストを変えたあと
- `node art/render.cjs`: アイコンとカバーの再生成（Playwright が必要）
- `gh actions-lock`: `uses:` を変えたあと
