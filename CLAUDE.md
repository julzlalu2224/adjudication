# CLAUDE.md

Guidance for AI coding agents working in this repository.

## What this is
**Adjudication Services** — a UK construction adjudication case-management platform.
Standalone codebase (not SureSign). Laravel 12 API + Next.js 16 frontend, run via Docker.

The primary domain entity is the **case** (`AdjudicationCase`, table `cases`). Everything
hangs off a case: parties, workflow items, documents, activity.

## Layout
- `backend/` — Laravel 12 API. Business logic lives in `app/Services`, not controllers.
- `frontend/` — Next.js 16 App Router (TypeScript, Tailwind v4). See `frontend/AGENTS.md`.
- `docker/`, `docker-compose.yml` — local infra.

## Conventions
### Backend
- Authorization is **always** via Policies (`app/Policies`). Never trust the client.
  Clients may only touch their own company's cases and `client_visible`/`shared` docs.
- Validate with Form Requests (`app/Http/Requests`).
- Shape responses with API Resources (`app/Http/Resources`).
- `Case` is a reserved word → the model is `AdjudicationCase` with `$table = 'cases'`.
  Route params are still `{case}` and resolve by implicit binding to `AdjudicationCase`.
- Record meaningful actions through `ActivityLogService`.
- Auth is Sanctum **bearer tokens** (not cookies/CSRF). Frontend stores the token in
  localStorage and sends `Authorization: Bearer …`.

### Frontend
- Data fetching: TanStack Query hooks in `src/lib/hooks.ts` over the Axios client in
  `src/lib/api.ts`. Auth state: Zustand in `src/store/authStore.ts`.
- Theming: class-based dark mode (`.dark` on `<html>`), semantic Tailwind tokens
  (`bg-surface`, `text-muted`, `border-border`, `text-fg`, `bg-accent`) defined in
  `src/app/globals.css`. Use these, not raw hex.
- Dynamic route `params` are Promises — unwrap with React's `use(params)`.

## Common commands
```bash
docker compose up --build           # run everything
docker compose exec backend php artisan migrate:fresh --seed
cd frontend && npm run lint && npm run build
cd backend && php artisan test
```

## Demo logins
superadmin@adjudication.local / Admin@2026! · admin@… same · client@adjudication.local / Client@2026!
