# Moneta — API Contract

All API responses are JSON. Browser calls are same-origin. Mutating operations require an `Origin` matching the configured public origin.

## Authentication

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/signup` | None | Creates an email/password account and session. |
| `POST` | `/api/auth/login` | None | Verifies credentials and starts a session. |
| `GET` | `/api/auth/me` | Session | Returns the signed-in user identity. |
| `POST` | `/api/auth/logout` | Session optional | Revokes the current session. |

Signup/login accepts `{ email, password, name? }`. Passwords must be 10–128 characters. Login and signup are rate-limited. Successful responses return safe user fields only and set an HttpOnly cookie.

## Catalogue

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/catalogue/all` | Required | Returns sources, schemes, insurance, savings, and card public catalogue data. |
| `POST` | `/api/catalogue/recommendations` | Required | Saves a user-scoped non-sensitive recommendation snapshot. |
| `POST` | `/api/catalogue/admin/refresh` | Admin token | Re-seeds the catalogue after official-source review. |

Recommendation request body:

```json
{"module":"schemes","input":{"state":"Tamil Nadu"},"result":{"matches":["tn-welfare-discovery"]}}
```

Valid module values are `schemes`, `insurance`, `savings`, and `credit`. The server enforces data-size limits and derives user ownership from the server session.

## Operational endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Returns `{"status":"ok"}` if the database can be queried. |

## Error convention

Errors use `{ "message": "human-readable explanation" }`. Expected statuses include 400 validation error, 401 no/expired session, 403 origin/admin denial, 409 duplicate account, 413 oversize request, 429 throttling/temporary account lock, 500 unexpected failure, and 503 temporary service/database failure.

## External services

Official websites are linked in the UI. They are not scraped, called with a hidden API key, or treated as a transactional integration. This protects users from stale or fabricated values while keeping provider ownership of the current public information.
