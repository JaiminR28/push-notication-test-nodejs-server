# LEV8 Notification Simulator Backend

A production-style Node.js / Express backend that simulates the LEV8 push
notification system. It builds and sends **Firebase Cloud Messaging (FCM)**
notifications and uses JSON files as a stand-in database, so the business logic
can later be ported to a .NET backend (and SQL Server) with minimal changes.

> **Build status:** Phases 1–3 complete (project setup, repository layer,
> Firebase service). Phases 4–10 (device, entry, and notification APIs) are
> implemented in later batches.

## Architecture

A strictly layered design. The dependency direction only ever points downward:

```
Routes → Controllers → Services → Repositories → JSON files
                          │
                          └→ Firebase service (FCM only)
```

- **Routes** map HTTP paths to controllers and hold the Swagger docs.
- **Controllers** parse the request and shape the response — no business logic.
- **Services** hold business logic and orchestration.
- **Repositories** are the only modules that read/write the JSON "database".
- **`src/database/json-store.js`** is the single seam to replace with SQL later.

```
firebase/service-account.json   # your Firebase Admin key (gitignored)
database/                       # JSON "database"
  devices.json
  entries.json                  # your ~200 LEV8 entries (3 samples seeded)
  notifications.json            # notification history
src/
  config/        env, constants, swagger
  database/      json-store (atomic read/write)
  repositories/  base + device / entry / notification
  services/      firebase (FCM)  [more added in later phases]
  controllers/   [added in later phases]
  routes/        [added in later phases]
  middleware/    async-handler, request-logger, not-found, error-handler
  utils/         api-response, app-error, html, id
  app.js         # Express wiring (no listen)
  server.js      # config + Firebase init + listen
```

## Prerequisites

- Node.js (latest LTS)
- A Firebase project with a service account key

## Setup

```bash
npm install
cp .env.example .env          # adjust PORT if needed
# place your key at firebase/service-account.json  (see firebase/README.md)
```

## Run

```bash
npm run dev     # nodemon (development)
npm start       # production
```

The server uses a **real-credentials-only** policy: it will not start without a
valid `firebase/service-account.json`.

- Health check: `GET http://localhost:4000/`
- API docs (Swagger UI): `http://localhost:4000/docs`
- OpenAPI JSON: `http://localhost:4000/docs.json`

## Environment variables

| Variable                        | Default                         | Description                              |
| ------------------------------- | ------------------------------- | ---------------------------------------- |
| `PORT`                          | `4000`                          | HTTP port                                |
| `NODE_ENV`                      | `development`                   | `development` or `production`            |
| `FIREBASE_SERVICE_ACCOUNT_PATH` | `firebase/service-account.json` | Path to the Firebase Admin key (relative to project root) |

## API responses

Every response uses a consistent envelope:

```jsonc
// success
{ "success": true, "message": "OK", "data": { } }

// error
{ "success": false, "message": "…", "error": "…" }
```
