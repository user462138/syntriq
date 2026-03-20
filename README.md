# Syntriq - Contact Sync Dashboard

A contact sync dashboard built with TypeScript, Express, PostgreSQL, and React.

## Setup

### 1. Start PostgreSQL

```bash
docker run --name syntriq-pg \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=syntriq \
  -p 5432:5432 -d postgres:15
```

### 2. Run the database schema

```bash
docker exec -i syntriq-pg psql -U postgres -d syntriq < database/schema.sql
```

### 3. Start the backend

```bash
cd backend
npm install
npm run dev
```

### 4. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and click **Sync Now** to load contacts.

---

## How it works

- The backend runs on port 3000
- A mock CRM server runs on port 3001 (starts automatically with the backend)
- The mock CRM serves the seed-data.json file as if it were a real API
- Clicking Sync Now fetches all contacts and activities and saves them to PostgreSQL

---

## Project structure

```
backend/
  src/
    index.ts      - Express server, all routes
    sync.ts       - Sync logic, fetches from CRM and saves to DB
    db.ts         - PostgreSQL connection
    mockCrm.ts    - Mock CRM API server

frontend/
  src/
    App.tsx                      - Main dashboard
    components/FunnelChart.tsx   - Funnel bar chart
    components/ContactDrawer.tsx - Contact detail sidebar
    api/index.ts                 - API calls

database/
  schema.sql  - Tables for contacts, activities, sync_runs
```

---

## Design Questions

### a) Sync reliability

The main things I'd add for production are retry logic and better handling of rate limits. Right now if a page fails the whole sync fails, so I'd wrap each page fetch in a retry with a short delay between attempts (something like 3 retries with exponential backoff). For rate limits I'd read the Retry-After header if the API returns a 429 and wait that long before retrying.

For partial failures I'd save progress after each page so if the sync crashes on page 3 of 5 we can pick up from there instead of starting over. The sync_runs table already tracks pages_fetched so it wouldn't take much to add a resume feature.

For stale data — since we're doing upserts on every sync, stale data gets overwritten automatically which is good enough for now.

### b) Multi-integration architecture

If we added Google Ads and LinkedIn I'd probably create a simple interface that each integration has to implement — basically just a fetchContacts() and fetchActivities() method. The sync logic that handles pagination, saving to the DB, and error handling would stay the same, only the data fetching part would change per integration.

Each integration would also need a transform function to map their data format into our contacts schema since Google Ads and LinkedIn use completely different field names. I'd keep those transform functions separate so they're easy to test and update when the vendor changes their API.

### c) Real-time updates

For a small team I'd just use polling — have the frontend check /sync/status every couple seconds while a sync is running. That's basically what the current code does and it works fine. It's simple, easy to debug, and doesn't need any extra infrastructure.

If we needed true real-time (like live updates as each contact syncs) I'd look at Server-Sent Events (SSE) next. It's simpler than WebSockets since it's one-way (server to client) and works over regular HTTP. WebSockets would be overkill here since we don't need two-way communication.

### d) Observability

The most important thing to add first would be better logging in the sync service — right now errors just go to console.error. I'd want structured logs with the sync run ID, which contact failed, and what the error was so it's easy to trace issues.

I'd also want to track how long each sync takes and alert if it goes over a threshold. The sync_runs table already captures timing so that's mostly there.

For a PoC I'd defer things like distributed tracing or external monitoring tools — those make more sense once you have multiple services and real production traffic. For now console logs + the sync_runs table gives you enough to debug most issues.

---

## What I'd improve with more time

- Add retry logic to the sync service
- Better error messages in the UI
- Add a few tests for the sync logic and the API routes
- The funnel chart could show deal value not just count
- Add sorting to the contacts table
