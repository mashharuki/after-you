---

paths:

- ".claude/skills/**"

---

# スキルを書くとき

- `description` には「いつ使うか」を書く。手順の要約は書かない。
- `model` を必ず書く。判断や文章が要るものは `opus`、決まった作業だけなら `sonnet`。
- 100行以内に収める。機械で確かめられることは `scripts/` に置き、`node` で呼ぶ。
- AGENTS.md や `.claude/rules/` に書いたことは繰り返さず、リンクする。
- `.claude/skills/e2e` は、入れてある e2e の版に付いてくるスキルへのリンク。直接直さない。
