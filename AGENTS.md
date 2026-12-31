# AGENTS.md

After You（お先にどうぞ）は、列をゆずるとお礼の USDC（お試し）が貯まり、急ぐ日の自分が使えるアプリです。AWS の大会「Amplify Your Ideas」に出します。構成とコマンドの一覧は [README.md](README.md) に、締切と提出物は [大会のルール](.claude/rules/hackathon.md) にあります。

## 変えてはいけないこと

- 順番と USDC を変えるのは `migrations/` の SQL 関数だけ。画面と API は、頼んで結果を見せるだけにする。
- API は本人のトークンのまま DB の関数を1つ呼ぶ。サーバーの特権は使わない。
- 他の人の名前や ID を返さない。
- 模擬の列で貯めた USDC を、本物の列で使わせない。
- お礼の USDC は、ゆずって貯めた分と、最初のお試しだけ。アプリに買い足す道を作らない。本物の価値がある USDC を扱わない。
- 模擬の客を本物の人のように見せない。
- Service Worker に `/api` の返事を保存しない。
- 登録画面を作らない。最初に押したとき、使い捨ての宛先でゲストになる。メールの確認を有効にすると、この仕組みが壊れる。

## 変えるときの手順

- **API の形**: `packages/contract/src/index.ts` を直し、`pnpm gen` を流す。`openapi.json` と `packages/api-client/src` は手で直さない。
- **画面の文章**: `apps/web/lib/copy/ja.ts` と `en.ts` の両方を直す。
- **画面の部品と見た目**: `apps/web/app/[lang]/components` と `css` に置く。
- **DB**: まだ公開していないので、いまの migration を直接直してよい。公開したあとは新しいファイルを足す。
- **機能やテスト**: `.ael/` の要件も直す。新しいテストは必ずどれかの要件か規則に結び付ける。そのあと `ael pin` と `pnpm trace` を流し、結果も一緒にコミットする。まだ無い機能は `.ael/planned.k` にあるので、作ったら `requirements.k` へ移す。
- **GitHub Actions の `uses:`**: `gh actions-lock` を流し、`actions.lock` も一緒にコミットする。
- **依存**: 版は範囲にせず固定する。TypeScript は 6.0.3 のまま上げない（API クライアントの生成が 7 で動かなかった）。

バグを直すときは、先に失敗するテストを書く。

DB を触る前は [database.md](.claude/rules/database.md)、画面と API を触る前は [screens.md](.claude/rules/screens.md) を読む。

## Claude Code の設定

- **スキル**: 機能を足すときは `add-feature`、発見や費用を残すときは `record-build-note`、提出の前は `submission-check`、画面テストは `e2e`、AWS は公式の `aws-amplify`。
- **プラグイン**: `aws-core` に AWS のスキルと AWS MCP Server（`aws-mcp`）が入っている。二重になるので `.mcp.json` には書かない。公式の `aws-amplify` プラグインは Gen 2 向けなので入れない。
- **hooks**: 道具が作るファイルの手直しと、チェックを飛ばす git を止める。AWS を変えるコマンドと強制 push は人に聞く。直したファイルは Biome で整える。
- クラウドのプロジェクトのスレッドでは hooks と権限の設定が動かない。同じ約束を自分で守る。

## 確かめ方

- `pnpm check`: 型、整形、使っていないコード、要件との結び付き。push の前に lefthook も流す。`.ael` に未コミットの変更があると、`ael check` はエラーで止まる。
- `pnpm test:db`: 順番と USDC の規則。`migrations/` を変えたら必ず流す。
- `pnpm test:screen`: スマホの大きさの画面で一連の流れ。画面か API を変えたら必ず流す。

`test:db` と `test:screen` は、`TEST_PG` でつないだ PostgreSQL に `after_you_test` と `after_you_e2e` という DB を作り直す。lefthook を飛ばしてチェックを避けない。

## 落とし穴

- Amplify はビルドもサーバーも Node.js 24 で動く。開発は 26 以上だが、`apps/web` では 24 に無い機能を使わない。
- 画面テストのバックエンドは `127.0.0.1` で呼ぶ。画面と同じ `localhost` にすると、サインインが保たれない。
- AEL は 0.3.0 を使う。npm には無いので `brew install 0xff-ai/tap/ael` で入れ、CI は `check.yml` で版とハッシュを固定している。書き方は `ael doc <名前>` で確かめる。

## 書き方と約束

- コメント、コミットメッセージ、PR は日本語。README だけは審査員のために英語。
- コメントは、コードから分からない理由だけを短く書く。
- 秘密の値、`.env*`、`.secrets/` をコミットしない。
- AWS へのデプロイ、環境やデータの削除は、Haruki に確認してから行う。
