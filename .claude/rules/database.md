---

paths:

- "migrations/**"
- "tests/after_you_db.py"

---

# DB の規則

- 画面から呼べる関数は `public`、内側だけの関数は `private` に置く。呼べる人は migration の最後の revoke と grant で明示する。
- 動かす前に本人かどうかを確かめる。表を直接読めるのは、行単位の権限で自分の分だけにする。
- 失敗は決まった文字列で `raise` する。文字列は `packages/contract` の `ErrorCode` とそろえる。
- 列を動かす関数は、先にその列に鍵をかける。途中で失敗したら全部なかったことにする。
- USDC は100万分の1を1とする整数で持つ。束（`usdc_lots`）ごとに古い順、お試しは最後に使い、戻すときは元の束へ戻す。合計が増えるのは、お試しを渡したときだけ。
- `realm` をまたいで USDC を動かさない。
- 規則を変えたら `tests/after_you_db.py` に、変える前は失敗するテストを足す。
