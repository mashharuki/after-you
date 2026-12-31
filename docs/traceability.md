# 要件・実装・テストの対応表

<!-- pnpm trace が .ael/ から作る。手で直さない -->

`.ael/` に書いた要件を、実装した場所と確かめるテストに結び付けた一覧です。
この表が示すのは結び付きだけで、テストの合否は GitHub の `check` を見てください。

| 区分 | 件数 | 実装 | テスト |
| --- | --- | --- | --- |
| 動いている要件 | 13 | あり | あり |
| 必ず守る規則 | 12 | あり | あり |
| まだ動いていない要件 | 13 | なし | なし |
| 大会の提出物 | 4 | 対象外 | 1件だけ確認できる |

## 動いている要件

| 番号 | 内容 | 出典 | 実装 | テストケース |
| --- | --- | --- | --- | --- |
| R1 | 1人で開いても、専用の模擬の列で驚きの場面まで届く<br>`solo_visit` | 設計11 API POST /demo | 模擬の客が「いいよ」と答える: [`public.accept_by_demo`](<../migrations/20261230000002_solo_demo.sql#L72>)<br>その人専用の模擬の列を作る: [`public.start_demo`](<../migrations/20261230000002_solo_demo.sql#L32>)<br>押されたボタンを API の呼び出しに変え、次の場面を返す: [`perform`](<../apps/web/lib/perform.ts>) | [future self lets a first visitor go first](<../tests/screen/story.e2e.ts#L24>)<br>[test_first_solo_visit_borrows_from_the_future_self](<../tests/after_you_db.py#L102>) |
| R2 | 名前もメールアドレスも聞かず、ボタン1つで始められる<br>`no_sign_up_form` | 設計11 作る順番 1/4〜5 | 場面とボタンを描き、支払いはその場で断る: [`Demo`](<../apps/web/app/[lang]/components/demo.tsx>)、[`demo.module.css`](<../apps/web/app/[lang]/css/demo.module.css>)<br>最初に押したときに使い捨ての宛先で登録する: [`guestToken`](<../apps/web/lib/guest.ts>) | [nothing asks for a name or an email](<../tests/screen/story.e2e.ts#L64>) |
| R3 | 初めての人には未来の自分が現れ、足りない分を貸す<br>`future_self_lends` | 設計09 足したもの2 | 分を古い順に押さえ、足りなければ借りて、相手を選ぶ: [`public.open_ask`](<../migrations/20261230000001_after_you.sql#L126>)<br>押されたボタンを API の呼び出しに変え、次の場面を返す: [`perform`](<../apps/web/lib/perform.ts>) | [future self lets a first visitor go first](<../tests/screen/story.e2e.ts#L24>)<br>[test_first_solo_visit_borrows_from_the_future_self](<../tests/after_you_db.py#L102>) |
| R4 | だれかにゆずると、まず未来の自分に返し、残りを一言と一緒に貯める<br>`yield_pays_back` | 設計09 足したもの1と2 | ゆずって、先に借りを返し、残りを一言と貯める: [`public.yield_in_demo`](<../migrations/20261230000002_solo_demo.sql#L86>)<br>押されたボタンを API の呼び出しに変え、次の場面を返す: [`perform`](<../apps/web/lib/perform.ts>) | [giving up a place pays the loan and saves the rest](<../tests/screen/story.e2e.ts#L30>)<br>[test_giving_up_a_place_pays_the_loan_first](<../tests/after_you_db.py#L83>) |
| R5 | 急ぐ日に過去の自分が列に現れ、残した一言を話して分を払う<br>`past_self_appears` | 設計09 足したもの1 | 分を古い順に押さえ、足りなければ借りて、相手を選ぶ: [`public.open_ask`](<../migrations/20261230000001_after_you.sql#L126>)<br>サーバーの返した数字から見出しと説明を作る: [`tell`](<../apps/web/lib/tell.ts>)<br>押されたボタンを API の呼び出しに変え、次の場面を返す: [`perform`](<../apps/web/lib/perform.ts>) | [past self returns with the message left behind](<../tests/screen/story.e2e.ts#L35>)<br>[test_the_past_self_pays_with_the_message_left_behind](<../tests/after_you_db.py#L111>) |
| R6 | お金を払うボタンは必ず断る<br>`money_is_refused` | 設計09 足したもの4 | 場面とボタンを描き、支払いはその場で断る: [`Demo`](<../apps/web/app/[lang]/components/demo.tsx>)、[`demo.module.css`](<../apps/web/app/[lang]/css/demo.module.css>) | [money never buys a place](<../tests/screen/story.e2e.ts#L44>) |
| R7 | 模擬の客であることと、今日本当に動いた人を画面で説明する<br>`honest_story` | 設計09 ここはうそにしない | 列を描き、動いた人だけを目立たせる: [`Queue`](<../apps/web/app/[lang]/components/queue.tsx>)<br>場面とボタンを描き、支払いはその場で断る: [`Demo`](<../apps/web/app/[lang]/components/demo.tsx>)、[`demo.module.css`](<../apps/web/app/[lang]/css/demo.module.css>)<br>サーバーの返した数字から見出しと説明を作る: [`tell`](<../apps/web/lib/tell.ts>) | [future self lets a first visitor go first](<../tests/screen/story.e2e.ts#L24>)<br>[the screen says the other people are simulated](<../tests/screen/story.e2e.ts#L59>) |
| R8 | 頼んだあとにやめると、集まった分が元に戻る<br>`change_of_mind` | 設計11 API POST /asks/{id}/close | 押さえた分を元の財布に戻す: [`public.close_ask`](<../migrations/20261230000001_after_you.sql#L222>)、[`private.give_back`](<../migrations/20261230000001_after_you.sql#L107>)<br>押されたボタンを API の呼び出しに変え、次の場面を返す: [`perform`](<../apps/web/lib/perform.ts>) | [test_changing_your_mind_returns_the_minutes](<../tests/after_you_db.py#L57>)<br>[waiting after all returns the borrowed minutes](<../tests/screen/story.e2e.ts#L51>) |
| R9 | 日本語と英語で使え、選んだ言語かブラウザの言語で開く<br>`two_languages` | 依頼 2026-12-30 | 言語を切り替え、/ を開いた人をその言語のページへ送る: [`Header`](<../apps/web/app/[lang]/components/header.tsx>)、[`next.config.ts`](<../apps/web/next.config.ts>)<br>画面の文章を日本語と英語でそろえて持つ: [`COPIES`](<../apps/web/lib/copy/index.ts>) | [the front page follows the browser language](<../tests/screen/language.e2e.ts#L4>)<br>[the language picked last wins](<../tests/screen/language.e2e.ts#L12>)<br>[the whole story works in Japanese](<../tests/screen/language.e2e.ts#L21>) |
| R10 | ホーム画面に追加でき、電波がなくても開き、つながれば続けられる<br>`installable` | 依頼 2026-12-30 | service worker: [`offline.ts`](<../apps/web/lib/offline.ts>)、[`sw.js`](<../apps/web/public/sw.js>)<br>アプリの名前、アイコン、カバー画像を知らせる: [`layout.tsx`](<../apps/web/app/[lang]/layout.tsx>)、[`route.ts`](<../apps/web/app/[lang]/manifest.webmanifest/route.ts>)、[`art.html`](<../art/art.html>)<br>押されたボタンを API の呼び出しに変え、次の場面を返す: [`perform`](<../apps/web/lib/perform.ts>) | [each language has a manifest whose icons exist](<../tests/screen/install.e2e.ts#L46>)<br>[opening offline keeps the chosen language](<../tests/screen/install.e2e.ts#L18>)<br>[the page opens offline and recovers](<../tests/screen/install.e2e.ts#L6>) |
| R11 | 失敗したとき、もう一度で直るものだけ「もう一度」を出し、ほかは最初からやり直せる。やり直すときに古い数字は見せない<br>`way_out` | コードレビュー 2026-12-30 | 押されたボタンを API の呼び出しに変え、次の場面を返す: [`perform`](<../apps/web/lib/perform.ts>) | [a request that ended elsewhere offers only a fresh start](<../tests/screen/story.e2e.ts#L84>)<br>[starting over after a lost answer hides the old minutes](<../tests/screen/story.e2e.ts#L69>)<br>[the page opens offline and recovers](<../tests/screen/install.e2e.ts#L6>) |
| R12 | アイコンと、日英の 16:9 カバー画像がある<br>`icon_and_covers` | 依頼 2026-12-30 | アプリの名前、アイコン、カバー画像を知らせる: [`layout.tsx`](<../apps/web/app/[lang]/layout.tsx>)、[`route.ts`](<../apps/web/app/[lang]/manifest.webmanifest/route.ts>)、[`art.html`](<../art/art.html>) | [each language has a 16 by 9 cover](<../tests/screen/install.e2e.ts#L56>)<br>[each language has a manifest whose icons exist](<../tests/screen/install.e2e.ts#L46>) |
| R13 | 幅360ピクセルのスマホで、日英どちらも横にはみ出さない<br>`phone_layout` | 設計09 列に並んで使う場面 | 列を描き、動いた人だけを目立たせる: [`Queue`](<../apps/web/app/[lang]/components/queue.tsx>)<br>場面とボタンを描き、支払いはその場で断る: [`Demo`](<../apps/web/app/[lang]/components/demo.tsx>)、[`demo.module.css`](<../apps/web/app/[lang]/css/demo.module.css>) | [neither language scrolls sideways on a phone](<../tests/screen/language.e2e.ts#L31>) |

## 必ず守る規則

| 番号 | 内容 | 出典 | 実装 | テストケース |
| --- | --- | --- | --- | --- |
| K1 | 入れ替わるのは2人だけで、間の人の順番は変わらない<br>`bystanders_stay` | 設計11 データ | 列に鍵をかけ、2人の場所と分を同時に動かす: [`public.accept_ask`](<../migrations/20261230000001_after_you.sql#L214>)、[`private.swap`](<../migrations/20261230000001_after_you.sql#L173>) | [test_random_moves_never_create_minutes](<../tests/after_you_db.py#L142>)<br>[test_two_people_swap_and_nobody_else_moves](<../tests/after_you_db.py#L43>) |
| K2 | どんな操作を続けても、分の合計は変わらない<br>`minutes_are_conserved` | 設計11 設計で見つけて塞いだ穴 | 押さえた分を元の財布に戻す: [`public.close_ask`](<../migrations/20261230000001_after_you.sql#L222>)、[`private.give_back`](<../migrations/20261230000001_after_you.sql#L107>)<br>待って貯めた分だけを友だちの頼みに送る: [`public.gift_minutes`](<../migrations/20261230000001_after_you.sql#L151>)<br>分を古い順に押さえ、足りなければ借りて、相手を選ぶ: [`public.open_ask`](<../migrations/20261230000001_after_you.sql#L126>)<br>列に鍵をかけ、2人の場所と分を同時に動かす: [`public.accept_ask`](<../migrations/20261230000001_after_you.sql#L214>)、[`private.swap`](<../migrations/20261230000001_after_you.sql#L173>)<br>ゆずって、先に借りを返し、残りを一言と貯める: [`public.yield_in_demo`](<../migrations/20261230000002_solo_demo.sql#L86>) | [test_giving_up_a_place_cancels_your_own_request](<../tests/after_you_db.py#L88>)<br>[test_random_moves_never_create_minutes](<../tests/after_you_db.py#L142>)<br>[test_two_people_swap_and_nobody_else_moves](<../tests/after_you_db.py#L43>) |
| K3 | 同時に「いいよ」を押しても、入れ替わるのは1回だけ<br>`one_accept_wins` | 設計11 設計で見つけて塞いだ穴 | 列に鍵をかけ、2人の場所と分を同時に動かす: [`public.accept_ask`](<../migrations/20261230000001_after_you.sql#L214>)、[`private.swap`](<../migrations/20261230000001_after_you.sql#L173>) | [test_only_one_of_four_simultaneous_accepts_wins](<../tests/after_you_db.py#L133>) |
| K4 | 分が足りないときや、他人の場所では入れ替われない。余った分は戻る<br>`enough_minutes` | 設計11 設計で見つけて塞いだ穴 | 押さえた分を元の財布に戻す: [`public.close_ask`](<../migrations/20261230000001_after_you.sql#L222>)、[`private.give_back`](<../migrations/20261230000001_after_you.sql#L107>)<br>列に鍵をかけ、2人の場所と分を同時に動かす: [`public.accept_ask`](<../migrations/20261230000001_after_you.sql#L214>)、[`private.swap`](<../migrations/20261230000001_after_you.sql#L173>) | [test_accepting_needs_enough_minutes_and_your_own_place](<../tests/after_you_db.py#L52>)<br>[test_changing_your_mind_returns_the_minutes](<../tests/after_you_db.py#L57>) |
| K5 | 未来の自分から借りられるのは1人20分まで<br>`loan_limit` | 設計09 足したもの2 | 分を古い順に押さえ、足りなければ借りて、相手を選ぶ: [`public.open_ask`](<../migrations/20261230000001_after_you.sql#L126>) | [test_borrowing_stops_at_20_minutes](<../tests/after_you_db.py#L120>) |
| K6 | 貯めた分は古い順に使い、「いつの自分が払ったか」が記録どおりになる<br>`oldest_first` | 設計11 データ minute_lots | 分を古い順に押さえ、足りなければ借りて、相手を選ぶ: [`public.open_ask`](<../migrations/20261230000001_after_you.sql#L126>) | [test_oldest_minutes_are_spent_first](<../tests/after_you_db.py#L63>) |
| K7 | 模擬の列で貯めた分は、本物の列で使えない<br>`simulated_minutes_apart` | 設計11 設計で見つけて塞いだ穴 | 分を古い順に押さえ、足りなければ借りて、相手を選ぶ: [`public.open_ask`](<../migrations/20261230000001_after_you.sql#L126>) | [test_simulated_minutes_stay_in_simulated_lines](<../tests/after_you_db.py#L76>) |
| K8 | 友だちに送れるのは、自分が待って貯めた分だけ（DBの規則のみ。画面はまだ無い）<br>`only_waited_minutes_travel` | 設計11 設計で見つけて塞いだ穴 | 待って貯めた分だけを友だちの頼みに送る: [`public.gift_minutes`](<../migrations/20261230000001_after_you.sql#L151>) | [test_friends_send_only_minutes_they_waited_for](<../tests/after_you_db.py#L69>) |
| K9 | 本人の権限だけで動き、他人の列や財布は触れない<br>`callers_act_as_themselves` | 設計11 全体の形 | 5つの入口: [`backend.ts`](<../apps/web/lib/backend.ts>)<br>模擬の客が「いいよ」と答える: [`public.accept_by_demo`](<../migrations/20261230000002_solo_demo.sql#L72>)<br>その人専用の模擬の列を作る: [`public.start_demo`](<../migrations/20261230000002_solo_demo.sql#L32>)<br>ゆずって、先に借りを返し、残りを一言と貯める: [`public.yield_in_demo`](<../migrations/20261230000002_solo_demo.sql#L86>) | [test_solo_lines_belong_to_one_signed_in_person](<../tests/after_you_db.py#L125>)<br>[test_wallets_and_inner_functions_are_private](<../tests/after_you_db.py#L97>)<br>[the API refuses callers who are not signed in](<../tests/screen/api.e2e.ts#L3>) |
| K10 | 列を見ても、他の人の名前やIDは返さない<br>`others_stay_anonymous` | 設計11 API GET /queues/{id} | その人専用の模擬の列を作る: [`public.start_demo`](<../migrations/20261230000002_solo_demo.sql#L32>) | [test_first_solo_visit_borrows_from_the_future_self](<../tests/after_you_db.py#L102>) |
| K11 | 決めた形に合わない入力は、DBを呼ぶ前に断る<br>`input_is_checked` | 設計11 結論 zod | 5つの入口: [`backend.ts`](<../apps/web/lib/backend.ts>) | [the API refuses input outside the contract](<../tests/screen/api.e2e.ts#L13>) |
| K12 | 順番と分は端末に保存せず、必ずサーバーに聞く<br>`answers_are_not_stored` | 依頼 2026-12-30（PWA） | service worker: [`offline.ts`](<../apps/web/lib/offline.ts>)、[`sw.js`](<../apps/web/public/sw.js>) | [answers from the server are never stored](<../tests/screen/install.e2e.ts#L32>) |

## まだ動いていない要件

| 番号 | 内容 | 出典 |
| --- | --- | --- |
| P1 | 本物の列で、2台のスマホどうしが入れ替わる（DBの規則とテストだけある）<br>`two_phones_swap` | 設計11 作る順番 1/1〜2 |
| P2 | 「譲ってくれ」とリンクを X に投稿し、過去の自分が最初に返事をする<br>`ask_on_x` | 設計10 流れ |
| P3 | 友だちがリンクを開き、貯めた分を送る（DBの規則とテストだけある）<br>`friends_send_minutes` | 設計10 流れ |
| P4 | 「譲ってあげてもいいよ」と投稿し、渡す相手を自分で決める<br>`offer_on_x` | 設計10 流れ |
| P5 | ゆずる相手を FlexMatch で探す（いまはDBの検索で選んでいる）<br>`flexmatch_finds_yielder` | 設計09 足したもの3 |
| P6 | 「電車があと8分」を分数に直し、文は保存しない<br>`hurry_in_words` | 設計11 データ |
| P7 | Amplify の無料枠で公開され、審査中に誰でも開ける<br>`public_deployment` | 大会要件01 提出物 |
| P8 | 待てる人が、場所、どの列か、何分前と入れ替われるか、欲しいお礼の分、いつまで並ぶかを出す<br>`post_waiting_offer` | 依頼 2026-12-31 マケプレ型 |
| P9 | 急ぐ人が駅名や施設名で探すと、そこで出ている条件がカードで並ぶ。早くなる順で、時間切れの条件は出ない<br>`find_offers_by_place` | 依頼 2026-12-31 マケプレ型 |
| P10 | 駅のホーム、お店のレジ、テーマパークなどの施設で絞り込める<br>`filter_offers_by_kind` | 画面ラフ 2026-12-31 1. 探す |
| P11 | 頼む前に、入れ替わるのは2人だけであること、早くなる分、お礼、期限が見える。急ぐ理由は相手に見せない<br>`offer_shows_the_swap` | 画面ラフ 2026-12-31 2. 条件の詳細 |
| P12 | マッチすると、会う場所と、相手が自分で選んだ目印（服装や合言葉）が見える。名前やIDは出さない<br>`match_shows_where_to_meet` | 画面ラフ 2026-12-31 3. マッチ成立 |
| P13 | お礼の分は、2人が会えて入れ替わったと押してから動く。その前に取り消すと何も動かない<br>`thanks_move_after_meeting` | 画面ラフ 2026-12-31 3. マッチ成立 |

## 大会の提出物

| 番号 | 内容 | 出典 | 確認できるもの |
| --- | --- | --- | --- |
| S1 | README と OSI 承認ライセンスのある公開リポジトリ | 大会要件01 提出物 | [LICENSE](<../LICENSE>) |
| S2 | Agent Toolkit の Amplify スキルで作った証拠（導入ログは保存済み。このリポジトリには入れていない） | 大会要件01 提出物 | なし |
| S3 | 3分未満の公開デモ動画。音声で大会に触れる | 大会要件01 提出物 | なし |
| S4 | 必須7項目を書いた500語以上の記事と、カテゴリのタグ1つ | 記事の必須項目04 | なし |
