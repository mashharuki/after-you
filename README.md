# After You

Give up your place in line now, and your past self lets you go first later.

A hackathon entry for AWS Builder Center "Amplify Your Ideas". Work in progress.

## Layout

- `amplify.jsonc`, `migrations/`: Amplify Gen 3 backend and the database rules
- `apps/web`: Next.js screens and `/api/v1`
- `packages/contract`: zod schemas and the generated `openapi.json`
- `packages/api-client`: generated client, do not edit
- `tests/after_you_db.py`: checks swaps and minutes against a real PostgreSQL

## Commands

```sh
pnpm install
pnpm dev
pnpm check   # generated code is current, Biome, types, Knip, jscpd
python3 tests/after_you_db.py migrations/20261230000001_after_you.sql
```

TypeScript is pinned to 6.0.3: the API client generator did not start with 7.1.2 (2026-12-30).

## License

MIT
