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
