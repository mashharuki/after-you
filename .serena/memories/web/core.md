# Web（`apps/web`）

## 流れ

`components/demo.tsx` → `lib/perform.ts`（生成クライアントで API）→ `app/api/v1/**/route.ts` → `lib/backend.ts` の `dbRoute`（本人のトークンで RPC を 1 つ）。

- 場面の状態遷移は `lib/story.ts`（純粋な reducer）、文章の組み立ては `lib/tell.ts`、文章は `lib/copy/{ja,en}.ts`。
- 部品と CSS は `app/[lang]/components` と `css`。
- AEL の制約: 画面と story の部品は API（サーバー側コード）を import しない。

## 落とし穴

- ゲストは最初の操作で `lib/guest.ts` が使い捨てメールで sign-up する。メール確認を有効にすると壊れる。401 では `forgetToken` でクライアントを作り直す。
- `AMPLIFY_BACKEND_URL` と `..._PUBLISHABLE_KEY` は公開値で、`next.config.ts` がビルド時に画面へ埋め込む。
- `/` の言語の決め方は `next.config.ts` の redirects と `public/sw.js` の `home()` の 2 か所にある。そろえる。
- `public/sw.js` は `/api` を保存しない。キャッシュ名 `after-you-v1` は `lib/offline.ts` にもある。
- 画面テストの代役バックエンド（`tests/stand-in`）はサインインだけがまねごと。`127.0.0.1` で呼ぶ（画面と同じ `localhost` だとサインインが保たれない）。代役が真似る auth の経路は限られるので、SDK の呼び方を増やすと代役も直す。
