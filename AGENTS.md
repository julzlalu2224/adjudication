# AGENTS.md

See [CLAUDE.md](./CLAUDE.md) for full guidance — this file is the same content for
agent tooling that looks for `AGENTS.md`.

Key reminders:
- Authorization is enforced server-side via Laravel Policies. Never rely on the frontend.
- Business logic belongs in `backend/app/Services`, not controllers.
- The case model is `AdjudicationCase` (`Case` is a reserved PHP word); table is `cases`.
- Frontend uses Next.js 16 — see `frontend/AGENTS.md`; dynamic `params` are Promises.
- Run `cd frontend && npm run lint && npm run build` before considering frontend work done.
