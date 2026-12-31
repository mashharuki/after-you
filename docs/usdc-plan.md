# USDC に統一する案（画面の流れと要件）

2026-12-31 の案。まだ何も作っていない。決まったら `.ael/` と `AGENTS.md` に移し、このファイルは消す。

## 何を変えるか

お礼の単位を「分」から USDC に変え、「未来への借り」をなくす。「過去の自分が払ってくれる」は残す。

> 火曜にゆずって 0.50 USDC を受け取る。金曜に急ぐと、火曜の自分がその 0.50 USDC を払ってくれる。

「分」は、待ち時間と早くなる時間にだけ使う。お礼には使わない。

## 2段階で作る

|                                | 段階1：お試し USDC               | 段階2：テスト用 USDC           |
| ------------------------------ | -------------------------------- | ------------------------------ |
| お礼の置き場所                 | いまと同じデータベース           | ブロックチェーンのテスト環境   |
| ウォレット                     | 要らない                         | 要る（Privy を試す）           |
| 使う画面                       | 1人用の物語とマケプレの両方      | マケプレの、本物の人どうしだけ |
| 分かりやすさの問題             | ここで解ける                     | 変わらない                     |
| ステーブルコイン決済と言えるか | **言えない**。単位が USDC なだけ | テスト環境の決済として言える   |

どちらも本物のお金ではない。1人用の物語は段階2でもデータベースのまま動かす。審査員が、ウォレットも通信の待ちもなしで最後まで見られるようにするため。

## 画面の流れ

### 1. 1人用の物語：ゆずる日から始める

いまは急ぐ日から始まり、払えない人に未来の自分が貸している。借りをなくすと、最初の場面で払う人がいない。そこで順番を逆にする。

| 場面                 | 見えるもの                                                              | 押すボタン                                 |
| -------------------- | ----------------------------------------------------------------------- | ------------------------------------------ |
| ① 急いでいない日     | 自分は前から2番目。「いちばん後ろの人が急いでいます。お礼は 0.50 USDC」 | 一言を選んで「お先にどうぞ」               |
| ② ゆずった           | 2人だけが入れ替わる。「0.50 USDC を、いつかの自分に残しました」         | 「急いでいる日へ」                         |
| ③ 急ぐ日             | 自分は6番目。電車まであと8分                                            | 「急いでいます」                           |
| ④ 過去の自分が現れる | 残した一言と、「さっきのあなたが 0.50 USDC を払ってくれます」           | 「ありがとう、先に行く」／「やっぱり待つ」 |
| ⑤ 間に合う           | 待ち時間の変化と、払った人、受け取った人                                | 「駅や施設で、待てる人を探す」             |

- 良くなる点：最初の訪問で必ず過去の自分に会える。いまは2回目に急ぐまで会えない。
- 悪くなる点：驚きまでに押す回数が、いまの1回から3回に増える。①と②は短く見せる。
- 「USDC を買い足す」ボタンも置き、必ず断る。「買い足せません。だれかにゆずると貯まります」

### 2. マケプレ：待てる人

| 場面       | 変わるところ                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------------- |
| 条件を出す | 「欲しいお礼」を自分で決める。0 / 0.10 / 0.50 / 1.00 のボタンと、自由入力（0〜5.00、0.10 きざみ） |
| 0 を選ぶ   | カードに「お礼なしでいいよ」と出る                                                                |
| 会えた後   | 「0.50 USDC を受け取りました」。いつかの自分への一言を選べる（いまは1人用にしかない）             |

### 3. マケプレ：急ぐ人

| 場面           | 変わるところ                                                                                        |
| -------------- | --------------------------------------------------------------------------------------------------- |
| 探す           | カードに「12分早くなる」「お礼 0.50 USDC」と並べる                                                  |
| 条件の詳細     | 「火曜のあなたが 0.50 USDC を払います」。残した一言も出す                                           |
| 足りない       | 「あと 0.30 USDC 足りません」。頼むボタンの代わりに、お礼なしの条件を見る道と、自分がゆずる道を出す |
| マッチ、会えた | いまと同じ。2人とも押すまでお礼は動かない                                                           |

はじめての人には、一度だけ「お試しの 1.00 USDC」を渡す。画面では過去の自分と言わず、「アプリからのお試し」と書く。ゆずって貯めた分があれば、そちらを先に使う。

### 4. 段階2で増える画面

1. マケプレで最初に頼むか条件を出すときに、「受け取る場所を作ります」と1回だけ出す。物語だけを見る人には出さない。
2. 2人とも「会えた」を押すと「送っています」になり、終わると「届きました」と取引の記録へのリンクを出す。
3. 送れなかったら、入れ替わりは済んだまま「もう一度送る」を出す。二重には送らない。

## 要件の案

### 新しく足す（`.ael/planned.k` に入れる形）

```python
# 段階1
ael.Requirement("story_starts_by_yielding") {
    title = "The story starts by yielding"
    statement = "A first visitor gives up a place, saves the thanks, and meets their past self on the busy day that follows."
    description = "初めての人はゆずる日から始まり、続く急ぐ日に必ず過去の自分に会える"
    rationale = "依頼 2026-12-31 USDC に統一"
}

ael.Requirement("yielder_sets_the_price") {
    title = "The yielder sets the price"
    statement = "A person who can wait sets the thanks from 0 to 5.00 USDC in steps of 0.10, and zero reads as a free favor."
    description = "待てる人が、お礼を 0〜5.00 USDC で自分で決める。0 は「お礼なしでいいよ」と出る"
    rationale = "依頼 2026-12-31 USDC に統一"
}

ael.Requirement("past_self_pays_in_market") {
    title = "Past self pays in the market"
    statement = "Before asking, a person in a hurry sees which past day pays the thanks and the message left on that day."
    description = "マケプレでも、いつの自分が払うかと、その日に残した一言が見える"
    rationale = "依頼 2026-12-31 USDC に統一"
}

ael.Requirement("trial_usdc_is_labelled") {
    title = "Trial USDC is labelled"
    statement = "Each wallet receives 1.00 trial USDC once, and every amount is labelled as having no real value."
    description = "お試しの 1.00 USDC を一度だけ渡し、本物のお金ではないことをいつも書く"
    rationale = "依頼 2026-12-31 USDC に統一"
}

ael.Requirement("short_on_usdc") {
    title = "Short on USDC"
    statement = "A person who cannot cover the thanks sees the missing amount, the free offers and the way to earn by yielding."
    description = "足りないときは、足りない額と、お礼なしの条件、ゆずって貯める道を出す"
    rationale = "依頼 2026-12-31 USDC に統一"
}

ael.Requirement("top_up_is_refused") {
    title = "Topping up is refused"
    statement = "Pressing the top up button explains that USDC comes only from yielding and changes nothing in the line."
    description = "USDC を買い足すボタンは必ず断る。ゆずった人だけが貯められる"
    rationale = "money_is_refused の置き換え"
}

# 段階2
ael.Requirement("wallet_when_needed") {
    title = "A wallet only when needed"
    statement = "The app creates a wallet at the first real deal, without asking for a name or an email address."
    description = "ウォレットは、本物の約束を初めてするときに作る。名前もメールも聞かない"
    rationale = "依頼 2026-12-31 USDC に統一"
}

ael.Requirement("usdc_moves_on_a_test_network") {
    title = "USDC moves on a test network"
    statement = "After both people confirm they met, test USDC moves between their wallets and both see the transaction."
    description = "2人とも「会えた」を押すと、テスト用 USDC がウォレットの間を動き、取引の記録を見られる"
    rationale = "依頼 2026-12-31 USDC に統一"
}

ael.Requirement("payment_can_be_retried") {
    title = "A payment can be retried"
    statement = "A payment that fails after the swap can be sent again, and the thanks never arrive twice."
    description = "送れなかったお礼はもう一度送れる。二重には届かない"
    rationale = "依頼 2026-12-31 USDC に統一"
}

# 大会のあと
ael.Requirement("receipt_nft") {
    title = "Receipts as NFTs"
    statement = "Both people can receive a receipt NFT that carries the date and the amount, and never the place or the signs."
    description = "2人が領収書の NFT を受け取れる。日付と金額だけを載せ、場所と目印は載せない"
    rationale = "依頼 2026-12-31 USDC に統一"
}
```

### いまの要件と規則をどうするか

| いまの名前                                                                                  | どうするか                                                                             |
| ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `future_self_lends`、規則 `loan_limit`                                                      | 消す                                                                                   |
| `money_is_refused`                                                                          | `top_up_is_refused` に置き換える                                                       |
| `yield_pays_back`                                                                           | 返済をなくし、「お礼の全額を一言と一緒に貯める」にする                                 |
| `past_self_appears`                                                                         | 「分を払う」を「USDC を払う」にする                                                    |
| `post_waiting_offer`、`offer_shows_the_swap`、`thanks_move_after_meeting`、`change_of_mind` | お礼の単位を USDC にする                                                               |
| 規則 `minutes_are_conserved`                                                                | 「合計が増えるのは、お試しを渡したときだけ」にする                                     |
| 規則 `enough_minutes`                                                                       | 距離から計算するのをやめ、「ゆずる人が決めたお礼」だけにする                           |
| 規則 `oldest_first`                                                                         | ゆずって貯めた分を古い順に使い、お試しは最後に使う。先に使うと、過去の自分が出てこない |
| 規則 `simulated_minutes_apart`                                                              | 単位だけ変えて残す                                                                     |
| 規則 `only_waited_minutes_travel`                                                           | 「お試しの USDC は友だちに送れない」にする                                             |
| そのほか                                                                                    | 変えない                                                                               |

### `AGENTS.md`「変えてはいけないこと」の書き換え

- 変える前：お金で順番を買えるようにしない。
- 変えた後：お礼の USDC は、ゆずって貯めた分と、最初のお試しだけ。アプリに買い足す道を作らない。本物の価値がある USDC を扱わない。

「順番と分を変えるのは SQL 関数だけ」「模擬の列で貯めた分を、本物の列で使わせない」は、「分」を「USDC」に読み替えて残す。

## 作りへの影響

- 段階1：`minute_lots` を USDC の束に変え、`future_loans` と貸し借りの関数を消す。金額は 100万分の1 USDC の整数で持つ（USDC の小数6桁に合わせる）。いつの自分が払ったかは、いまと同じ束の記録で分かる。
- 段階1で直す範囲：migrations 3つ、契約と生成物、画面の文章（日英）、物語の順番、DB と画面のテスト、`.ael/`、README。
- 段階2：ウォレットの中の USDC には日付が付かない。「火曜の自分が払った」は、アプリの束の記録から出す。
- 段階2は「API は DB の関数を1つ呼ぶだけ。サーバーの特権は使わない」とぶつかる。送金サービスの秘密の値をサーバーに置くことになるので、約束を変えるかどうかを別に決める。

## 段階2の前に確かめること

まだ試していないことだけを並べる。

1. Amplify のログイン（Better Auth）の JWT を Privy がそのまま受け取れるか。署名方式は未確認。
2. その使い方が Privy の無料の範囲に入るか。料金表では読み取れなかった。
3. テスト用 USDC と手数料を、だれがどう用意するか。
4. ブラウザのデータを消した人は、ゲストに戻れない。そのときウォレットも失うか。
5. 預かりがないので、入れ替わったあとに払わずに去る人を止められない。テスト用なら許すか。

本物の USDC は、大会のあとに法律の専門家に確かめてから考える。

## 決めてほしいこと

|                            | おすすめ                                          | 理由                                                                   |
| -------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------- |
| 大会までにどこまで作るか   | 段階1を作り、段階2は 1/7 までに小さく試して決める | 提出の目標が 1/14。段階1だけでも分かりづらさは解ける                   |
| 物語をゆずる日から始めるか | 始める                                            | 借りなしで、最初の訪問でも過去の自分に会える                           |
| 買い足しを断るか           | 断る                                              | 買えると「急ぐ人がお金で抜かす」アプリになり、過去の自分が要らなくなる |
