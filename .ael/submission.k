import ael
import ael.impl
import ael.ref

# 大会の提出物。コードで示せるものだけ verified_by を持つ

ael.Constraint("open_source") {
    category = "policy"
    title = "Open source repository"
    statement = "The public repository carries a README and the MIT license, which the competition rules require."
    description = "README と OSI 承認ライセンスのある公開リポジトリ"
    rationale = "大会要件01 提出物"
    scope = [ref.component("screen"), ref.component("api"), ref.component("ledger")]
}

ael.Constraint("agent_toolkit_evidence") {
    category = "policy"
    title = "Agent Toolkit evidence"
    statement = "The submission proves with screenshots or logs that the AWS Amplify skill helped build the app."
    description = "Agent Toolkit の Amplify スキルで作った証拠（導入ログは保存済み。このリポジトリには入れていない）"
    rationale = "大会要件01 提出物"
    scope = [ref.component("screen")]
}

ael.Constraint("demo_video") {
    category = "policy"
    title = "Demo video"
    statement = "A public video shorter than three minutes shows the app and mentions the competition aloud."
    description = "3分未満の公開デモ動画。音声で大会に触れる"
    rationale = "大会要件01 提出物"
    scope = [ref.component("screen")]
}

ael.Constraint("article") {
    category = "policy"
    title = "Builder Center article"
    statement = "An article of at least 500 words covers the seven required topics and carries one category tag."
    description = "必須7項目を書いた500語以上の記事と、カテゴリのタグ1つ"
    rationale = "記事の必須項目04"
    scope = [ref.component("screen")]
}

impl.Bind(ref.constraint("open_source")) {
    verified_by = [
        impl.file("LICENSE")
    ]
}
