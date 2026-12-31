import ael

# まだ動いていない要件。満たす部品が無いので、ael check は lint/orphan-requirement の警告を出す。
# 作ったら requirements.k に移し、system.k の satisfies と verified_by を足す

ael.Requirement("two_phones_swap") {
    title = "Two phones swap places"
    statement = "Two people in one real line swap places from their own phones."
    description = "本物の列で、2台のスマホどうしが入れ替わる（DBの規則とテストだけある）"
    rationale = "設計11 作る順番 1/1〜2"
}

ael.Requirement("ask_on_x") {
    title = "Ask for minutes on X"
    statement = "A visitor posts a request with a link on X, and the past self answers it first."
    description = "「譲ってくれ」とリンクを X に投稿し、過去の自分が最初に返事をする"
    rationale = "設計10 流れ"
}

ael.Requirement("friends_send_minutes") {
    title = "Friends send minutes"
    statement = "A friend opens the shared link and sends minutes they saved by waiting."
    description = "友だちがリンクを開き、貯めた分を送る（DBの規則とテストだけある）"
    rationale = "設計10 流れ"
}

ael.Requirement("offer_on_x") {
    title = "Offer minutes on X"
    statement = "A visitor offers spare minutes on X and decides who receives them."
    description = "「譲ってあげてもいいよ」と投稿し、渡す相手を自分で決める"
    rationale = "設計10 流れ"
}

ael.Requirement("flexmatch_finds_yielder") {
    title = "FlexMatch finds the yielder"
    statement = "Amazon GameLift FlexMatch picks the person who gives up a place, and the database search stays as the fallback."
    description = "ゆずる相手を FlexMatch で探す（いまはDBの検索で選んでいる）"
    rationale = "設計09 足したもの3"
}

ael.Requirement("hurry_in_words") {
    title = "Hurry in your own words"
    statement = "Amazon Bedrock turns a sentence such as a train time into minutes, and the sentence is discarded."
    description = "「電車があと8分」を分数に直し、文は保存しない"
    rationale = "設計11 データ"
}

ael.Requirement("public_deployment") {
    title = "Public deployment"
    statement = "Anyone can open the app at a public Amplify address on the free tier during judging."
    description = "Amplify の無料枠で公開され、審査中に誰でも開ける"
    rationale = "大会要件01 提出物"
}

# マケプレ型（画面ラフ 2026-12-31）。待てる人が条件を出し、急ぐ人が場所で探して選ぶ。
# お礼は分だけ。お金のお礼は money_is_refused と「お金で順番を買えるようにしない」に反するので、決めるまで足さない

ael.Requirement("post_waiting_offer") {
    title = "Post a waiting offer"
    statement = "A person who can wait posts the place, the line, how far ahead they can swap, the minutes they want as thanks and how long they stay in line."
    description = "待てる人が、場所、どの列か、何分前と入れ替われるか、欲しいお礼の分、いつまで並ぶかを出す"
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

ael.Requirement("offer_shows_the_swap") {
    title = "An offer shows the swap"
    statement = "Before asking, the person in a hurry sees that only the two of them change places, how much sooner they get in, the thanks and the deadline, while the reason for hurrying stays hidden."
    description = "頼む前に、入れ替わるのは2人だけであること、早くなる分、お礼、期限が見える。急ぐ理由は相手に見せない"
    rationale = "画面ラフ 2026-12-31 2. 条件の詳細"
}

ael.Requirement("match_shows_where_to_meet") {
    title = "A match shows where to meet"
    statement = "After a match both people see the meeting point and the signs the other chose to share, such as clothing and a passphrase, and never a name or user ID."
    description = "マッチすると、会う場所と、相手が自分で選んだ目印（服装や合言葉）が見える。名前やIDは出さない"
    rationale = "画面ラフ 2026-12-31 3. マッチ成立"
}

ael.Requirement("thanks_move_after_meeting") {
    title = "Thanks move after meeting"
    statement = "The thanks in minutes move only after both people confirm they met and swapped, and cancelling before that moves nothing."
    description = "お礼の分は、2人が会えて入れ替わったと押してから動く。その前に取り消すと何も動かない"
    rationale = "画面ラフ 2026-12-31 3. マッチ成立"
}
