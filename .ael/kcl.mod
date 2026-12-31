[package]
name = "after_you"
edition = "v0.13.3"
version = "0.1.0"

[dependencies]
ael = { path = ".gen/ael" }
packs = { path = ".gen/packs" }

[ael]
# 生成物、絵の描き直し、試験の代役と設定は、画面の構造の対象にしない
ignore = ["packages/api-client/**", "art/**", "tests/**", "scripts/**", ".claude/**", "e2e.config.ts", "**/*.d.ts"]
