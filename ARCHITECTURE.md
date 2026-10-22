# Moneta — Architecture

## Current stack

- **Frontend:** single responsive HTML document and vanilla JavaScript modules (`index.html`, `ai-engine.js`, `ecosystem.js`). This is deliberate for a hackathon-ready prototype with no build step.
- **Backend:** Node.js 22 and Express 5 (`server.js`).
- **Database:** SQLite for local development; PostgreSQL through `DATABASE_URL` in production.
- **Hosting:** Render web service using `render.yaml` and `/api/health` health check.

## Request and data flow

1. Browser loads `index.html`, `ai-engine.js`, and `ecosystem.js` from the same Express origin.
2. Authentication calls the backend over same-origin HTTPS and receives an HttpOnly, SameSite=Strict session cookie.
3. Private finance-planning values are held in user-keyed browser local storage for this prototype.
4. Authenticated catalogue requests use the session cookie. The server reads official-source catalogue tables and stores non-sensitive recommendation snapshots by user ID.
5. Calculators run deterministic browser arithmetic; public/current information is linked to official sources instead of generated.

## Backend boundaries

- Authentication and session lookup happen server-side.
- Protected APIs must call `requireAuth`.
- Stateful mutations require origin validation and JSON input-size limits.
- Passwords are scrypt-hashed with a per-user salt and production-only pepper.
- Catalogue source records are seeded idempotently from `trusted-finance-catalogue.json`.

## Folder map

| Path | Purpose |
| --- | --- |
| `index.html` | Main UI, client state, calculators, accessibility, onboarding |
| `ai-engine.js` | Deterministic local Ask Moneta and voice helpers |
| `ecosystem.js` | Official-source financial ecosystem pages |
| `server.js` | Express server, auth, sessions, catalogue API |
| `schema.sqlite.sql` / `schema.sql` | SQLite/PostgreSQL schema |
| `trusted-finance-catalogue.json` | Repeatable source catalogue seed |
| `test/` | Backend smoke/integration tests |
| `render.yaml` | Render deployment configuration |

## Environment variables

| Variable | Required | Meaning |
| --- | --- | --- |
| `PORT` | No | HTTP port; defaults to 3000 |
| `NODE_ENV` | Production | Enables production safeguards |
| `DATABASE_URL` | Production | PostgreSQL connection string |
| `DATABASE_SSL` | Production | Must be `true` in production |
| `DATABASE_SSL_MODE` | No | `verify-full` default or explicitly configured `require` |
| `AUTH_PEPPER` | Production | Private 32+ character password pepper |
| `APP_ORIGIN` | Custom domain | Exact public HTTPS origin |
| `TRUST_PROXY` | Render | `1` when one trusted proxy terminates TLS |
| `CATALOGUE_ADMIN_TOKEN` | Optional | Protects manual catalogue refresh endpoint |
| `MONETA_DATA_DIR` | Test/local | Overrides local SQLite directory for isolated tests |

## Scaling path

The next production step is to move finance records from local storage to owner-scoped server tables with encrypted storage and audit design. Add a small frontend build system only when component reuse or complexity makes the current no-build architecture a burden.
