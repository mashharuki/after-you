# テスト用 USDC で送る案（段階2）

段階1（お試し USDC）は 2026-12-31 に作った。いまの決まりは `.ael/` と `AGENTS.md` にある。
ここに残すのは、まだ作るかどうかを決めていない段階2だけ。決まったら `.ael/` に移し、このファイルは消す。

お試しとの違いは、お礼の置き場所がデータベースからブロックチェーンのテスト環境に変わること。使うのはマケプレの、本物の人どうしだけ。1人用の物語はデータベースのまま動かし、審査員がウォレットなしで最後まで見られるようにする。どちらも本物のお金ではない。

## 増える画面

1. マケプレで最初に頼むか条件を出すときに、「受け取る場所を作ります」と1回だけ出す。物語だけを見る人には出さない。
2. ゆずる人が番号を入力すると「送っています」になり、終わると「届きました」と取引の記録へのリンクを出す。
3. 送れなかったら、入れ替わりは済んだまま「もう一度送る」を出す。二重には送らない。

## 要件の案

```python
ael.Requirement("wallet_when_needed") {
    title = "A wallet only when needed"
    statement = "The app creates a wallet at the first real deal, without asking for a name or an email address."
    description = "ウォレットは、本物の約束を初めてするときに作る。名前もメールも聞かない"
    rationale = "依頼 2026-12-31 USDC に統一"
}

ael.Requirement("usdc_moves_on_a_test_network") {
    title = "USDC moves on a test network"
    statement = "After the yielder enters the payer's number, test USDC moves between their wallets and both see the transaction."
    description = "ゆずる人が番号を入力すると、テスト用 USDC がウォレットの間を動き、取引の記録を見られる"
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

## 作りへの影響

- ウォレットの中の USDC には日付が付かない。「火曜の自分が払った」は、アプリの束の記録から出す。
- 「API は DB の関数を1つ呼ぶだけ。サーバーの特権は使わない」とぶつかる。送金サービスの秘密の値をサーバーに置くことになるので、約束を変えるかどうかを別に決める。

## 作る前に確かめること

まだ試していないことだけを並べる。

1. Amplify のログイン（Better Auth）の JWT を Privy がそのまま受け取れるか。署名方式は未確認。
2. その使い方が Privy の無料の範囲に入るか。料金表では読み取れなかった。
3. テスト用 USDC と手数料を、だれがどう用意するか。
4. ブラウザのデータを消した人は、ゲストに戻れない。そのときウォレットも失うか。
5. 預かりがないので、入れ替わったあとに払わずに去る人を止められない。テスト用なら許すか。

本物の USDC は、大会のあとに法律の専門家に確かめてから考える。
