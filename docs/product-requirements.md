# Product Requirements Document (PRD): Tricity Transit

**Project Name:** Tricity Transit (formerly TricityMove / BusSaathi Tricity)  
**Target Region:** Chandigarh, Mohali, and Panchkula (Tricity)  
**Primary Agency:** Chandigarh Transport Undertaking (CTU) City Bus Service  
**Date:** August 14, 2026

---

## 1. Executive Summary & Objective

The existing **trycityBUS** app suffers from low user trust due to unreliable live tracking, stale GPS predictions, and lack of a fallback system when live coordinates fail. 

**Tricity Transit** aims to be a reliable, multilingual public-transport companion. The core differentiator is **honest and transparent reliability**. Instead of pretending a bus is "5 minutes away" using stale telemetry, the app will explicitly display a **Confidence Indicator** (Live, Recently Updated, Schedule-based, or Stale/Unavailable).

---

## 2. Target Audience & User Personas

1. **Daily Commuters (Office Workers / Students):** Need hyper-accurate arrival times, quick access to frequent routes, morning/evening presets, and delay notifications.
2. **Visitors and Tourists:** Need landmark-based destination search (e.g., PGI, Elante Mall, Rock Garden), route suggestions, and no friction (no forced account signup).
3. **Transit Administrators & Operators:** Need fleet health visibility, GPS feed quality status, and data-driven passenger feedback analytics.

---

## 3. Scope of the MVP

### Core Features (Phase 1/2)

1. **Anonymous First Access:** Users can search routes, plan trips, and view nearby stops immediately without registering.
2. **Dynamic Search:** Single search bar supporting Stop names, Sector numbers, Bus routes, and Landmarks (e.g. "Sector 17", "PGI", "Elante Mall").
3. **Stop & Route Details:**
   - Detailed stop pages listing all passing routes, upcoming arrival ETAs, and confidence labels.
   - Route details containing list of stops, full path geometry (polyline), active buses, and schedule timetables.
4. **Reliable Journey Planner:**
   - Walking + Bus + Transfer routing.
   - Sorted by: Recommended, Fastest, Least Walking, or Fewest Transfers.
5. **Real-time Map:**
   - Mapbox/Google Maps overlay showing current user position, nearby stops, and live bus positions.
   - Kalman-smoothed transitions for active vehicles.
6. **Digital Passes:**
   - Store digital CTU passes with dynamic validation (active clock overlay and secure QR codes).

---

## 4. Reliability & Confidence Design

To manage data quality issues from the CTU live feed, the system must evaluate GPS telemetry freshness every time an ETA is calculated:

| GPS Freshness | Display Status | UI Color / Indicator |
|---|---|---|
| Updated < 90s ago | **Live GPS** | Green dot (High Confidence) |
| Updated 90s - 5m ago | **Recently Updated** | Yellow dot (Medium Confidence) |
| Updated 5m - 15m ago | **Stale Telemetry** | Orange dot (Low Confidence) |
| Updated > 15m / Offline | **Schedule-based** | Grey indicator (Timetable Fallback) |

---

## 5. Non-Functional Requirements

- **Localization:** Support for English, Hindi (हिन्दी), and Punjabi (ਪੰਜਾਬੀ).
- **Performance:** API response times under 1 second under normal load; search results in < 2 seconds.
- **Offline Mode:** Local SQLite/Zustand cache for saved stops, routes, and basic schedules.
- **Security:** HTTPS/WSS in transit; JWT auth only for premium/pass actions; no storage of raw user location histories.
