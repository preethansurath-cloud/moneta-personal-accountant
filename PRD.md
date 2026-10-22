# Moneta — Product Requirements Document

## Product summary

Moneta is a beginner-friendly personal-finance learning and planning prototype for India. Its purpose is to help a person understand money, record private planning figures, learn essential terms, calculate scenarios, find trusted official resources, and take a safer next step.

**Tagline:** Your Money. Your Knowledge. Your Future. One AI.

## Problem and value

Many people need to budget, save, understand tax and loans, and judge suspicious messages without knowing financial terminology. Moneta puts simple explanations, deterministic calculators, official-source links, accessibility controls, and personal planning tools in one web experience.

Moneta does not hold money, execute payments, grant credit, offer insurance, file tax, guarantee results, or make eligibility decisions.

## Target users

- Students and first-time earners learning finance.
- Salaried, freelance, and self-employed people planning their monthly cash flow.
- Users who prefer English, Tamil, or Tanglish prompts.
- Users who need larger text, high contrast, reduced motion, simpler language, or larger controls.

## MVP user journeys

1. **Start securely:** choose optional accessibility preferences, create or sign in to an email/password account, enter monthly income, then open the dashboard.
2. **Understand finances:** use Ask Moneta, Learn Finance, tax explanations, and official-source links.
3. **Plan cash flow:** enter income, expenses, savings targets, goals, and budget limits; receive factual alerts based only on entered values.
4. **Compare safely:** calculate EMI, compare user-entered loan offers, compare a trusted catalogue credit card, and plan a savings goal.
5. **Protect:** inspect warning patterns in pasted suspicious text/URLs and follow official RBI/NPCI guidance.
6. **Discover support:** use government-scheme, insurance, and savings planners with clear official links and verification labels.

## Functional requirements

| Area | Requirement |
| --- | --- |
| Authentication | Email/password signup, login, logout, server-backed session, password hashing, rate limits, and protected catalogue APIs. |
| Onboarding | Optional gender/accessibility choices before sign in; first sign-in asks for monthly take-home income before the dashboard. |
| Dashboard | Income, expenses, available balance, savings progress, goals, alerts, transactions, and insights from recorded values. |
| Finance tools | Deterministic loan EMI, budget, savings, goal, tax, affordability, what-if, and simple learning calculators. |
| Learning | Structured beginner-to-advanced lessons, quizzes, dictionary, progress, and calculators. |
| Ecosystem | Official-source scheme discovery, insurance guidance, savings comparison, and credit-card planning. |
| Safety | Scam warning-signal meter; no claim that a message/site is certainly genuine or fraudulent. |
| Voice/accessibility | Speech recognition and read-aloud where browser supported; keyboard navigation and accessibility preferences. |
| Payments | UPI handoff only. No bank credential collection, no money transfer, no payment-status claim. |

## Non-functional requirements

- Responsive desktop and mobile layout.
- Semantic labels, visible focus, text alongside colour status, and keyboard usable controls.
- Deterministic calculations for financial numbers; source links for current/public rules.
- No password, PIN, OTP, CVV, full card number, bank password, or UPI PIN in browser storage or logs.
- Authentication/session decisions must be server-side.
- Clear loading, empty, validation, and service-error states.

## Scope boundary

**In scope:** planning and education with manually entered values, trustworthy links, and persisted account sessions.

**Out of scope for this prototype:** real bank aggregation, payment processing, tax filing/payment, insurer quotes, credit-card application, investment execution, document OCR/upload, live prices, financial advice, and cloud syncing of browser-local finance records.

## Success criteria

- A new user can sign in, enter income, and see a personalized dashboard.
- A user can complete a savings/EMI/tax scenario without an LLM inventing a number.
- Every ecosystem recommendation provides a source, verification state, and official link.
- A user can use core tasks with keyboard navigation and accessibility preferences enabled.
- Health check and authenticated catalogue endpoints are deployable on Render.

## Assumptions and decisions

- India-focused public finance sources are used.
- Catalogue terms can change, so they are clearly dated and require source verification.
- Browser-local finance data is intentionally a prototype constraint; sensitive records are not yet cloud-synced.
