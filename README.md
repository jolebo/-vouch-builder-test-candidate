# Vouch Night Handover Service

Generates the morning handover for a hotel night shift from structured event logs
and free-text relief-staff prose. Returns a single HTML page intended to be read
at 7 a.m. by the incoming manager.

## Quick start (Docker)

```bash
cp .env.example .env       # put your GLM_API_KEY in
docker compose up -d
curl http://localhost:3000/handover/lumen-sg/2026-05-30 -o handover.html
open handover.html
```

## Endpoints

- `GET /handover/:hotelId/:date` — HTML handover for the morning of `:date`.
- `GET /source/:id` — raw source for any cited event id (linked from the handover).
- `GET /healthz` — `ok`.

## Local dev

```bash
npm install
cp .env.example .env
npm run dev
npm test
```

## Configuration

See `.env.example`. The LLM provider is GLM via the z.ai OpenAI-compatible endpoint;
swap `GLM_BASE_URL` and `GLM_MODEL` to use any OpenAI-shaped provider.

## Sample data

`data/events.json` and `data/night-logs.md` contain the take-home week's events
for hotel `lumen-sg`. The service reads from `DATA_DIR` (mounted as a volume in
the compose file) — you can replace these files without rebuilding.

## Original take-home brief

See [`BRIEF.md`](BRIEF.md) for the full task description that this service implements.
