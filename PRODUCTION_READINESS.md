# Moneta — Production Readiness Audit

## Verdict: READY WITH WARNINGS

The deployed project is suitable for a hackathon/demo because its sign-in, health check, protected catalogue, deterministic tools, and official-source pages work. It should not yet be presented as a regulated financial service or a secure cloud finance-record application.

## Verified in this repository

- Server starts with the local database and seeds the trusted catalogue without duplicates.
- Passwords are salted/scrypt hashed; sessions are random, hashed in storage, HttpOnly, and SameSite=Strict.
- Login attempts are rate-limited and account failures are temporarily locked.
- Catalogue endpoints require a session and recommendation records use the session user ID.
- Content Security Policy, JSON request-size limit, same-origin guard, and Helmet are enabled.
- Render health route is configured at `/api/health`.

## Launch warnings / required before handling real finance data

1. **High:** finance entries live in browser local storage. They are not encrypted at rest or recoverable across devices.
2. **High:** email ownership verification and password recovery are absent.
3. **Medium:** no independent uptime, error, or database-backup monitoring is configured in this repository.
4. **Medium:** catalogue entries require a documented human review process before each source's terms/rates change.
5. **Medium:** `DATABASE_SSL_MODE=require` disables certificate identity verification if explicitly set. Use the default `verify-full` when Render/database certificate configuration supports it.
6. **Low:** no automated browser E2E suite currently verifies visual/mobile/voice behavior across browsers.

## Manual release checks

- Confirm Render environment values: `DATABASE_URL`, `DATABASE_SSL=true`, generated `AUTH_PEPPER`, `TRUST_PROXY=1`, and public `APP_ORIGIN` where relevant.
- Verify sign up, sign in, income onboarding, logout, savings/EMI/tax calculations, ecosystem pages, and catalogue source links in the deployed browser.
- Confirm the live health endpoint and database backup plan.
