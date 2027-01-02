import ael
import ael.impl
import ael.ref

ael.Component("screen") {
    title = "Screen"
    statement = "Draws the line, the past self and the USDC, and leaves every decision to the server."
    description = "画面。ボタンを押すと story に頼み、返ってきた場面だけを描く"
    uses = [ael.Use(ref.component("story")) { purpose = "押されたボタンを次の場面に変える" }, ael.Use(ref.component("offline")) { purpose = "service worker を登録する" }]
    forbids = [
        ael.Forbid(ref.component("api")) { reason = "Server code and its credentials must reach the browser only as HTTP answers." }
    ]
}
impl.Bind(ref.component("screen")) {
    owns = [
        impl.glob("apps/web/app/[[]lang[]]/**")
        impl.glob("apps/web/lib/chime.ts")
        impl.glob("apps/web/next.config.ts")
        impl.glob("apps/web/app/route.ts")
    ]
}

ael.Component("story") {
    title = "Story"
    statement = "Turns each press into the next scene and explains it with the numbers the server returned."
    description = "場面の進み方、通信、日英の文章"
    uses = [ael.Use(ref.component("contract")) { purpose = "契約から作った API の呼び出しを使う" }]
    forbids = [
        ael.Forbid(ref.component("api")) { reason = "Server code and its credentials must reach the browser only as HTTP answers." }
    ]
}
impl.Bind(ref.component("story")) {
    owns = [
        impl.glob("apps/web/lib/story.ts")
        impl.glob("apps/web/lib/client.ts")
        impl.glob("apps/web/lib/market.ts")
        impl.glob("apps/web/lib/trade.ts")
        impl.glob("apps/web/lib/perform.ts")
        impl.glob("apps/web/lib/tell.ts")
        impl.glob("apps/web/lib/guest.ts")
        impl.glob("apps/web/lib/lang.ts")
        impl.glob("apps/web/lib/copy/**")
    ]
}

ael.Component("offline") {
    title = "Offline shell"
    statement = "Keeps pages and files on the phone, so the installed app opens without a connection."
    description = "service worker。ページと画像だけを保存する"
    satisfies = [ref.requirement("installable")]
    preserves = [ref.invariant("answers_are_not_stored")]
}
impl.Bind(ref.component("offline")) {
    owns = [impl.glob("apps/web/lib/offline.ts"), impl.glob("apps/web/public/sw.js")]
    code = [
        impl.file("apps/web/public/sw.js", purpose = "保存するものと、しないものを決める")
        impl.file("apps/web/lib/offline.ts", purpose = "service worker の登録")
    ]
}

ael.Component("contract") {
    title = "Contract"
    statement = "Defines every request and answer once with zod, and generates the OpenAPI file from it."
    description = "API の入出力の決まり"
}
impl.Bind(ref.component("contract")) {
    owns = [impl.glob("packages/contract/src/**")]
    code = [impl.file("packages/contract/src/index.ts", purpose = "入力と返事の形")]
}

ael.Component("api") {
    title = "API"
    statement = "Checks each request and calls one database function with the caller's own token."
    description = "13の入口。判断はせず、確かめて DB に渡す"
    uses = [
        ael.Use(ref.component("contract")) { purpose = "入力を確かめる" }
        ael.Use(ref.component("ledger")) { purpose = "DB の関数を呼ぶ" }
    ]
    preserves = [ref.invariant("callers_act_as_themselves"), ref.invariant("input_is_checked")]
}
impl.Bind(ref.component("api")) {
    owns = [impl.glob("apps/web/app/api/**"), impl.glob("apps/web/lib/backend.ts")]
    code = [impl.file("apps/web/lib/backend.ts", purpose = "本人の確認、入力の確認、DB の呼び出し")]
}

ael.Component("ledger") {
    title = "Ledger"
    statement = "Decides swaps, thanks, gifts and refunds inside PostgreSQL, one transaction for each decision."
    description = "列と USDC の帳簿。順番と USDC を変えられるのはここだけ"
}
impl.Bind(ref.component("ledger")) {
    code = [
        impl.file("migrations/20261230000001_after_you.sql", purpose = "列、USDC、入れ替わりの規則")
        impl.file("migrations/20261230000002_solo_demo.sql", purpose = "1人で試す模擬の列")
        impl.file("migrations/20261231000001_offers.sql", purpose = "待てる人の条件、マッチ、お礼の受け渡し")
        impl.file("migrations/20270101000001_meeting_code.sql", purpose = "会えたことを番号で確かめる")
        impl.file("migrations/20270102000001_search_words.sql", purpose = "場所の名前を語の切れ目で探す")
    ]
}

ael.Operation(ref.component("ledger"), "start_demo") {
    title = "Start a private line"
    statement = "Creates a line of simulated customers that belongs to the signed-in visitor alone."
    description = "その人専用の模擬の列を作る"
    satisfies = [
        ref.requirement("solo_visit")
    ]
    preserves = [
        ref.invariant("others_stay_anonymous")
        ref.invariant("callers_act_as_themselves")
    ]
}
impl.Bind(ref.component("ledger").operation("start_demo")) {
    code = [impl.file("migrations/20261230000002_solo_demo.sql", purpose = "public.start_demo")]
}

ael.Operation(ref.component("ledger"), "open_ask") {
    title = "Ask for a place"
    statement = "Asks at the price the yielder set, reserves the oldest USDC and tells how much is missing."
    description = "ゆずる人が決めたお礼で頼み、貯めた USDC を古い順に押さえる。足りなければ、足りない額を返す"
    satisfies = [
        ref.requirement("story_starts_by_yielding")
        ref.requirement("past_self_appears")
        ref.requirement("short_on_usdc")
    ]
    preserves = [
        ref.invariant("oldest_first")
        ref.invariant("simulated_usdc_apart")
        ref.invariant("usdc_is_conserved")
    ]
}
impl.Bind(ref.component("ledger").operation("open_ask")) {
    code = [
        impl.file("migrations/20261230000001_after_you.sql", purpose = "public.open_ask / private.take")
        impl.file("migrations/20261230000002_solo_demo.sql", purpose = "public.ask_in_line")
    ]
}

ael.Operation(ref.component("ledger"), "swap") {
    title = "Swap two places"
    statement = "Locks the line, exchanges two places and pays the thanks in one transaction."
    description = "列に鍵をかけ、2人の場所と USDC を同時に動かす"
    preserves = [
        ref.invariant("bystanders_stay")
        ref.invariant("usdc_is_conserved")
        ref.invariant("one_accept_wins")
        ref.invariant("enough_thanks")
    ]
}
impl.Bind(ref.component("ledger").operation("swap")) {
    code = [impl.file("migrations/20261230000001_after_you.sql", purpose = "public.accept_ask / private.swap")]
}

ael.Operation(ref.component("ledger"), "accept_by_demo") {
    title = "Simulated customer accepts"
    statement = "Lets a simulated customer accept a request inside the visitor's own simulated line."
    description = "模擬の客が「いいよ」と答える"
    satisfies = [
        ref.requirement("solo_visit")
    ]
    preserves = [
        ref.invariant("callers_act_as_themselves")
    ]
}
impl.Bind(ref.component("ledger").operation("accept_by_demo")) {
    code = [impl.file("migrations/20261230000002_solo_demo.sql", purpose = "public.accept_by_demo")]
}

ael.Operation(ref.component("ledger"), "yield_in_demo") {
    title = "Give up a place"
    statement = "Lets the visitor give a place to a simulated customer, save the whole thanks and leave a message."
    description = "ゆずって、お礼の全額を一言と貯める"
    satisfies = [
        ref.requirement("yield_pays_back")
    ]
    preserves = [
        ref.invariant("usdc_is_conserved")
        ref.invariant("callers_act_as_themselves")
    ]
}
impl.Bind(ref.component("ledger").operation("yield_in_demo")) {
    code = [impl.file("migrations/20261230000002_solo_demo.sql", purpose = "public.yield_in_demo")]
}

ael.Operation(ref.component("ledger"), "close_ask") {
    title = "Cancel a request"
    statement = "Returns all reserved USDC to the wallet it came from and closes the request."
    description = "押さえた USDC を元の財布に戻す"
    satisfies = [
        ref.requirement("change_of_mind")
    ]
    preserves = [
        ref.invariant("usdc_is_conserved")
        ref.invariant("enough_thanks")
    ]
}
impl.Bind(ref.component("ledger").operation("close_ask")) {
    code = [impl.file("migrations/20261230000001_after_you.sql", purpose = "public.close_ask / private.give_back")]
}

ael.Operation(ref.component("ledger"), "gift_usdc") {
    title = "Send USDC"
    statement = "Moves USDC that the giver earned by yielding to another person's request."
    description = "ゆずって貯めた USDC だけを友だちの頼みに送る"
    preserves = [
        ref.invariant("only_earned_usdc_travels")
        ref.invariant("usdc_is_conserved")
    ]
}
impl.Bind(ref.component("ledger").operation("gift_usdc")) {
    code = [impl.file("migrations/20261230000001_after_you.sql", purpose = "public.gift_usdc")]
}

ael.Operation(ref.component("screen"), "show_scene") {
    title = "Show the scene"
    statement = "Draws the current scene with its buttons and answers the top up button without calling the server."
    description = "場面とボタンを描き、買い足しはその場で断る"
    satisfies = [
        ref.requirement("no_sign_up_form")
        ref.requirement("top_up_is_refused")
        ref.requirement("trial_usdc_is_labelled")
        ref.requirement("honest_story")
        ref.requirement("phone_layout")
    ]
}
impl.Bind(ref.component("screen").operation("show_scene")) {
    code = [
        impl.symbol("Demo", file = "apps/web/app/[lang]/components/demo.tsx")
        impl.file("apps/web/app/[lang]/css/demo.module.css", purpose = "狭い画面に収める見た目")
    ]
}

ael.Operation(ref.component("screen"), "show_queue") {
    title = "Show the line"
    statement = "Draws everyone in the line and highlights only the people who swapped."
    description = "列を描き、動いた人だけを目立たせる"
    satisfies = [
        ref.requirement("honest_story")
        ref.requirement("phone_layout")
    ]
}
impl.Bind(ref.component("screen").operation("show_queue")) {
    code = [
        impl.symbol("Queue", file = "apps/web/app/[lang]/components/queue.tsx")
    ]
}

ael.Operation(ref.component("screen"), "choose_language") {
    title = "Choose the language"
    statement = "Sends the front page to the language picked last, or to the one the browser prefers."
    description = "言語を切り替え、/ を開いた人をその言語のページへ送る"
    satisfies = [
        ref.requirement("two_languages")
    ]
}
impl.Bind(ref.component("screen").operation("choose_language")) {
    code = [
        impl.symbol("Header", file = "apps/web/app/[lang]/components/header.tsx")
        impl.file("apps/web/app/route.ts", purpose = "言語の振り分け")
    ]
}

ael.Operation(ref.component("screen"), "describe_app") {
    title = "Describe the app"
    statement = "Publishes a manifest with the icon and a cover image for each language."
    description = "アプリの名前、アイコン、カバー画像を知らせる"
    satisfies = [
        ref.requirement("installable")
        ref.requirement("icon_and_covers")
    ]
}
impl.Bind(ref.component("screen").operation("describe_app")) {
    code = [
        impl.file("apps/web/app/[lang]/manifest.webmanifest/route.ts", purpose = "言語ごとの manifest")
        impl.file("apps/web/app/[lang]/layout.tsx", purpose = "カバー画像とアイコンの指定")
        impl.file("art/art.html", purpose = "アイコンとカバー画像の原画")
    ]
}

ael.Operation(ref.component("story"), "play") {
    title = "Play the next scene"
    statement = "Turns one press into API calls and returns either the next scene or a note about what failed."
    description = "押されたボタンを API の呼び出しに変え、次の場面を返す"
    satisfies = [
        ref.requirement("solo_visit")
        ref.requirement("story_starts_by_yielding")
        ref.requirement("yield_pays_back")
        ref.requirement("past_self_appears")
        ref.requirement("change_of_mind")
        ref.requirement("short_on_usdc")
        ref.requirement("way_out")
        ref.requirement("installable")
    ]
}
impl.Bind(ref.component("story").operation("play")) {
    code = [
        impl.symbol("perform", file = "apps/web/lib/perform.ts")
    ]
}

ael.Operation(ref.component("story"), "explain") {
    title = "Explain the scene"
    statement = "Writes the headline and the explanation from the numbers the server returned."
    description = "サーバーの返した数字から見出しと説明を作る"
    satisfies = [
        ref.requirement("honest_story")
        ref.requirement("past_self_appears")
    ]
}
impl.Bind(ref.component("story").operation("explain")) {
    code = [
        impl.symbol("tell", file = "apps/web/lib/tell.ts")
    ]
}

ael.Operation(ref.component("story"), "join_as_guest") {
    title = "Join as a guest"
    statement = "Creates a throwaway account at the first press and keeps its token for later calls."
    description = "最初に押したときに使い捨ての宛先で登録する"
    satisfies = [
        ref.requirement("no_sign_up_form")
    ]
}
impl.Bind(ref.component("story").operation("join_as_guest")) {
    code = [
        impl.symbol("guestToken", file = "apps/web/lib/guest.ts")
    ]
}

ael.Operation(ref.component("story"), "speak") {
    title = "Speak two languages"
    statement = "Holds every sentence in Japanese and English under one shared type."
    description = "画面の文章を日本語と英語でそろえて持つ"
    satisfies = [
        ref.requirement("two_languages")
    ]
}
impl.Bind(ref.component("story").operation("speak")) {
    code = [
        impl.symbol("COPIES", file = "apps/web/lib/copy/index.ts")
    ]
}

ael.Operation(ref.component("ledger"), "post_offer") {
    title = "Post an offer"
    statement = "Keeps one live offer per person with its place, line, terms and deadline."
    description = "待てる人の条件を1人1つだけ預かる"
    satisfies = [
        ref.requirement("post_waiting_offer")
        ref.requirement("yielder_sets_the_price")
    ]
    preserves = [
        ref.invariant("callers_act_as_themselves")
    ]
}
impl.Bind(ref.component("ledger").operation("post_offer")) {
    code = [
        impl.file("migrations/20270101000001_meeting_code.sql", purpose = "public.post_offer")
        impl.file("migrations/20261231000001_offers.sql", purpose = "public.list_spots")
    ]
}

ael.Operation(ref.component("ledger"), "find_offers") {
    title = "Find offers"
    statement = "Returns open offers at a place, soonest first, without names, user IDs or signs."
    description = "場所と種類で条件を探し、早くなる順に返す"
    satisfies = [
        ref.requirement("find_offers_by_place")
        ref.requirement("filter_offers_by_kind")
        ref.requirement("offer_shows_the_swap")
        ref.requirement("past_self_pays_in_market")
        ref.requirement("trial_usdc_is_labelled")
        ref.requirement("short_on_usdc")
    ]
    preserves = [
        ref.invariant("others_stay_anonymous")
        ref.invariant("simulated_usdc_apart")
    ]
}
impl.Bind(ref.component("ledger").operation("find_offers")) {
    code = [
        impl.file("migrations/20270102000001_search_words.sql", purpose = "public.find_offers / private.names_place")
        impl.file("migrations/20261231000001_offers.sql", purpose = "private.price / private.welcome")
    ]
}

ael.Operation(ref.component("ledger"), "ask_offer") {
    title = "Choose an offer"
    statement = "Locks the offer, reserves the thanks and shows both people the meeting point and what the other wears."
    description = "条件を1人だけが選べるようにし、お礼の USDC を押さえる"
    satisfies = [
        ref.requirement("match_shows_where_to_meet")
    ]
    preserves = [
        ref.invariant("one_accept_wins")
        ref.invariant("enough_thanks")
        ref.invariant("oldest_first")
        ref.invariant("simulated_usdc_apart")
        ref.invariant("others_stay_anonymous")
    ]
}
impl.Bind(ref.component("ledger").operation("ask_offer")) {
    code = [
        impl.file("migrations/20270101000001_meeting_code.sql", purpose = "public.ask_offer")
    ]
}

ael.Operation(ref.component("ledger"), "enter_code") {
    title = "Enter the number"
    statement = "Pays the reserved thanks when the yielder enters the number on the payer's screen, and counts wrong tries."
    description = "ゆずる人が入れた番号が合えば、お礼の USDC を渡す。違えば残りの回数を減らす"
    satisfies = [
        ref.requirement("thanks_move_after_meeting")
    ]
    preserves = [
        ref.invariant("usdc_is_conserved")
        ref.invariant("callers_act_as_themselves")
    ]
}
impl.Bind(ref.component("ledger").operation("enter_code")) {
    code = [
        impl.file("migrations/20270101000001_meeting_code.sql", purpose = "public.enter_code")
    ]
}

ael.Operation(ref.component("ledger"), "renew_code") {
    title = "Make a new number"
    statement = "Lets only the payer replace a number that stopped working."
    description = "使えなくなった番号を、払う人だけが作り直せる"
    satisfies = [
        ref.requirement("thanks_move_after_meeting")
    ]
    preserves = [
        ref.invariant("callers_act_as_themselves")
    ]
}
impl.Bind(ref.component("ledger").operation("renew_code")) {
    code = [
        impl.file("migrations/20270101000001_meeting_code.sql", purpose = "public.renew_code / private.new_code")
    ]
}

ael.Operation(ref.component("ledger"), "leave_message") {
    title = "Leave a word"
    statement = "Lets the yielder attach one chosen message to the thanks that arrived, once."
    description = "届いたお礼に、いつかの自分への一言を1回だけ付ける"
    satisfies = [
        ref.requirement("yield_pays_back")
    ]
    preserves = [
        ref.invariant("callers_act_as_themselves")
    ]
}
impl.Bind(ref.component("ledger").operation("leave_message")) {
    code = [
        impl.file("migrations/20261231000001_offers.sql", purpose = "public.leave_message")
    ]
}

ael.Operation(ref.component("ledger"), "cancel_offer") {
    title = "Cancel an offer or a match"
    statement = "Returns the reserved USDC to where they came from, and reopens the offer when the hurried person leaves."
    description = "マッチや条件を取り消し、押さえた USDC を元に戻す"
    satisfies = [
        ref.requirement("thanks_move_after_meeting")
    ]
    preserves = [
        ref.invariant("usdc_is_conserved")
        ref.invariant("callers_act_as_themselves")
    ]
}
impl.Bind(ref.component("ledger").operation("cancel_offer")) {
    code = [
        impl.file("migrations/20270101000001_meeting_code.sql", purpose = "public.cancel_offer")
    ]
}

ael.Operation(ref.component("screen"), "search_offers") {
    title = "Search offers"
    statement = "Draws the search box, the kind chips and the offer cards, and marks simulated offers."
    description = "探す画面。検索欄、種類、条件のカードを描く"
    satisfies = [
        ref.requirement("find_offers_by_place")
        ref.requirement("filter_offers_by_kind")
        ref.requirement("honest_story")
        ref.requirement("phone_layout")
    ]
}
impl.Bind(ref.component("screen").operation("search_offers")) {
    code = [
        impl.symbol("OfferSearch", file = "apps/web/app/[lang]/components/offer-search.tsx")
    ]
}

ael.Operation(ref.component("screen"), "draw_offer_map") {
    title = "Draw the offer map"
    statement = "Places a pin for each place with open offers, merges pins too close to press apart, and draws nothing when the map cannot load."
    description = "条件のある場所にピンを立てる。押し分けられないピンはまとめ、地図が読めなければ何も出さない"
    satisfies = [
        ref.requirement("choose_on_a_map")
        ref.requirement("location_stays_on_the_phone")
        ref.requirement("cards_without_the_map")
        ref.requirement("honest_story")
        ref.requirement("phone_layout")
    ]
}
impl.Bind(ref.component("screen").operation("draw_offer_map")) {
    code = [
        impl.symbol("OfferMap", file = "apps/web/app/[lang]/components/offer-map.tsx")
        impl.symbol("pinsFor", file = "apps/web/lib/places.ts")
    ]
}

ael.Operation(ref.component("screen"), "show_offer") {
    title = "Show one offer"
    statement = "Draws who changes places, the terms and which past day pays, or the ways out when USDC is short."
    description = "条件の詳細画面。入れ替わる2人、条件、いつの自分が払うかを見せる。足りなければ別の道を出す"
    satisfies = [
        ref.requirement("offer_shows_the_swap")
        ref.requirement("past_self_pays_in_market")
        ref.requirement("short_on_usdc")
    ]
}
impl.Bind(ref.component("screen").operation("show_offer")) {
    code = [
        impl.symbol("OfferDetail", file = "apps/web/app/[lang]/components/offer-detail.tsx")
    ]
}

ael.Operation(ref.component("screen"), "write_offer") {
    title = "Write an offer"
    statement = "Collects the place, the line, the terms and the signs from a person who can wait."
    description = "条件を出す画面"
    satisfies = [
        ref.requirement("post_waiting_offer")
        ref.requirement("yielder_sets_the_price")
    ]
}
impl.Bind(ref.component("screen").operation("write_offer")) {
    code = [
        impl.symbol("OfferForm", file = "apps/web/app/[lang]/components/offer-form.tsx")
    ]
}

ael.Operation(ref.component("screen"), "show_deal") {
    title = "Show the deal"
    statement = "Draws the meeting point, what the other wears, the number to show or enter, and the words a yielder can leave."
    description = "マッチの画面。会う場所、服装、見せる番号か入力する欄、「取り消す」、届いたあとの一言を出す"
    satisfies = [
        ref.requirement("match_shows_where_to_meet")
        ref.requirement("thanks_move_after_meeting")
        ref.requirement("yield_pays_back")
    ]
}
impl.Bind(ref.component("screen").operation("show_deal")) {
    code = [
        impl.symbol("DealView", file = "apps/web/app/[lang]/components/deal.tsx")
    ]
}

ael.Operation(ref.component("screen"), "wait_for_news") {
    title = "Wait for news"
    statement = "Checks the deal every few seconds while the waiting screen is in view, and shows a change with a sound."
    description = "待つ画面を見ている間だけ様子を見に行き、変わったら見出しと音で知らせる"
    satisfies = [
        ref.requirement("news_comes_by_itself")
    ]
}
impl.Bind(ref.component("screen").operation("wait_for_news")) {
    code = [
        impl.symbol("Market", file = "apps/web/app/[lang]/components/market.tsx")
        impl.symbol("chime", file = "apps/web/lib/chime.ts")
    ]
}

ael.Operation(ref.component("story"), "trade") {
    title = "Trade places"
    statement = "Turns one press in the market into an API call and returns the view to show next."
    description = "探す、出す、頼む、会えた、取り消すを API の呼び出しに変える"
    satisfies = [
        ref.requirement("post_waiting_offer")
        ref.requirement("find_offers_by_place")
        ref.requirement("thanks_move_after_meeting")
        ref.requirement("way_out")
    ]
}
impl.Bind(ref.component("story").operation("trade")) {
    code = [
        impl.symbol("trade", file = "apps/web/lib/trade.ts")
    ]
}
