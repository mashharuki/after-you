# After You

Give up your place in line now, and later your past self pays someone to let you go first.

**Try it: [after-you.amplify.app](https://after-you.amplify.app)** (no sign-up; [English](https://after-you.amplify.app/en), [日本語](https://after-you.amplify.app/ja))

A hackathon entry for AWS Builder Center "Amplify Your Ideas". Work in progress.

## What works

Open the page alone on a day without a hurry. Let the last person in line go first, leave a short message, and 0.50 USDC is saved for a later you. Then a busy day comes: press "I’m in a hurry" (急いでいます), and someone ahead lets you go first. Your past self appears below the line, repeats the message and pays that person the 0.50 USDC.

All USDC in the app is for trial. It is a number in the database, not a token on a blockchain, and it has no value. It cannot be bought: the "Top up USDC" button always refuses, because only people who let someone go first can save it.

The other people in this line are simulated. The order and the USDC amounts are real rows in PostgreSQL.

Two real people can swap from their own phones at [`/en/offers`](https://after-you.amplify.app/en/offers) and [`/ja/offers`](https://after-you.amplify.app/ja/offers). A person who can wait posts the place, the line, how far ahead they can swap, the thanks they want (0 to 5.00 USDC) and how long they stay. A person in a hurry searches by station or place, narrows by kind, and picks a card. The waiting screen changes by itself, with a sound and a pop-up message, when someone picks the offer. Both then see the meeting point and what the other said they wear. When they meet, the person in a hurry shows a 4-digit number, and the thanks move once the yielder enters it. After five wrong tries the number stops working until the payer makes a new one. Before asking, the person in a hurry sees which past day pays and the message left on that day. If the wallet is short, the screen shows the missing amount, the offers that ask for nothing and the way to earn. The app does not know who stands in the physical line, so it records the agreement and the thanks, not the positions.

Each wallet starts with 1.00 trial USDC, given once and spent last.

Opened alone, the search also shows six offers marked "Simulated" that only that visitor sees and that use a separate wallet. The places are a fixed list of 24 stations and venues in `migrations/20261231000001_offers.sql`. After a search, a map shows a pin for each place with open offers and how much sooner it gets you in. Pressing a pin narrows the cards to that place. The map uses [MapLibre GL JS](https://maplibre.org/) with Amazon Location Service, and the cards alone are enough when it does not load. The distance to a place and the dot on the map are worked out on the phone, and the coordinates are never sent. The map never moves to the visitor's location by itself, but moving it does tell the map provider which area is on screen.

The screens are in Japanese (`/ja`) and English (`/en`). `/` follows the language the visitor picked last, then the browser's, then English.

The app can be installed on a phone. Without a connection it still opens, but the line itself needs the server.

## Layout

- `amplify.jsonc`, `migrations/`: Amplify Gen 3 backend and the database rules
- `apps/web`: Next.js screens and `/api/v1`
- `apps/web/lib/copy`: every sentence on the screens, one file per language
- `apps/web/public/sw.js`: what stays readable offline; it never stores `/api`
- `art`: the drawing behind the icons and the 16:9 covers
- `packages/contract`: zod schemas and the generated `openapi.json`
- `packages/api-client`: generated client, do not edit
- `tests/after_you_db.py`: checks swaps and USDC against a real PostgreSQL
- `tests/screen`: plays the whole story on a phone-sized browser with [e2e](https://e2e.com/)
- `tests/stand-in`: the backend those screen tests talk to. PostgreSQL and PostgREST are real; only the sign-in is faked
- `.ael`: requirements and rules, bound to code and tests with [AEL](https://ael.sh/)
- `.claude`: rules, hooks, plugins and skills for working on this repository with Claude Code
- `docs/build-notes.md`: what surprised us, what it costs and what visitors said, written down as it happens (in Japanese)
- `docs/traceability.md`: the table of requirements, code and tests (in Japanese), generated from `.ael`

## Commands

```sh
brew install 0xff-ai/tap/ael   # AEL 0.3.0, used by `pnpm check` and `pnpm trace`
pnpm install
aws amplifygen3 local run   # backend, migrations and the web app (needs Docker)
pnpm check   # generated files are current, AEL, Biome, types, Knip, jscpd
pnpm test:db       # needs psycopg and TEST_PG, the connection string of an empty PostgreSQL
pnpm test:screen   # needs psql, Docker, TEST_PG and `pnpm exec e2e-web install chromium`
node art/render.cjs   # redraw icons and covers (needs Playwright)
```

After changing `.ael` or a test bound to it, run `ael pin` and `pnpm trace`, and commit both results. `ael check` fails on uncommitted changes to `.ael` on purpose. AEL checks that the bound code and tests exist and have not changed since the lock; it does not run them. The seven warnings it prints are the requirements that are not built yet.

Develop on Node.js 26 or later. Amplify builds and runs the app on Node.js 24, so the types in `apps/web` stay on 24 and CI runs the screen tests on both.

`.github/workflows/actions.lock` pins the commit of every GitHub Action. After changing a `uses:` line, run `gh actions-lock` (`gh extension install github/gh-actions-lock`) and commit the lockfile.

`pnpm install` sets up the git hooks in `lefthook.yml`: a commit formats and lints the staged files, and a push runs `pnpm check`. Skip them once with `LEFTHOOK=0 git push`; CI still runs the same checks.

TypeScript is pinned to 6.0.3: the API client generator did not start with 7.1.2 (2026-12-30).

The map appears only when `MAP_STYLE_URL` is set at build time: the style descriptor URL of Amazon Location Service with its API key (`https://maps.geo.<region>.amazonaws.com/v2/styles/Standard/descriptor?key=<key>`). The browser can read this key, so limit it to `geo-maps:GetTile` and to the app's own addresses. Without the variable the search shows the cards only. The screen tests use a map from `tests/stand-in`.

Shared links find the cover image through `AMPLIFY_APP_URL`. Amplify sets it by itself in production, so never add it with `aws amplifygen3 var set`: the names would conflict and every deployment there would fail. Previews do not get it, so the cover may be missing from links to them.

## Languages

This README is in English for the competition judges. Code comments, commit messages and pull requests are in Japanese. The first commits, made before this rule, are in English.

## License

MIT
