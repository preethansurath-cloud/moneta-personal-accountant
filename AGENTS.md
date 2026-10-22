# Moneta Coding Rules

1. Read `PRD.md`, `DESIGN.md`, `ARCHITECTURE.md`, `DATABASE.md`, and `API.md` before material changes.
2. Inspect existing files before editing. Keep the current no-build HTML/JavaScript architecture unless a change is approved and necessary.
3. Reuse the existing design tokens, cards, form fields, buttons, and status patterns. Do not redesign unrelated pages.
4. Use deterministic code for monetary calculations. Never invent current rates, eligibility, product benefits, or legal/tax facts.
5. Current rules and product facts must show their source URL, verification status, and review date.
6. Protect server data with server-side session checks; never rely on a client-provided user ID.
7. Never log or store raw passwords, session tokens, PINs, OTPs, CVVs, full card numbers, bank passwords, or UPI PINs.
8. Validate inputs, handle loading/empty/error states, and preserve keyboard and screen-reader access.
9. Do not add dependencies without a clear need. Use Node built-ins where they cover the requirement.
10. Keep local prototype finance data clearly labelled as browser-local; do not claim cloud sync or bank connection where none exists.
11. Keep schema changes compatible with both SQLite and PostgreSQL. Catalogue seeds must be idempotent.
12. Run relevant checks before committing. Do not add logs, local databases, ZIPs, build output, or secrets to git.
13. Keep commits focused and document externally visible or security-sensitive changes.
