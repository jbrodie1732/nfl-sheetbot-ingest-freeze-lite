
# nfl-sheetbot-ingest-freeze-lite

Node tasks to manage weekly data:
- `ingest_week.js` – fetch ESPN v2 schedule/odds, upsert teams/games
- `freeze_week.js` – compute favorite/dog and freeze spread/total
- `verify_week.js` – sanity checks for the week
- `open_now.js` – force open submissions for testing
- `ingest_results.js` – optional: final scores to grade picks

## Setup
```bash
pnpm i
cp .env.local.example .env.local
```

`.env.local`:
```
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
TARGET_WEEK_NUMBER=1
```

## Run
```bash
pnpm ingest
pnpm freeze
pnpm verify
pnpm open-now
pnpm results
```
