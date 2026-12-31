import ael
import ael.impl
import ael.ref

# 必ず守る規則。どの部品が守るかは system.k の preserves に書く

ael.Invariant("bystanders_stay") {
    category = "safety"
    title = "Bystanders keep their place"
    statement = "A swap exchanges exactly two people, so everyone between them waits no longer than before."
    description = "入れ替わるのは2人だけで、間の人の順番は変わらない"
    rationale = "設計11 データ"
    scope = [ref.component("ledger")]
}

ael.Invariant("minutes_are_conserved") {
    category = "safety"
    title = "Minutes are conserved"
    statement = "Swaps, gifts, loans and cancellations move minutes between owners without creating or losing any."
    description = "どんな操作を続けても、分の合計は変わらない"
    rationale = "設計11 設計で見つけて塞いだ穴"
    scope = [ref.component("ledger")]
}

ael.Invariant("one_accept_wins") {
    category = "consistency"
    title = "Only one accept wins"
    statement = "PostgreSQL locks the line for each swap, and the offer for each match, so simultaneous presses move people once."
    description = "同時に「いいよ」や「お願いする」を押しても、成り立つのは1回だけ"
    rationale = "設計11 設計で見つけて塞いだ穴"
    scope = [ref.component("ledger")]
}

ael.Invariant("enough_minutes") {
    category = "safety"
    title = "A swap costs enough minutes"
    statement = "A swap happens only when the collected minutes cover the distance, or the thanks the yielder set in an offer, and the yielder accepts for their own place."
    description = "分（条件を選んだときは、出した人が決めたお礼）が足りないときや、他人の場所では入れ替われない。余った分は戻る"
    rationale = "設計11 設計で見つけて塞いだ穴"
    scope = [ref.component("ledger")]
}

ael.Invariant("loan_limit") {
    category = "budget"
    title = "Loans stop at 20 minutes"
    statement = "One person owes their future self at most 20 minutes, which bounds the loss when they never return."
    description = "未来の自分から借りられるのは1人20分まで"
    rationale = "設計09 足したもの2"
    scope = [ref.component("ledger")]
}

ael.Invariant("oldest_first") {
    category = "consistency"
    title = "Oldest minutes go first"
    statement = "The ledger spends the oldest saved minutes first, so the day shown on screen matches the record."
    description = "貯めた分は古い順に使い、「いつの自分が払ったか」が記録どおりになる"
    rationale = "設計11 データ minute_lots"
    scope = [ref.component("ledger")]
}

ael.Invariant("simulated_minutes_apart") {
    category = "safety"
    title = "Simulated minutes stay apart"
    statement = "Minutes earned from simulated customers live in a separate wallet that real lines never accept."
    description = "模擬の列で貯めた分は、本物の列で使えない"
    rationale = "設計11 設計で見つけて塞いだ穴"
    scope = [ref.component("ledger")]
}

ael.Invariant("only_waited_minutes_travel") {
    category = "safety"
    title = "Only waited minutes travel"
    statement = "A gift takes only minutes the giver earned by waiting, so borrowed minutes never reach another person."
    description = "友だちに送れるのは、自分が待って貯めた分だけ（DBの規則のみ。画面はまだ無い）"
    rationale = "設計11 設計で見つけて塞いだ穴"
    scope = [ref.component("ledger")]
}

ael.Invariant("callers_act_as_themselves") {
    category = "security"
    title = "Callers act as themselves"
    statement = "Every request runs with the caller's own token, and the database refuses other people's lines and wallets."
    description = "本人の権限だけで動き、他人の列や財布は触れない"
    rationale = "設計11 全体の形"
    scope = [ref.component("api"), ref.component("ledger")]
}

ael.Invariant("others_stay_anonymous") {
    category = "security"
    title = "Others stay anonymous"
    statement = "A line returned to a caller marks only the caller's own place and carries no names or user IDs."
    description = "列を見ても、他の人の名前やIDは返さない"
    rationale = "設計11 API GET /queues/{id}"
    scope = [ref.component("ledger")]
}

ael.Invariant("input_is_checked") {
    category = "security"
    title = "Input is checked"
    statement = "The API validates each request against the zod contract before it calls the database."
    description = "決めた形に合わない入力は、DBを呼ぶ前に断る"
    rationale = "設計11 結論 zod"
    scope = [ref.component("api")]
}

ael.Invariant("answers_are_not_stored") {
    category = "consistency"
    title = "Answers are never stored"
    statement = "The service worker stores pages and files only, so the line and the minutes always come from the server."
    description = "順番と分は端末に保存せず、必ずサーバーに聞く"
    rationale = "依頼 2026-12-30（PWA）"
    scope = [ref.component("offline")]
}

impl.Bind(ref.invariant("bystanders_stay")) {
    verified_by = [
        impl.symbol("test_two_people_swap_and_nobody_else_moves")
        impl.symbol("test_random_moves_never_create_minutes")
    ]
}
impl.Bind(ref.invariant("minutes_are_conserved")) {
    verified_by = [
        impl.symbol("test_giving_up_a_place_cancels_your_own_request")
        impl.symbol("test_random_moves_never_create_minutes")
        impl.symbol("test_two_people_swap_and_nobody_else_moves")
        impl.symbol("test_thanks_move_after_both_confirm_they_met")
        impl.symbol("test_cancelling_a_match_moves_nothing")
    ]
}
impl.Bind(ref.invariant("one_accept_wins")) {
    verified_by = [
        impl.symbol("test_only_one_of_four_simultaneous_accepts_wins")
        impl.symbol("test_only_one_of_four_simultaneous_requests_matches")
    ]
}
impl.Bind(ref.invariant("enough_minutes")) {
    verified_by = [
        impl.symbol("test_accepting_needs_enough_minutes_and_your_own_place")
        impl.symbol("test_changing_your_mind_returns_the_minutes")
        impl.symbol("test_an_offer_shows_its_price_and_never_the_signs")
    ]
}
impl.Bind(ref.invariant("loan_limit")) {
    verified_by = [impl.symbol("test_borrowing_stops_at_20_minutes")]
}
impl.Bind(ref.invariant("oldest_first")) {
    verified_by = [impl.symbol("test_oldest_minutes_are_spent_first")]
}
impl.Bind(ref.invariant("simulated_minutes_apart")) {
    verified_by = [
        impl.symbol("test_simulated_minutes_stay_in_simulated_lines")
        impl.symbol("test_simulated_offers_use_only_simulated_minutes")
    ]
}
impl.Bind(ref.invariant("only_waited_minutes_travel")) {
    verified_by = [impl.symbol("test_friends_send_only_minutes_they_waited_for")]
}
impl.Bind(ref.invariant("callers_act_as_themselves")) {
    verified_by = [
        impl.symbol("the_api_refuses_callers_who_are_not_signed_in")
        impl.symbol("test_solo_lines_belong_to_one_signed_in_person")
        impl.symbol("test_wallets_and_inner_functions_are_private")
        impl.symbol("test_only_the_match_sees_the_signs")
    ]
}
impl.Bind(ref.invariant("others_stay_anonymous")) {
    verified_by = [
        impl.symbol("test_first_solo_visit_borrows_from_the_future_self")
        impl.symbol("test_an_offer_shows_its_price_and_never_the_signs")
        impl.symbol("test_only_the_match_sees_the_signs")
    ]
}
impl.Bind(ref.invariant("input_is_checked")) {
    verified_by = [impl.symbol("the_api_refuses_input_outside_the_contract")]
}
impl.Bind(ref.invariant("answers_are_not_stored")) {
    verified_by = [impl.symbol("answers_from_the_server_are_never_stored")]
}
