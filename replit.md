# Habits Tracker

A personal habits tracker for daily check-ins, streaks, calendar history, and progress analytics.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server
- `pnpm --filter @workspace/habits-tracker run dev` — run the frontend
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — PostgreSQL connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite with generated API hooks
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod and generated OpenAPI schemas
- API codegen: Orval

## Where things live

- `artifacts/habits-tracker/` — responsive frontend for the dashboard, habits CRUD, calendar, and auth screens.
- `artifacts/api-server/src/routes/` — auth, habits, logs, and dashboard API routes.
- `lib/db/src/schema/` — PostgreSQL source of truth for users, habits, and habit logs.
- `lib/api-spec/openapi.yaml` — source of truth for generated API hooks and validation schemas.
- `database/schema.sql` — MySQL 8+ import script for XAMPP/WAMP setups.

## Architecture decisions

- The frontend consumes generated OpenAPI hooks so mutations and cache invalidation stay aligned with the server contract.
- Calendar-only values are stored as PostgreSQL `date` strings and converted to API dates at the boundary to avoid timezone shifts.
- The Replit runtime uses its managed PostgreSQL database; the MySQL schema is included as a portable import for local XAMPP/WAMP setup.
- Sessions are httpOnly cookie sessions for the local auth flow; password material is stored as a salted scrypt hash.

## Product

Steady is a dark, analytics-led personal habit space. Users can register, sign in, create and manage daily or weekly habits, check them off, review streaks, and inspect completion history by date.

## User preferences

- Keep the interface focused, personal, and free of emoji UI.

## Gotchas

- Run OpenAPI codegen after changing `lib/api-spec/openapi.yaml`.
- The Vite build expects `PORT` and `BASE_PATH` from the managed workflow; typecheck is the lightweight local check.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.