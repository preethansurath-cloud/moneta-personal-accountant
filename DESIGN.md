# Moneta — Design System and UX Guide

## Visual direction

Moneta should feel calm, trustworthy, legible, and practical. The interface favors clear financial hierarchy over decorative fintech imagery. The existing design uses warm off-white surfaces, deep green actions, restrained lime highlights, rounded cards, and Manrope/DM Sans typography.

## Core tokens

| Token | Use |
| --- | --- |
| `--paper` | App background |
| `--white` | Cards and form surfaces |
| `--ink` / `--muted` | Primary and secondary text |
| `--green` | Primary actions and active navigation |
| `--lime` | Positive goal emphasis |
| `--orange` / `--red` | Caution and high-spending treatment, always with text |
| `--radius` | Consistent card roundness |

Typography: Manrope is used for page and numeric emphasis; DM Sans is used for body and forms. Financial values use a strong, readable size and Indian rupee formatting.

## Layout and navigation

- Desktop: fixed left navigation and content canvas.
- Mobile: concise bottom navigation plus a More menu.
- Pages use a page title, a short explanation, then cards in a responsive grid.
- Finance calculators use a two-column form grid that collapses to one column on mobile.
- Never require hover to reveal a necessary action.

## Reusable components

- **Card:** white surface, border, rounded corners, light shadow.
- **Stat card:** label, clear financial value, icon, factual note.
- **Field:** visible label, input/select, helpful explanatory text when needed.
- **Primary button:** green; one primary action per local task.
- **Soft/outline button:** secondary and external-resource actions.
- **Status tag/alert:** text and icon communicate GOOD, WARNING, HIGH SPENDING, or REVIEW.
- **Result panel:** explains calculation inputs and outputs in compact language.

## Interaction rules

- Never auto-submit financial record changes from voice; request confirmation first.
- Financial calculations should state their assumptions and excluded factors.
- External official links open in a new tab and are labelled as such.
- Loading states use a clear message. Catalogue failure provides a retry action.
- Empty data states explain how to add the first income, expense, goal, or contribution.

## Accessibility

- Use headings, labels, logical focus order, `aria-live` for calculation/error updates, and descriptive buttons.
- Maintain visible focus outlines.
- Do not use colour alone for financial status.
- Support larger text, high contrast, larger targets, reduced motion, simple-language mode, and language preferences.
- Voice features must not auto-play speech and must preserve keyboard/touch alternatives.

## Page guidance

- **Authentication/onboarding:** one task per screen; income follows successful authentication and explains why it is needed.
- **Dashboard:** show cash flow and savings goal first; alerts only use entered data.
- **Ecosystem pages:** put a simple input form first and exact source/verification context alongside it.
- **Learn Finance:** lesson navigation stays visible while content has clear next/previous actions.
