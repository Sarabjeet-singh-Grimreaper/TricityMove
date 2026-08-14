# Backend API Contract: Tricity Transit

This document defines the REST endpoints and WebSocket protocols for the Tricity Transit server. All paths are relative to `/api/v1`.

---

## 1. REST Endpoints

### 1.1 Stops

#### `GET /stops/nearby`
Finds nearby stops based on latitude, longitude, and optional radius.

*   **Query Parameters:**
    *   `lat` (decimal, Required): User latitude (e.g. `30.7333`)
    *   `lng` (decimal, Required): User longitude (e.g. `76.7794`)
    *   `radius` (integer, Optional): Radius in meters (default: `1000`)
*   **Response (200 OK):**
    ```json
    {
      "success": true,
      "data": [
        {
          "id": "3b2e597c-9b16-419a-9be2-446779bb08bb",
          "stop_code": "CTU-4301",
          "name_en": "ISBT Sector 43",
          "name_hi": "आईएसबीटी सेक्टर 43",
          "name_pa": "ਆਈ.ਐਸ.ਬੀ.ਟੀ ਸੈਕਟਰ 43",
          "latitude": 30.733300,
          "longitude": 76.779400,
          "distance_meters": 120.5,
          "routes": ["206", "213"]
        }
      ]
    }
    ```

#### `GET /stops/:id/arrivals`
Fetches upcoming arrivals for a specific stop, checking both active GPS positions and timetable fallbacks.

*   **Response (200 OK):**
    ```json
    {
      "success": true,
      "data": {
        "stop_id": "3b2e597c-9b16-419a-9be2-446779bb08bb",
        "name_en": "ISBT Sector 43",
        "arrivals": [
          {
            "route_number": "206",
            "destination": "Landran",
            "vehicle_id": "CH-01-TB-2384",
            "eta_minutes": 6,
            "confidence": "LIVE",
            "delay_seconds": -90
          },
          {
            "route_number": "213",
            "destination": "Panchkula Sector 5",
            "vehicle_id": null,
            "eta_minutes": 14,
            "confidence": "SCHEDULED",
            "delay_seconds": 0
          }
        ]
      }
    }
    ```

---

### 1.2 Routes

#### `GET /routes/:id`
Fetches a single route's metadata, stop sequence, and active GPS bus details.

*   **Response (200 OK):**
    ```json
    {
      "success": true,
      "data": {
        "id": "e2a9b2c3-4d5e-6f7g-8h9i-0j1k2l3m4n5o",
        "route_number": "206",
        "name_en": "ISBT 17 to Landran",
        "polyline": "s{~xH`m_vO{@cA{c@...",
        "stops": [
          {
            "sequence_number": 1,
            "name_en": "ISBT Sector 17",
            "latitude": 30.7412,
            "longitude": 76.7821
          },
          {
            "sequence_number": 2,
            "name_en": "Sector 35 Market",
            "latitude": 30.7245,
            "longitude": 76.7612
          }
        ],
        "active_vehicles": [
          {
            "vehicle_id": "CH-01-TB-2384",
            "latitude": 30.7290,
            "longitude": 76.7710,
            "heading": 185.0,
            "speed": 42.5,
            "confidence": "LIVE"
          }
        ]
      }
    }
    ```

---

## 2. WebSocket Protocol for Real-time Updates

To save battery and bandwidth, clients connect to WebSockets when viewing the Live Route Map or specific Stop page.

### 2.1 Connection URL
`WS /ws/live-buses?route_id={route_id}`

### 2.2 Server-to-Client Broadcast
Emitted every 3 seconds for active buses.

*   **Message Format:**
    ```json
    {
      "event": "bus_update",
      "route_id": "e2a9b2c3-4d5e-6f7g-8h9i-0j1k2l3m4n5o",
      "vehicles": [
        {
          "vehicle_id": "CH-01-TB-2384",
          "latitude": 30.7295,
          "longitude": 76.7708,
          "heading": 187.5,
          "speed": 40.0,
          "timestamp": "2026-08-14T13:20:00.000Z",
          "confidence": "LIVE"
        }
      ]
    }
    ```
