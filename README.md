# After You

Give up your place in line now, and your past self lets you go first later.

A hackathon entry for AWS Builder Center "Amplify Your Ideas". Work in progress.

## What works

Open the page alone and press "I’m in a hurry" (急いでいます). Your future self lends you 8 minutes and you swap places with someone who is not in a hurry. Give up your place on a calm day, leave a message, and the next time you hurry your past self is the one who steps aside.

The other people in this line are simulated. The order and the minutes are real rows in PostgreSQL. Lines shared by two people are not built yet.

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
- `tests/after_you_db.py`: checks swaps and minutes against a real PostgreSQL

## Commands

```sh
pnpm install
aws amplifygen3 local run   # backend, migrations and the web app (needs Docker)
pnpm check   # generated code is current, Biome, types, Knip, jscpd
python3 tests/after_you_db.py migrations/*.sql
node art/render.cjs   # redraw icons and covers (needs Playwright)
```

TypeScript is pinned to 6.0.3: the API client generator did not start with 7.1.2 (2026-12-30).

Set `AMPLIFY_APP_URL` to the public address when building, so that shared links find the cover image.

## License

MIT
