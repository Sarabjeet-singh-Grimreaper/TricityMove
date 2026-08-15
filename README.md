# Tricity SmartBus — Chandigarh Transit Tracking App

A modern, useful, trustworthy, and commercial-quality public transport application for Chandigarh, Mohali, Panchkula, Zirakpur, and the wider Tricity region.

## Architecture

```
tricity-bus-app/
├── backend/          # Fastify API + WebSockets + PostGIS + Redis + Live Ingest Validation
├── frontend/         # Expo React Native app (Expo Router, Zustand, React Query)
└── docker-compose.yml
```

### Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React Native, Expo 54, Expo Router, NativeWind (Tailwind), TanStack Query, Zustand |
| **Maps** | react-native-maps (Google Maps) |
| **Backend** | Fastify, TypeScript, WebSockets |
| **Database** | PostgreSQL + PostGIS (Knex migrations) |
| **Cache** | Redis (live bus telemetry and subscription routing) |

---

## Key Features

1. **Passenger-First Home:** Simple layout centering on destination search, saved places, nearby stops, and service diagnostics instead of a heavy full-screen map.
2. **Unified Search & Debounced Explore:** Debounced searching (250–400ms) with sector, landmark, route, and stop filtering.
3. **Resilient WebSockets & REST Fallbacks:** Dual-channel telemetry tracking with exponential reconnect backoffs, AppState monitoring, and automatic REST polling fallback if WebSockets are unreachable.
4. **Data Trust Boundaries:** Enforced `DATA_MODE=demo | schedule_only | official_live` boundaries where production rejects mock datasets. Telemetry checks snap coordinates and reject stale/impossible GPS jumps.
5. **Localization:** Ready with English, Hindi (हिन्दी), and Punjabi (ਪੰਜਾਬੀ) toggle foundations.
6. **Pass Safeguards:** Clear warnings marking passes as prototype tickets to prevent travel misuse.
7. **Developer Diagnostics:** Built-in network check to prevent localhost connection errors on physical Android devices.

---

## Quick Start

### Method A: Zero-Config Mock Mode (No Local Databases Required)
Runs instantly by writing simulated live coordinates to a local file store.

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure backend**:
   Create `backend/.env` containing:
   ```env
   ALLOW_MOCK_DATA=true
   DATA_MODE=demo
   ```

3. **Start backend API**:
   ```bash
   npm run backend:dev
   ```

4. **Start the bus simulator** (in a separate terminal):
   ```bash
   npm run backend:simulate
   ```

5. **Start frontend Metro bundler**:
   ```bash
   cd frontend
   npx expo start --clear --lan
   ```
   *Scan the metro QR code using the **Expo Go** app on your phone.*

---

### Method B: Full Production Stack

#### Prerequisites
* Node.js 18+
* Docker Desktop
* Expo Go app installed on your physical device

1. **Start Docker infrastructure**:
   ```bash
   docker compose up -d
   ```

2. **Install dependencies**:
   ```bash
   npm run install:all
   ```

3. **Configure environment files**:
   *   Copy `backend/.env.example` to `backend/.env`
   *   Copy `frontend/.env.example` to `frontend/.env` and update the host addresses:
       ```env
       EXPO_PUBLIC_API_URL=http://YOUR_COMPUTER_LAN_IP:3001
       EXPO_PUBLIC_WS_URL=ws://YOUR_COMPUTER_LAN_IP:3001
       ```

4. **Run migrations & seed GTFS data**:
   ```bash
   npm run backend:migrate
   npm run backend:seed
   ```

5. **Start backend API**:
   ```bash
   npm run backend:dev
   ```

6. **Start frontend Metro bundler**:
   ```bash
   cd frontend
   npx expo start --clear --lan
   ```

---

## Development Scripts

```bash
npm run backend:dev        # Start API server in watch mode
npm run backend:simulate   # Run simulated telemetry loop (demo mode)
npm run backend:ingest-rt  # Start the GTFS-RT real-time ingestion worker
npm run backend:migrate    # Run PostgreSQL migrations
npm run backend:seed       # Seed GTFS routes and stops
npm run frontend:dev       # Start Expo dev server
```

## Diagnostics Screen
Access the **Profile** tab and click on **Diagnostics & Network** to view:
* Active LAN API and WebSocket host addresses.
* Localhost detection warning (active if Native device tries to access standard `127.0.0.1`).
* Server database and cache connectivity states.
* Telemetry subscription log and websocket health.

## License
MIT
