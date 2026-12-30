# After You

Give up your place in line now, and your past self lets you go first later.

A hackathon entry for AWS Builder Center "Amplify Your Ideas". Work in progress.

## What works

Open the page alone and press 急いでいます. Your future self lends you 8 minutes and you swap places with someone who is not in a hurry. Give up your place on a calm day, leave a message, and the next time you hurry your past self is the one who steps aside.

The other people in this line are simulated. The order and the minutes are real rows in PostgreSQL. Lines shared by two people are not built yet.

## Layout

- `amplify.jsonc`, `migrations/`: Amplify Gen 3 backend and the database rules
- `apps/web`: Next.js screens and `/api/v1`
- `packages/contract`: zod schemas and the generated `openapi.json`
- `packages/api-client`: generated client, do not edit
- `tests/after_you_db.py`: checks swaps and minutes against a real PostgreSQL

## Commands

```sh
pnpm install
aws amplifygen3 local run   # backend, migrations and the web app (needs Docker)
pnpm check   # generated code is current, Biome, types, Knip, jscpd
python3 tests/after_you_db.py migrations/*.sql
```

TypeScript is pinned to 6.0.3: the API client generator did not start with 7.1.2 (2026-12-30).

## License

MIT
