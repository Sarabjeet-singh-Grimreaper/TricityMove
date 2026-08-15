# Tricity Bus — Chandigarh Transit Tracking App

A production-grade MVP for real-time public transit tracking in the Chandigarh Tricity area (Chandigarh, Panchkula, Mohali), modeled after trycityBUS.

## Architecture

```
tricity-bus-app/
├── backend/          # Fastify API + WebSocket + PostGIS + Redis
├── frontend/         # Expo React Native app (Expo Router v3)
└── docker-compose.yml
```

### Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React Native, Expo 52, Expo Router, NativeWind, TanStack Query, Zustand |
| Maps | react-native-maps (Google Maps) |
| Backend | Node.js, Fastify, TypeScript, WebSocket |
| Database | PostgreSQL + PostGIS (Knex migrations) |
| Cache | Redis (ioredis) for live bus telemetry |

## Quick Start

You can run this application in two modes:
1. **Zero-Config Mock Mode (Recommended for quick testing)**: Runs instantly without PostgreSQL/PostGIS or Redis database installations.
2. **Full Production Stack**: Runs with local Docker-based PostgreSQL/PostGIS and Redis services.

---

### Method A: Zero-Config Mock Mode (No Database/Redis required!)

This mode uses a built-in mock database (`mockDb.ts`) and writes real-time simulated bus locations to a local file-based store (`.mock_redis.json`).

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure backend**:
   Create `backend/.env` and make sure it has:
   ```env
   ALLOW_MOCK_DATA=true
   ```

3. **Start backend API**:
   ```bash
   npm run backend:dev
   ```
   *The server will fall back to mock databases automatically upon detecting connection failures.*

4. **Start the bus simulator** (in a separate terminal):
   ```bash
   npm run backend:simulate
   ```
   *This starts generating real-time bus positions and ETAs for all 6 active buses every 3 seconds, writing them to `.mock_redis.json`.*

5. **Start frontend**:
   ```bash
   cp frontend/.env.example frontend/.env
   npm run frontend:dev
   ```

---

### Method B: Full Production Stack

#### Prerequisites
- Node.js 18+
- Docker Desktop
- Expo Go app or emulator

1. **Start infrastructure**:
   ```bash
   docker compose up -d
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure backend**:
   ```bash
   cp backend/.env.example backend/.env
   ```

4. **Run migrations & seed database**:
   ```bash
   npm run backend:migrate
   ```
   ```bash
   npm run backend:seed
   ```

5. **Start backend API**:
   ```bash
   npm run backend:dev
   ```

6. **Start bus simulator** (or GTFS-Realtime Ingester):
   ```bash
   npm run backend:simulate
   ```

7. **Start frontend**:
   ```bash
   cp frontend/.env.example frontend/.env
   npm run frontend:dev
   ```

> **Note:** For physical devices, set `EXPO_PUBLIC_API_URL` in `frontend/.env` to your machine's LAN IP (e.g. `http://192.168.1.5:3001`).

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Service health check |
| GET | `/api/stops/nearby?lat=&lng=&radius=` | PostGIS nearby stops (ST_DWithin) |
| GET | `/api/stops?q=` | Search stops by name/sector |
| GET | `/api/stops/:id/arrivals` | Stop arrivals list (live GPS or scheduled) |
| GET | `/api/routes` | List all routes |
| GET | `/api/routes/:id` | Route detail with polyline + live buses |
| POST | `/api/trips/plan` | Trip planner (direct + transfer) |
| GET | `/api/passes/types` | Available pass types |
| POST | `/api/passes/purchase` | Purchase digital pass |
| WS | `/ws/live-buses?route_id=X` | Real-time bus location stream |

## Seed Data — Tricity Routes

| Route | Path |
|-------|------|
| **206** | ISBT 17 → Sector 35 → Sector 43 → Mohali Phase 7 → Landran |
| **213** | ISBT 43 → Sector 22 → Sector 17 → Housing Board → Panchkula Sec 5 |
| **11** | PGI → Panjab University → Sector 17 → Tribune Chowk → Zirakpur |

6 active buses are seeded across these routes for live simulation.

## Frontend Screens

1. **Home / Map** — Fullscreen map, nearby stops, route search, live bus markers
2. **Route Details** — Route polyline overlay, live buses with Kalman-smoothed movement, stop ETAs
3. **Trip Planner** — Origin/destination search, direct and transfer route options with fare
4. **Digital Pass** — Purchase CTU passes, dynamic QR with live clock overlay

## Development Scripts

```bash
npm run backend:dev        # Start API server (watch mode)
npm run backend:simulate   # Bus location simulator
npm run backend:migrate    # Run DB migrations
npm run backend:seed       # Seed GTFS data
npm run frontend:dev       # Start Expo dev server
```

## Google Maps Setup

Add your API key in `frontend/app.json`:

```json
"ios": { "config": { "googleMapsApiKey": "YOUR_KEY" } },
"android": { "config": { "googleMaps": { "apiKey": "YOUR_KEY" } } }
```

## License

MIT
