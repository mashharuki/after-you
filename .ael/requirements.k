import ael
import ael.impl
import ael.ref

# 動いている要件。description は docs/traceability.md の「要件」、rationale は「出典」の列に出る。
# どの部品が満たすかは system.k の satisfies、どの試験が確かめるかは下の verified_by に書く

ael.Requirement("solo_visit") {
    title = "Works for one visitor alone"
    statement = "One visitor can reach the surprise alone, because the app builds a private line of simulated customers."
    description = "1人で開いても、専用の模擬の列で驚きの場面まで届く"
    rationale = "設計11 API POST /demo"
}

ael.Requirement("no_sign_up_form") {
    title = "No sign-up form"
    statement = "A visitor starts with one press, and no screen asks for a name or an email address."
    description = "名前もメールアドレスも聞かず、ボタン1つで始められる"
    rationale = "設計11 作る順番 1/4〜5"
}

ael.Requirement("story_starts_by_yielding") {
    title = "The story starts by yielding"
    statement = "A first visitor gives up a place, saves the thanks, and meets their past self on the busy day that follows."
    description = "初めての人はゆずる日から始まり、続く急ぐ日に必ず過去の自分に会える"
    rationale = "依頼 2026-12-31 USDC に統一"
}

ael.Requirement("yield_pays_back") {
    title = "Giving up a place pays back"
    statement = "Giving up a place saves the whole thanks in USDC with one chosen message."
    description = "だれかにゆずると、お礼の USDC の全額を一言と一緒に貯める"
    rationale = "設計09 足したもの1、依頼 2026-12-31 USDC に統一"
}

ael.Requirement("past_self_appears") {
    title = "Past self appears"
    statement = "On a later busy day someone in line gives up the place, and the past self, shown outside the line, repeats the message left behind and pays the USDC."
    description = "急ぐ日に列の人がゆずり、列の外に現れた過去の自分が、残した一言を話して USDC を払う"
    rationale = "設計09 足したもの1"
}

ael.Requirement("top_up_is_refused") {
    title = "Topping up is refused"
    statement = "Pressing the top up button explains that USDC comes only from yielding and changes nothing in the line."
    description = "USDC を買い足すボタンは必ず断る。ゆずった人だけが貯められる"
    rationale = "設計09 足したもの4、依頼 2026-12-31 USDC に統一"
}

ael.Requirement("honest_story") {
    title = "The story stays honest"
    statement = "The screen says which people are simulated and who really swapped places today."
    description = "模擬の客であることと、今日本当に動いた人を画面で説明する"
    rationale = "設計09 ここはうそにしない"
}

ael.Requirement("change_of_mind") {
    title = "Changing your mind is free"
    statement = "A visitor who decides to wait after all gets all of the collected USDC back."
    description = "頼んだあとにやめると、集まった USDC が元に戻る"
    rationale = "設計11 API POST /asks/{id}/close"
}

ael.Requirement("two_languages") {
    title = "Japanese and English"
    statement = "Every screen exists in Japanese and English, and the front page follows the last choice, then the browser."
    description = "日本語と英語で使え、選んだ言語かブラウザの言語で開く"
    rationale = "依頼 2026-12-30"
}

ael.Requirement("installable") {
    title = "Installable app"
    statement = "A phone can install the app, and the installed app opens without a connection and recovers when it returns. Opening a page while connected asks for the latest version."
    description = "ホーム画面に追加でき、電波がなくても開き、つながれば続けられる。つながっているときは、開くたびに新しい版を確かめる"
    rationale = "依頼 2026-12-30"
}

ael.Requirement("way_out") {
    title = "Always a way out"
    statement = "A failure offers another try only when trying again can help, and otherwise a fresh start."
    description = "失敗したとき、もう一度で直るものだけ「もう一度」を出し、ほかは最初からやり直せる。やり直すときに古い数字は見せない"
    rationale = "コードレビュー 2026-12-30"
}

ael.Requirement("icon_and_covers") {
    title = "Icon and covers"
    statement = "The app ships its own icon and a 16 by 9 cover image in each language."
    description = "アイコンと、日英の 16:9 カバー画像がある"
    rationale = "依頼 2026-12-30"
}

ael.Requirement("phone_layout") {
    title = "Fits a phone"
    statement = "The screen fits a 360 pixel wide phone without sideways scrolling in both languages."
    description = "幅360ピクセルのスマホで、日英どちらも横にはみ出さない"
    rationale = "設計09 列に並んで使う場面"
}

# マケプレ型。待てる人が条件を出し、急ぐ人が場所で探して選ぶ。
# お礼は、ゆずって貯めたお試しの USDC と、最初に一度だけ渡す分だけ。買い足しは top_up_is_refused で断る

ael.Requirement("post_waiting_offer") {
    title = "Post a waiting offer"
    statement = "A person who can wait posts the place, the line, how far ahead they can swap, the USDC they want as thanks and how long they stay in line."
    description = "待てる人が、場所、どの列か、何分前と入れ替われるか、欲しいお礼の USDC、いつまで並ぶかを出す"
    rationale = "依頼 2026-12-31 マケプレ型"
}

ael.Requirement("find_offers_by_place") {
    title = "Find offers by place"
    statement = "A person in a hurry types a station or facility name and sees the open offers there as cards, sorted by how much sooner they get in, and expired offers never appear."
    description = "急ぐ人が駅名や施設名で探すと、そこで出ている条件がカードで並ぶ。早くなる順で、時間切れの条件は出ない"
    rationale = "依頼 2026-12-31 マケプレ型"
}

ael.Requirement("filter_offers_by_kind") {
    title = "Filter offers by kind"
    statement = "The list narrows to station platforms, shop counters or facilities such as theme parks with one tap."
    description = "駅のホーム、お店のレジ、テーマパークなどの施設で絞り込める"
    rationale = "画面ラフ 2026-12-31 1. 探す"
}

ael.Requirement("choose_on_a_map") {
    title = "Choose on a map"
    statement = "After a search, a person in a hurry sees on a map where the offers are and how much sooner each gets in, and one press on a pin narrows the cards to that place. Simulated offers say so on the pin."
    description = "探したあと、どこで何分早くなるかが地図のピンで分かり、ピンを押すとその場所のカードだけになる。模擬の条件はピンにも模擬と出る"
    rationale = "依頼 2027-01-01 地図から視覚的に選ぶ"
}

ael.Requirement("location_stays_on_the_phone") {
    title = "The location stays on the phone"
    statement = "With the current location on, the map shows it and the nearest offers come first, and its coordinates are never sent to anyone."
    description = "現在地を出すと、地図に点が出てカードが近い順に並ぶ。現在地の座標はどこにも送らない"
    rationale = "依頼 2027-01-01 GPS と合わせる"
}

ael.Requirement("cards_without_the_map") {
    title = "Cards work without the map"
    statement = "When the map cannot be drawn or does not arrive, the cards alone are enough to choose an offer."
    description = "地図を描けない、または届かないときも、カードだけで選べる"
    rationale = "依頼 2027-01-02 地図の機能"
}

ael.Requirement("offer_shows_the_swap") {
    title = "An offer shows the swap"
    statement = "Before asking, the person in a hurry sees that only the two of them change places, how much sooner they get in, the thanks and the deadline, while the reason for hurrying stays hidden."
    description = "頼む前に、入れ替わるのは2人だけであること、早くなる時間、お礼の USDC、期限が見える。急ぐ理由は相手に見せない"
    rationale = "画面ラフ 2026-12-31 2. 条件の詳細"
}

ael.Requirement("match_shows_where_to_meet") {
    title = "A match shows where to meet"
    statement = "After a match both people see the meeting point and what the other chose to say they wear or carry, and never a name or user ID."
    description = "マッチすると、会う場所と、相手が自分で選んだ目印（服装・持ち物）が見える。名前やIDは出さない"
    rationale = "画面ラフ 2026-12-31 3. マッチ成立"
}

ael.Requirement("news_comes_by_itself") {
    title = "News comes by itself"
    statement = "While a person looks at the waiting screen, a match, a confirmed swap or a cancellation shows up within seconds with a sound and no press. The checks stop when the screen is hidden, the server says the time ran out or the swap ends, and at most an hour after a match. The person can try the sound while waiting. The news also pops up on top of the screen for a few seconds, and a match and a confirmed swap do so for both people, whoever pressed."
    description = "待つ画面を見ている間は、マッチ、成立、取り消しが、押さなくても数秒で音と一緒に出る。画面を隠したとき、サーバーが期限切れと答えたとき、約束が終わったときは、問い合わせを止める。マッチのあとは、長くても1時間で止める。音は、待ちながら試せる。お知らせは、画面の上にも数秒出る。マッチと成立は、押した側にも出る"
    rationale = "依頼 2027-01-01 マッチしたことが気づきにくい"
}

ael.Requirement("thanks_move_after_meeting") {
    title = "Thanks move after meeting"
    statement = "The thanks in USDC move only when the yielder enters the 4-digit number that only the payer sees, and cancelling before that moves nothing. After five wrong tries the number stops working until the payer makes a new one."
    description = "お礼の USDC は、払う人にだけ見える4桁の番号を、ゆずる人が入力したときに動く。その前に取り消すと何も動かない。5回まちがえると、払う人が作り直すまで、その番号は使えない"
    rationale = "依頼 2027-01-01 合言葉の答え合わせが分かりづらい"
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

impl.Bind(ref.requirement("solo_visit")) {
    verified_by = [
        impl.symbol("the_first_visit_ends_with_the_past_self_paying")
        impl.symbol("test_the_first_visit_meets_the_past_self")
    ]
}

impl.Bind(ref.requirement("no_sign_up_form")) {
    verified_by = [
        impl.symbol("nothing_asks_for_a_name_or_an_email")
        impl.symbol("a_crowded_start_waits_and_still_begins_with_one_press")
    ]
}

impl.Bind(ref.requirement("story_starts_by_yielding")) {
    verified_by = [
        impl.symbol("the_first_visit_ends_with_the_past_self_paying")
        impl.symbol("test_the_first_visit_meets_the_past_self")
    ]
}

impl.Bind(ref.requirement("yield_pays_back")) {
    verified_by = [
        impl.symbol("giving_up_a_place_saves_all_the_thanks")
        impl.symbol("trying_again_after_a_lost_answer_saves_the_thanks_only_once")
        impl.symbol("a_yielder_leaves_a_word_after_the_thanks_arrive")
        impl.symbol("test_giving_up_a_place_saves_all_the_thanks")
        impl.symbol("test_a_yielder_leaves_a_message_after_the_thanks_arrive")
    ]
}

impl.Bind(ref.requirement("past_self_appears")) {
    verified_by = [
        impl.symbol("the_past_self_pays_from_outside_the_line")
        impl.symbol("the_first_visit_ends_with_the_past_self_paying")
        impl.symbol("test_the_first_visit_meets_the_past_self")
    ]
}

impl.Bind(ref.requirement("top_up_is_refused")) {
    verified_by = [
        impl.symbol("topping_up_is_always_refused")
    ]
}

impl.Bind(ref.requirement("yielder_sets_the_price")) {
    verified_by = [
        impl.symbol("a_person_who_can_wait_posts_an_offer")
        impl.symbol("a_yielder_can_ask_for_nothing")
        impl.symbol("test_the_yielder_sets_the_price")
    ]
}

impl.Bind(ref.requirement("past_self_pays_in_market")) {
    verified_by = [
        impl.symbol("past_self_pays_in_the_market_with_the_message_left_behind")
        impl.symbol("leaving_the_story_halfway_keeps_the_saved_usdc")
        impl.symbol("test_leaving_the_story_halfway_returns_the_usdc")
        impl.symbol("test_an_offer_shows_who_pays_and_never_the_signs")
    ]
}

impl.Bind(ref.requirement("trial_usdc_is_labelled")) {
    verified_by = [
        impl.symbol("every_amount_is_labelled_as_trial_usdc")
        impl.symbol("test_trial_usdc_arrives_once_and_is_spent_last")
    ]
}

impl.Bind(ref.requirement("short_on_usdc")) {
    verified_by = [
        impl.symbol("usdc_spent_elsewhere_leaves_a_way_to_earn_more")
        impl.symbol("a_short_wallet_leads_to_free_offers_and_to_yielding")
        impl.symbol("test_a_short_wallet_cannot_ask")
        impl.symbol("test_a_hurried_person_without_usdc_learns_how_much_is_missing")
    ]
}

impl.Bind(ref.requirement("honest_story")) {
    verified_by = [
        impl.symbol("the_screen_says_the_other_people_are_simulated")
        impl.symbol("the_first_visit_ends_with_the_past_self_paying")
        impl.symbol("an_offer_shows_the_swap_before_asking")
    ]
}

impl.Bind(ref.requirement("change_of_mind")) {
    verified_by = [
        impl.symbol("waiting_after_all_returns_the_usdc")
        impl.symbol("test_changing_your_mind_returns_the_usdc")
    ]
}

impl.Bind(ref.requirement("two_languages")) {
    verified_by = [
        impl.symbol("the_front_page_follows_the_browser_language")
        impl.symbol("the_language_picked_last_wins")
        impl.symbol("the_whole_story_works_in_japanese")
        impl.symbol("the_market_fits_a_phone_in_both_languages")
    ]
}

impl.Bind(ref.requirement("installable")) {
    verified_by = [
        impl.symbol("reopening_an_installed_page_asks_for_it_as_a_page")
        impl.symbol("opening_a_page_again_asks_for_the_latest_version")
        impl.symbol("the_page_opens_offline_and_recovers")
        impl.symbol("opening_offline_keeps_the_chosen_language")
        impl.symbol("each_language_has_a_manifest_whose_icons_exist")
    ]
}

impl.Bind(ref.requirement("icon_and_covers")) {
    verified_by = [
        impl.symbol("each_language_has_a_manifest_whose_icons_exist")
        impl.symbol("each_language_has_a_16_by_9_cover")
    ]
}

impl.Bind(ref.requirement("phone_layout")) {
    verified_by = [
        impl.symbol("neither_language_scrolls_sideways_on_a_phone")
        impl.symbol("the_market_fits_a_phone_in_both_languages")
    ]
}

impl.Bind(ref.requirement("way_out")) {
    verified_by = [
        impl.symbol("a_request_that_ended_elsewhere_offers_only_a_fresh_start")
        impl.symbol("starting_over_after_a_lost_answer_hides_the_old_usdc")
        impl.symbol("the_page_opens_offline_and_recovers")
        impl.symbol("a_press_counts_while_the_screen_checks_for_news")
        impl.symbol("going_back_counts_while_the_screen_waits_for_an_answer")
        impl.symbol("going_back_does_not_hide_a_failed_cancellation")
        impl.symbol("leaving_with_the_phone_s_back_button_is_not_undone_by_a_late_answer")
        impl.symbol("a_long_wait_to_start_is_explained_at_once")
        impl.symbol("a_refused_form_brings_the_reason_into_view")
        impl.symbol("taking_an_offer_down_never_drops_an_unseen_match")
        impl.symbol("test_withdrawing_never_drops_a_match_you_have_not_seen")
    ]
}

impl.Bind(ref.requirement("post_waiting_offer")) {
    verified_by = [
        impl.symbol("a_person_who_can_wait_posts_an_offer")
        impl.symbol("test_a_waiting_offer_keeps_its_terms")
    ]
}

impl.Bind(ref.requirement("find_offers_by_place")) {
    verified_by = [
        impl.symbol("a_station_name_finds_open_offers_soonest_first")
        impl.symbol("a_quick_search_is_not_replaced_by_the_opening_list")
        impl.symbol("test_offers_are_found_by_place_soonest_first")
        impl.symbol("test_a_place_is_not_found_inside_another_name")
    ]
}

impl.Bind(ref.requirement("filter_offers_by_kind")) {
    verified_by = [
        impl.symbol("one_tap_narrows_the_offers_by_kind")
        impl.symbol("test_offers_are_narrowed_by_kind")
    ]
}

impl.Bind(ref.requirement("choose_on_a_map")) {
    verified_by = [
        impl.symbol("a_pin_narrows_the_cards_to_its_place")
        impl.symbol("pins_never_pass_simulated_people_off_as_real")
        impl.symbol("places_too_close_to_press_apart_share_one_pin")
        impl.symbol("the_map_opens_on_tokyo_and_can_show_every_place")
        impl.symbol("the_map_fits_a_phone_in_both_languages")
        impl.symbol("the_map_speaks_the_language_of_the_screen")
        impl.symbol("the_zoom_buttons_never_cover_a_pin")
    ]
}

impl.Bind(ref.requirement("location_stays_on_the_phone")) {
    verified_by = [
        impl.symbol("the_nearest_offers_come_first_and_the_location_stays_on_the_phone")
    ]
}

impl.Bind(ref.requirement("cards_without_the_map")) {
    verified_by = [
        impl.symbol("the_cards_still_work_when_the_map_does_not_load")
    ]
}

impl.Bind(ref.requirement("offer_shows_the_swap")) {
    verified_by = [
        impl.symbol("an_offer_shows_the_swap_before_asking")
        impl.symbol("test_an_offer_shows_who_pays_and_never_the_signs")
    ]
}

impl.Bind(ref.requirement("match_shows_where_to_meet")) {
    verified_by = [
        impl.symbol("the_payer_shows_a_number_and_the_thanks_move_when_it_is_entered")
        impl.symbol("test_only_the_match_sees_the_signs")
    ]
}

impl.Bind(ref.requirement("news_comes_by_itself")) {
    verified_by = [
        impl.symbol("a_match_shows_up_with_a_sound_and_no_press")
        impl.symbol("the_screen_checks_only_while_someone_is_looking_and_time_is_left")
        impl.symbol("a_match_keeps_checking_after_the_offer_runs_out")
        impl.symbol("a_new_person_in_the_same_match_is_announced")
        impl.symbol("a_reopened_waiting_screen_makes_a_sound_after_any_press")
        impl.symbol("a_person_who_waits_can_try_the_sound_first")
        impl.symbol("news_pops_up_on_top_of_the_screen_and_leaves_by_itself")
        impl.symbol("the_person_who_asks_sees_both_the_match_and_the_swap_pop_up")
        impl.symbol("the_person_who_posts_sees_both_the_match_and_the_swap_pop_up")
        impl.symbol("a_quick_search_still_shows_the_swap_in_progress")
        impl.symbol("a_wrong_number_moves_nothing_and_tells_how_many_tries_are_left")
        impl.symbol("the_payer_shows_a_number_and_the_thanks_move_when_it_is_entered")
    ]
}

impl.Bind(ref.requirement("thanks_move_after_meeting")) {
    verified_by = [
        impl.symbol("the_payer_shows_a_number_and_the_thanks_move_when_it_is_entered")
        impl.symbol("cancelling_a_match_returns_the_usdc")
        impl.symbol("test_thanks_move_when_the_yielder_enters_the_code")
        impl.symbol("test_cancelling_a_match_moves_nothing")
        impl.symbol("a_wrong_number_moves_nothing_and_tells_how_many_tries_are_left")
        impl.symbol("the_payer_makes_a_new_number_after_too_many_wrong_tries")
        impl.symbol("thanks_that_arrive_while_the_app_is_closed_are_still_shown")
        impl.symbol("test_wrong_codes_run_out_until_the_payer_makes_a_new_one")
        impl.symbol("test_codes_differ_between_matches")
    ]
}
