# DB（`migrations/`）

順番と USDC を変えてよいのはここの SQL 関数だけ。未公開なので既存 migration を直接直してよい（公開後は新ファイル）。

## 構造

- 表は全部 RLS 有効。直接読めるのは自分の `usdc_lots` だけ。
- 公開 RPC は `public` の `security definer` 関数（`set search_path = ''`、本人は `auth.uid()`、型は text）。内部処理は `private` schema。
- 金額は100万分の1 USDC の整数。束（`usdc_lots`）単位で古い順に使い、返すときは後から出た順。`trial` の束は財布ごとに1つ（1.00 USDC）で、マケプレだけで最後に使う。
- お礼の額はゆずる人が決める（`places.thanks`、`offers.thanks`）。待ち時間の分とは関係しない。
- 入れ替えは `places.slot` の交換だけ（`private.swap`）。ゆずる相手の選び方は `private.find_yielder` に閉じ込めてある。
- `realm` が `demo` の USDC は本物の列で使えない。模擬の客は `user_id` が null。
- 画面に返す列の形は `private.line`（名前と利用者 ID を含めない）。

## 変えるときの注意

- 関数を足したら、各 migration 末尾のように `revoke ... from public` してから `authenticated` に grant。
- エラーは `raise exception '<CODE>'`。画面に出すコードは `packages/contract` の `ErrorCode` に入れる（無いものは API で `UNAVAILABLE` になる）。
- 本物の列、友だちが USDC を送る機能は DB とテストだけで、API と画面は無い。
- `auth` schema と役割は Amplify が用意する。テストは代役（`tests/after_you_db.py` の冒頭、`tests/stand-in/setup.sql`）を使う。
