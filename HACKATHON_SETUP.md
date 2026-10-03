# Moneta — Hackathon setup guide

This folder is the full Moneta prototype. It runs as one Node.js app: the Express server provides login/session APIs and serves the browser app.

## 1. Get the code

Download the repository ZIP from GitHub, or run:

```powershell
git clone https://github.com/preethansurath-cloud/moneta-personal-accountant.git
cd moneta-personal-accountant
```

Install Node.js 22.13 or newer, then install packages:

```powershell
npm install
```

## 2. Run it on your laptop

```powershell
npm start
```

Open `http://localhost:3000` in a browser. Keep that terminal window open while using the app.

Windows shortcut: double-click `start-moneta.cmd` in this folder.

For a local demo, no database account or `.env` file is required. The app creates `data/moneta.sqlite` automatically.

## 3. Where each feature is written

| File | What it contains |
| --- | --- |
| `index.html` | Moneta screens, navigation, dashboard, savings, tax, loans, Learn Finance, accessibility and browser-side interactions. |
| `ai-engine.js` | Deterministic Ask Moneta answers, budget/EMI/goal/interest calculations, Tamil-English voice commands and read-aloud controls. |
| `server.js` | Express server, account signup/login, password hashing, sessions, API endpoints and static-file routes. |
| `schema.sql` | PostgreSQL database tables used after deployment. |
| `schema.sqlite.sql` | Local SQLite database tables. |
| `render.yaml` | Render deployment configuration. |
| `.env.example` | Example environment variables. Never commit a real `.env` file. |

## 4. Add a feature safely

1. Put a new screen function in `index.html`.
2. Add the screen name to `ICONS`, the sidebar list, mobile navigation, and the `views` object inside `render()`.
3. Put finance calculations in `ai-engine.js` when they are used by Ask Moneta. Keep calculations deterministic; do not invent numbers.
4. Add an API route in `server.js` only when the feature needs server-side storage or security.
5. Run `node --check server.js` and `node --check ai-engine.js`, then open `http://localhost:3000` and test the flow.

## 5. Voice control

Open **Voice assistant** in the Moneta menu. It supports commands such as:

- English: “Open savings”, “Go to tax page”, “Open loan calculator”.
- Tanglish: “Savings page open pannu”, “Tax page kaatu”.
- Tamil: “சேமிப்பு பக்கத்தை காட்டு”, “வரி பக்கத்தை திற”.

The browser asks for microphone permission only when the user presses **Start listening**. Spoken record changes, such as adding a food expense, ask for confirmation before saving. Voice commands never make payments or bank transfers.

## 6. Deploy on Render

1. Create a GitHub repository and push this folder.
2. In Render, choose **New → Blueprint** and select the repository.
3. Enter a private PostgreSQL `DATABASE_URL` when Render asks for it. Keep `DATABASE_SSL=true` and the generated `AUTH_PEPPER` secret.
4. Deploy. Render uses `npm install`, then `npm start`, and checks `/api/health`.
5. Each later `git push origin main` starts a new Render deployment.

The deployed prototype is available at: https://moneta-personal-accountant.onrender.com/

## Hackathon demo route

1. Create an account and log in.
2. Change monthly income under **Income**.
3. Open **Savings** to show the live suggested target and spending alerts.
4. Use **Ask AI** for “₹5 lakh loan at 10% for 3 years EMI calculate”.
5. Open **Tax Intelligence** and **Loans & EMI**.
6. Open **Voice assistant** and show Tamil or English commands.

The app is a planning prototype. It does not link accounts, transfer money, process payments, or claim that tax rules, lender rates, product prices, or scam results are live-verified.
