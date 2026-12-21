# Architecture

## High level

```
   ┌──────────────┐           HTTPS / WSS           ┌───────────────────┐
   │  Next.js web │ ─────────────────────────────►  │  Express API      │
   │  (mobile UI) │ ◄───── WebSocket /ws ──────────│  + ws hub          │
   └──────────────┘                                 │  + ball simulator │
                                                    └─────────┬─────────┘
                                                              │
                                                       MongoDB (Mongoose)
                                                              │
                                                       (Redis pub/sub — G1)
                                                              │
                                                       LLM API (Gemini/Groq)
```

## Data model (Mongoose)

- **User** `{ email, passwordHash, name, role: 'fan'|'admin' }`
- **Match** `{ _id: 'demo', teams: [a,b], status, startedAt, currentInnings, currentOver }`
- **Ball** `{ matchId, seq, innings, over, ballInOver, runs, extras, wicket, batter, bowler, commentary, createdAt }` — unique on `(matchId, seq)`
- **Prediction** `{ matchId, userId, innings, over, bucket, points, lockedAt }` — unique on `(matchId, userId, innings, over)`
- **ChatMessage** `{ matchId, userId, text, createdAt, blocked }`

## API contract

Kept verbatim per problem statement:

- `GET /api/health`
- `POST /api/auth/signup`, `POST /api/auth/login`
- `GET /api/matches`, `GET /api/matches/:id/balls?since=<seq>`
- `WS /ws?matchId=<id>&since=<seq>` — JSON messages with `type:"ball"` and increasing `seq`
- `POST /api/matches/:id/predictions`
- `GET /api/matches/:id/leaderboard`
- `POST /api/matches/:id/chat`
- `POST /api/matches/:id/ask`
- `POST /api/matches/:id/simulate` (admin)

## Trade-offs (will expand through days)

- **Single-instance hub for Day 2–4**; Redis pub/sub added as G1 on Day 5 if time permits.
- **Mongo over Postgres** — faster to iterate on heterogeneous ball/chat payloads; sequence integers enforced via a per-match counter rather than SQL `SERIAL`.
- **Commentary is async** — written back to the ball doc after the LLM returns; feed never blocks.
- **Ask-the-match** answers only from aggregates we compute in-process; LLM reformats, never invents.
