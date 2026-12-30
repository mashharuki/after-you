# 書き方の決まり

- Biome: 2 空白、幅 120、シングルクォート、import 自動整列。
- tsconfig: `strict` + `noUncheckedIndexedAccess`。
- コメントとコミットは日本語。コメントはコードから分からない理由だけ。
- API のエラーは `code` だけ返し、文章は画面が言語ごとに持つ（`apps/web/lib/copy`、ja と en の両方）。
- バグは先に失敗するテストを書く。

## AEL とテストの結び付き（`scripts/traceability.mjs` が検査）

- すべてのテストを `.ael` の要件か規則の `verified_by` に結び付ける。漏れると `pnpm trace` が失敗。
- テストは行頭の `test('題名'`（画面）か `def test_xxx`（DB）の形でないと拾われない。AEL 上の名前は題名を小文字 + `_` にしたもの。
- SQL は AEL が読まないので、`operation.*` の binding の `purpose` に関数名を `/` 区切りで書く。
- 未実装の機能は `.ael/planned.k`、作ったら `requirements.k` へ移し `system.k` の `satisfies` と `verified_by` を足す。
- `ael check` の警告は未実装の要件の分。AEL は結び付いたコードとテストの存在と変化を見るだけで、実行はしない。
