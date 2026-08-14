# Database Schema & Data-Import Specification: Tricity Transit

This document defines the PostgreSQL/PostGIS database structure and GTFS ingestion constraints.

---

## 1. Relational Schema Diagram (Logical)

```mermaid
erDiagram
    agencies ||--o{ routes : operates
    routes ||--o{ trips : contains
    routes ||--o{ route_stops : defines
    stops ||--o{ route_stops : used_in
    trips ||--o{ stop_times : schedules
    stops ||--o{ stop_times : schedules
    vehicles ||--o{ vehicle_positions : tracks
    trips ||--o{ vehicle_positions : assigns
    passes ||--|| users : belongs_to
```

---

## 2. Table Specifications

### 2.1 `stops` (Bus Stop Locations)

```sql
CREATE TABLE stops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    stop_code VARCHAR(50) UNIQUE NOT NULL, -- Short code displayed to user (e.g. CTU-4301)
    name_en VARCHAR(255) NOT NULL,
    name_hi VARCHAR(255),
    name_pa VARCHAR(255),
    latitude DECIMAL(9,6) NOT NULL,
    longitude DECIMAL(9,6) NOT NULL,
    geom GEOMETRY(Point, 4326) NOT NULL, -- Index for PostGIS spatial queries
    direction VARCHAR(50),               -- Toward sector X / Return
    accessible BOOLEAN DEFAULT FALSE,
    shelter_available BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 2.2 `routes` (Bus Routes)

```sql
CREATE TABLE routes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    route_number VARCHAR(20) UNIQUE NOT NULL, -- e.g., 206, 213, 11
    name_en VARCHAR(255) NOT NULL,
    name_hi VARCHAR(255),
    name_pa VARCHAR(255),
    color VARCHAR(10) DEFAULT '#002F6C',    -- Primary theme hex color
    polyline GEOMETRY(LineString, 4326),     -- Route path geometry
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 2.3 `route_stops` (Sequence mapping table)

```sql
CREATE TABLE route_stops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    route_id UUID REFERENCES routes(id) ON DELETE CASCADE,
    stop_id UUID REFERENCES stops(id) ON DELETE CASCADE,
    sequence_number INT NOT NULL,
    distance_from_start DECIMAL(6,2), -- in Kilometers
    scheduled_offset_minutes INT,      -- typical travel time offset from start
    UNIQUE (route_id, sequence_number)
);
```

### 2.4 `vehicle_positions` (Live GPS telemetry)

*This is a highly-polled table. Stored in memory or optimized database partitions.*

```sql
CREATE TABLE vehicle_positions (
    vehicle_id VARCHAR(50) PRIMARY KEY, -- Unique ID from CTU OBD tracker
    route_id UUID REFERENCES routes(id),
    latitude DECIMAL(9,6) NOT NULL,
    longitude DECIMAL(9,6) NOT NULL,
    heading DECIMAL(5,2),
    speed DECIMAL(5,2),                  -- in km/h
    recorded_at TIMESTAMP NOT NULL,      -- Telemetry timestamp
    received_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    quality_score DECIMAL(3,2) DEFAULT 1.0
);
```

### 2.5 `digital_passes` (Passenger Passes)

```sql
CREATE TABLE digital_passes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    pass_type VARCHAR(50) NOT NULL, -- STUDENT_AC, GENERAL_NON_AC, etc.
    valid_from TIMESTAMP NOT NULL,
    valid_to TIMESTAMP NOT NULL,
    qr_signature TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'ACTIVE', -- ACTIVE, EXPIRED, REVOKED
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## 3. PostGIS Spatial Operations Reference

### 3.1 Nearby Stops Query

To find all stops within `radius_meters` of the user's coordinate (`lat`, `lng`):

```sql
SELECT id, stop_code, name_en, latitude, longitude,
       ST_Distance(geom, ST_SetSRID(ST_Point(:lng, :lat), 4326)::geography) AS distance_meters
FROM stops
WHERE ST_DWithin(geom, ST_SetSRID(ST_Point(:lng, :lat), 4326)::geography, :radius_meters)
ORDER BY distance_meters ASC;
```
