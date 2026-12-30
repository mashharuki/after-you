# 完了前に流すもの

1. `pnpm check`（gen、ael check、trace、lint、types、knip、dup）。
   - 途中の `git diff --exit-code packages` / `docs` は、生成物に未ステージの差分があると失敗する。
   - `.ael` に未コミットの変更があると `ael check` は終了コード 3（想定どおり）。
2. `migrations/` を変えた → `pnpm test:db`
3. 画面か API を変えた → `pnpm test:screen`
4. 機能かテストを変えた → `pnpm exec ael lock` と `pnpm trace`、結果もコミット対象

- push 前に lefthook が `pnpm check` を流す。飛ばさない。
- 流せなかったもの（DB や Docker が無いなど）は「未確認」と報告する。
