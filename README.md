# Krikbuzz Live

A real-time cricket match centre with AI commentary, predictions, chat, and "Ask the match". Submission for the Accio Full Stack · Build round.

## Repo layout

```
server/   Node + Express + ws + MongoDB (API + WebSocket hub + ball simulator)
web/      Next.js (React + Tailwind) mobile-first client
```

## Quick start

### 1. Backend

```bash
cd server
cp .env.example .env         # fill in MONGODB_URI and JWT_SECRET
npm install
npm run dev                  # http://localhost:4000
```

### 2. Frontend

```bash
cd web
cp .env.local.example .env.local
npm install
npm run dev                  # http://localhost:3000
```

### Test logins

Created automatically on first boot (see `server/src/seed.js`):

| Role  | Email                | Password     |
|-------|----------------------|--------------|
| admin | admin@krikbuzz.live  | admin1234    |
| fan   | fan@krikbuzz.live    | fan12345     |

## Feature status

| Day | Area | Status |
|-----|------|--------|
| 1   | Auth (signup/login, JWT, roles) | done |
| 1   | Health endpoint                 | done |
| 1   | Matches list + demo match seed  | done |
| 2   | Ball simulator + WS hub         | pending |
| 3   | Predictions + chat              | pending |
| 4   | AI commentary + Ask + mod       | pending |
| 5   | Tests, deploy, polish           | pending |

## AI usage log

Tracked in `AI_USAGE.md` as features land.

## API contract (target)

See [ARCHITECTURE.md](./ARCHITECTURE.md).
