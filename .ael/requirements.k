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

ael.Requirement("future_self_lends") {
    title = "Future self lends minutes"
    statement = "A visitor without saved minutes meets their future self in line, who lends the minutes needed to move up."
    description = "初めての人には未来の自分が現れ、足りない分を貸す"
    rationale = "設計09 足したもの2"
}

ael.Requirement("yield_pays_back") {
    title = "Giving up a place pays back"
    statement = "Giving up a place repays the loan first and saves the remaining minutes with one chosen message."
    description = "だれかにゆずると、まず未来の自分に返し、残りを一言と一緒に貯める"
    rationale = "設計09 足したもの1と2"
}

ael.Requirement("past_self_appears") {
    title = "Past self appears"
    statement = "On a later busy day the past self stands in line, repeats the message left behind and pays the minutes."
    description = "急ぐ日に過去の自分が列に現れ、残した一言を話して分を払う"
    rationale = "設計09 足したもの1"
}

ael.Requirement("money_is_refused") {
    title = "Money is refused"
    statement = "Pressing the pay button explains that time is not for sale and changes nothing in the line."
    description = "お金を払うボタンは必ず断る"
    rationale = "設計09 足したもの4"
}

ael.Requirement("honest_story") {
    title = "The story stays honest"
    statement = "The screen says which people are simulated and who really swapped places today."
    description = "模擬の客であることと、今日本当に動いた人を画面で説明する"
    rationale = "設計09 ここはうそにしない"
}

ael.Requirement("change_of_mind") {
    title = "Changing your mind is free"
    statement = "A visitor who decides to wait after all gets every collected minute back."
    description = "頼んだあとにやめると、集まった分が元に戻る"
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
    statement = "A phone can install the app, and the installed app opens without a connection and recovers when it returns."
    description = "ホーム画面に追加でき、電波がなくても開き、つながれば続けられる"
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

impl.Bind(ref.requirement("solo_visit")) {
    verified_by = [
        impl.symbol("future_self_lets_a_first_visitor_go_first")
        impl.symbol("test_first_solo_visit_borrows_from_the_future_self")
    ]
}

impl.Bind(ref.requirement("no_sign_up_form")) {
    verified_by = [impl.symbol("nothing_asks_for_a_name_or_an_email")]
}

impl.Bind(ref.requirement("future_self_lends")) {
    verified_by = [
        impl.symbol("future_self_lets_a_first_visitor_go_first")
        impl.symbol("test_first_solo_visit_borrows_from_the_future_self")
    ]
}

impl.Bind(ref.requirement("yield_pays_back")) {
    verified_by = [
        impl.symbol("giving_up_a_place_pays_the_loan_and_saves_the_rest")
        impl.symbol("test_giving_up_a_place_pays_the_loan_first")
    ]
}

impl.Bind(ref.requirement("past_self_appears")) {
    verified_by = [
        impl.symbol("past_self_returns_with_the_message_left_behind")
        impl.symbol("test_the_past_self_pays_with_the_message_left_behind")
    ]
}

impl.Bind(ref.requirement("money_is_refused")) {
    verified_by = [impl.symbol("money_never_buys_a_place")]
}

impl.Bind(ref.requirement("honest_story")) {
    verified_by = [
        impl.symbol("the_screen_says_the_other_people_are_simulated")
        impl.symbol("future_self_lets_a_first_visitor_go_first")
    ]
}

impl.Bind(ref.requirement("change_of_mind")) {
    verified_by = [
        impl.symbol("waiting_after_all_returns_the_borrowed_minutes")
        impl.symbol("test_changing_your_mind_returns_the_minutes")
    ]
}

impl.Bind(ref.requirement("two_languages")) {
    verified_by = [
        impl.symbol("the_front_page_follows_the_browser_language")
        impl.symbol("the_language_picked_last_wins")
        impl.symbol("the_whole_story_works_in_japanese")
    ]
}

impl.Bind(ref.requirement("installable")) {
    verified_by = [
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
    verified_by = [impl.symbol("neither_language_scrolls_sideways_on_a_phone")]
}

impl.Bind(ref.requirement("way_out")) {
    verified_by = [
        impl.symbol("a_request_that_ended_elsewhere_offers_only_a_fresh_start")
        impl.symbol("starting_over_after_a_lost_answer_hides_the_old_minutes")
        impl.symbol("the_page_opens_offline_and_recovers")
    ]
}
