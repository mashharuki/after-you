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

ael.Invariant("usdc_is_conserved") {
    category = "safety"
    title = "USDC is conserved"
    statement = "Swaps, gifts and cancellations only move USDC between owners, and the total grows only when the app hands out trial USDC."
    description = "どんな操作を続けても、USDC の合計は変わらない。増えるのは、アプリがお試しを渡したときだけ"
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

ael.Invariant("enough_thanks") {
    category = "safety"
    title = "A swap costs the thanks"
    statement = "A swap happens only when the collected USDC covers the thanks the yielder set, and the yielder accepts for their own place."
    description = "ゆずる人が決めたお礼に足りないときや、他人の場所では入れ替われない。余った USDC は戻る"
    rationale = "設計11 設計で見つけて塞いだ穴"
    scope = [ref.component("ledger")]
}


ael.Invariant("oldest_first") {
    category = "consistency"
    title = "Oldest USDC goes first"
    statement = "The ledger spends the oldest saved USDC first and trial USDC last, so the day shown on screen matches the record."
    description = "ゆずって貯めた USDC は古い順に、お試しは最後に使い、「いつの自分が払ったか」が記録どおりになる"
    rationale = "設計11 データ、依頼 2026-12-31 USDC に統一"
    scope = [ref.component("ledger")]
}

ael.Invariant("simulated_usdc_apart") {
    category = "safety"
    title = "Simulated USDC stays apart"
    statement = "USDC earned from simulated customers lives in a separate wallet that real lines never accept."
    description = "模擬の列で貯めた USDC は、本物の列で使えない"
    rationale = "設計11 設計で見つけて塞いだ穴"
    scope = [ref.component("ledger")]
}

ael.Invariant("only_earned_usdc_travels") {
    category = "safety"
    title = "Only earned USDC travels"
    statement = "A gift takes only USDC the giver earned by yielding, so trial USDC never reaches a friend."
    description = "友だちに送れるのは、自分がゆずって貯めた USDC だけ。お試しは送れない（DBの規則のみ。画面はまだ無い）"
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
    statement = "The service worker stores pages and files only, so the line and the USDC always come from the server."
    description = "順番と USDC は端末に保存せず、必ずサーバーに聞く"
    rationale = "依頼 2026-12-30（PWA）"
    scope = [ref.component("offline")]
}

impl.Bind(ref.invariant("bystanders_stay")) {
    verified_by = [
        impl.symbol("test_two_people_swap_and_nobody_else_moves")
        impl.symbol("test_random_moves_never_create_usdc")
    ]
}
impl.Bind(ref.invariant("usdc_is_conserved")) {
    verified_by = [
        impl.symbol("test_giving_up_a_place_cancels_your_own_request")
        impl.symbol("test_random_moves_never_create_usdc")
        impl.symbol("test_two_people_swap_and_nobody_else_moves")
        impl.symbol("test_thanks_move_when_the_yielder_enters_the_code")
        impl.symbol("test_cancelling_a_match_moves_nothing")
    ]
}
impl.Bind(ref.invariant("one_accept_wins")) {
    verified_by = [
        impl.symbol("test_only_one_of_four_simultaneous_accepts_wins")
        impl.symbol("test_only_one_of_four_simultaneous_requests_matches")
    ]
}
impl.Bind(ref.invariant("enough_thanks")) {
    verified_by = [
        impl.symbol("test_accepting_needs_enough_usdc_and_your_own_place")
        impl.symbol("test_changing_your_mind_returns_the_usdc")
        impl.symbol("test_the_yielder_sets_the_price")
        impl.symbol("test_a_short_wallet_cannot_ask")
    ]
}
impl.Bind(ref.invariant("oldest_first")) {
    verified_by = [
        impl.symbol("test_oldest_usdc_is_spent_first")
        impl.symbol("test_trial_usdc_arrives_once_and_is_spent_last")
    ]
}
impl.Bind(ref.invariant("simulated_usdc_apart")) {
    verified_by = [
        impl.symbol("test_simulated_usdc_stays_in_simulated_lines")
        impl.symbol("test_simulated_offers_use_only_simulated_usdc")
    ]
}
impl.Bind(ref.invariant("only_earned_usdc_travels")) {
    verified_by = [impl.symbol("test_friends_send_only_usdc_they_earned")]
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
        impl.symbol("test_the_first_visit_meets_the_past_self")
        impl.symbol("test_an_offer_shows_who_pays_and_never_the_signs")
        impl.symbol("test_only_the_match_sees_the_signs")
    ]
}
impl.Bind(ref.invariant("input_is_checked")) {
    verified_by = [impl.symbol("the_api_refuses_input_outside_the_contract")]
}
impl.Bind(ref.invariant("answers_are_not_stored")) {
    verified_by = [impl.symbol("answers_from_the_server_are_never_stored")]
}
