---

name: add-feature
description: After You に機能を足すとき、動きを変えるとき、`pnpm trace` や `ael check` が失敗したとき、テストがどの要件にも結び付いていないと言われたときに使う。
argument-hint: [機能]
model: opus
---

# 機能を足して、要件とテストに結び付ける

1. **要件を決める。** `.ael/planned.k` に同じ要件があれば `requirements.k` へ移す。無ければ `requirements.k` に足す。`description` は対応表に出る日本語、`statement` は英語で、使う人から見た結果を1文で書く。
2. **失敗するテストを書く。** 順番と分の規則は `tests/after_you_db.py`、画面で見えることは `tests/screen/*.e2e.ts`。流して、狙った理由で失敗することを見る。
3. **内側から作る。** `migrations/`、`packages/contract`（`pnpm gen`）、API のルート、`lib/perform.ts` と `lib/tell.ts`、画面、日英の文章の順。要らない段は飛ばす。
4. **結び付ける。** 要件の `verified_by` にテストを、`.ael/system.k` の部品の `satisfies` に要件を足す。書き方は近くの要件に合わせ、分からなければ `pnpm exec ael doc <名前>` を見る。SQL の関数はファイルで結び付ける。
5. **記録を作り直す。**

   ```sh
   pnpm exec ael lock --no-daemon
   pnpm trace
   ```

6. **確かめる。** 変えたところに合わせて `pnpm test:db` と `pnpm test:screen` を流す。`.ael` をコミットしてから `pnpm check` を流す。コミット前の終了コード 3 は故障ではない。
7. README の「What works」と、予想と違ったことの記録（`record-build-note`）を直す。

作っていない機能の警告（`lint/orphan-requirement`）は、`planned.k` の件数と同じなら正常です。
