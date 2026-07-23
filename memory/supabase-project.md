---
name: supabase-project
description: Supabase Postgres project for smart-parking - IDs, region, connection method
metadata:
  type: project
---

DB target migrated from SQLite (`parking.db`) to **Supabase Postgres** on 2026-06-17.

- Org: `mohwisam` (id `dokirmomnebpvwzjdelo`)
- Project: `smart-parking`, ref/id `rpbwkztraztctklmixsk`, region `ap-southeast-1` (Singapore)
- API URL: https://rpbwkztraztctklmixsk.supabase.co
- Access: existing **SQLAlchemy + psycopg2-binary** (no rework) - only `DATABASE_URL` changes. `database.py` already branches sqlite vs postgres.
- Connection (session pooler, VERIFIED Postgres 17.6): `postgresql://postgres.rpbwkztraztctklmixsk:[DB-PASSWORD]@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres` (note: host prefix is `aws-1`, not `aws-0`), stored in `backend/.env` (gitignored).
- DB password NOT retrievable via MCP - user resets it from dashboard Settings → Database.
- Old `parking.db` abandoned, not migrated; tables re-seeded fresh.

Part of [[phase2-data-contract]].
