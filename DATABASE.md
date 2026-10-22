# Moneta — Database Model

## Technology

SQLite provides zero-configuration local development. PostgreSQL is used on Render. Schemas are kept equivalent in `schema.sqlite.sql` and `schema.sql`.

## Core tables

| Table | Purpose | Ownership |
| --- | --- | --- |
| `moneta_users` | Account identity, display name, password salt/hash, PIN migration fields, sign-in lock metadata | Server only |
| `moneta_sessions` | Hashed session token, account link, expiry | Server only |
| `source_registry` | Authority, official URL, verification status, date, and notes | Admin seed |
| `government_schemes` | Scheme discovery records and official application link | Admin seed |
| `insurance_products` | Guidance categories and source links | Admin seed |
| `savings_products` | Savings-product facts, rates, dates and risk text | Admin seed |
| `credit_cards` | Public, verified card terms | Admin seed |
| `user_recommendations` | User-owned, non-sensitive ecosystem input/result snapshot | Authenticated user |

## Relationships

```mermaid
erDiagram
  moneta_users ||--o{ moneta_sessions : has
  moneta_users ||--o{ user_recommendations : owns
  source_registry ||--o{ government_schemes : verifies
  source_registry ||--o{ insurance_products : verifies
  source_registry ||--o{ savings_products : verifies
  source_registry ||--o{ credit_cards : verifies
```

## Constraints and indexes

- User email and phone placeholder are unique.
- Session token hashes are primary keys; sessions reference a user and have an expiry index.
- Catalogue records use stable text IDs to make seed upserts idempotent.
- Source URLs are unique.
- Recommendations index `user_id, created_at` for owner-scoped history.

## Sensitive-data policy

- Passwords are salted and hashed; plaintext passwords are never stored.
- Sessions store SHA-256 token hashes, never raw session tokens.
- Never persist bank credentials, PINs, OTPs, CVV, full card numbers, UPI PINs, or tax documents.
- Finance dashboard entries remain browser-local in the current MVP and are not database records.

## Migration, seed, recovery

The server executes the target schema at startup. Catalogue JSON is upserted after schema setup, preventing duplicate seed rows. Production databases need managed backups and point-in-time recovery configured at the hosting provider; local SQLite files must be backed up manually if they contain important development accounts.
