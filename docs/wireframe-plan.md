# Screen-by-Screen Wireframe Plan: Tricity Transit

This document outlines the screen architecture, layouts, user flows, and interaction rules for the Tricity Transit mobile application.

---

## 1. Screen Sitemap & Navigation

The application is built around a persistent **Bottom Navigation Bar** with 4 tabs:
1. **Home / Map:** Search, nearby stops, live tracking map.
2. **Trip Planner:** Origin-to-destination planning with multimodal options.
3. **Passes:** Active digital passes, QR code validator, and pass renewal.
4. **More / Settings:** Language switcher, saved places, reporting system.

---

## 2. Screen Wireframe Specifications

### 2.1 Home / Map Screen (`app/(tabs)/index.tsx`)

*   **Layout:**
    *   **Background:** Fullscreen map overlay (Leaflet/Mapbox/Google Maps).
    *   **Top Bar:** Floating Search bar `[ Search Sector, Stop, or Route... ]` with a microphone/voice icon and language indicator.
    *   **Bottom Sheet (Draggable):**
        *   *Collapsed State (Default):* Shows "Nearby Stops" (horizontal card list) and "Favorite Routes" shortcut chips.
        *   *Expanded State:* Shows a scrollable list of active service alerts and recently searched trips.
*   **Interactions:**
    *   Tapping the search bar transitions to the **Search Screen**.
    *   Tapping a nearby stop card focuses the map on that stop and opens the **Stop Details Drawer**.
    *   Active bus markers display real-time direction arrows and move smoothly with Kalman filtering.

---

### 2.2 Search Screen (`app/search.tsx`)

*   **Layout:**
    *   **Header:** Auto-focus search text field with back button and clear action.
    *   **Body (Categorized Lists):**
        *   *Section 1: Recent Searches* (with clear-all option).
        *   *Section 2: Nearby Landmarks* (PGI, ISBT-43, Panjab University, etc.).
        *   *Section 3: Routes* (List of routes like 206, 213, 11 matched dynamically).
*   **Behavior:**
    *   Treats typos gracefully (e.g., "sec 17" -> "Sector 17").
    *   Shows distances from user's current GPS coordinate for stops.

---

### 2.3 Stop Details Screen (`app/stop/[id].tsx`)

*   **Layout:**
    *   **Header:** Stop Name (e.g., "ISBT Sector 43"), Direction (e.g., "Towards Sector 17"), and favorite toggle star.
    *   **Sub-Header:** Accessibility info badges (e.g., Wheelchair ramp, Shelter available).
    *   **Body (Arrivals List):** Grouped by Route.
        *   *Item Format:* `[Route No] | [Destination] | [ETA Time] | [Confidence Indicator]`
        *   *Example:* `206 | Landran | 6 mins | ● Live GPS`
        *   *Example:* `213 | Panchkula | 14 mins | Schedule-based`
    *   **Footer Button:** `[ Report Issue with Stop ]` (Wrong location, bus skipped, etc.).

---

### 2.4 Route Details Screen (`app/route/[id].tsx`)

*   **Layout:**
    *   **Header:** Route Number and endpoints (e.g., "Route 206: ISBT 17 ⇌ Landran").
    *   **Map view (Top 40% of screen):** Renders the full route geometry polyline with active buses highlighted.
    *   **Stop Timeline (Bottom 60% of screen):** Vertical timeline displaying:
        *   All stops in sequence.
        *   Current bus icon on the timeline at its actual position.
        *   Time distance between stops.
*   **Interactions:**
    *   Direction toggle button: `[ Switch Direction (Return) ]`.

---

### 2.5 Trip Planner Screen (`app/(tabs)/planner.tsx`)

*   **Layout:**
    *   **Top Card:** Origin `[ Current Location ]` and Destination `[ Where to? ]` fields with a swap button.
    *   **Options Row:** Departure time selection, maximum walk distance slider, transfers toggle.
    *   **Results List:** Card list of calculated paths.
        *   *Card Format:* Total Duration, Fare (e.g., ₹20), Walking distance, and sequence of legs (e.g., Walk 5m ➔ Bus 206 (15m) ➔ Walk 3m).

---

### 2.6 Digital Pass Screen (`app/(tabs)/passes.tsx`)

*   **Layout:**
    *   **Toggle Header:** `[ My Passes ]` / `[ Buy New Pass ]`.
    *   **Pass Card (Active):**
        *   Background gradient (Green/Sleek Gold for premium/verified status).
        *   CTU Logo, Pass Type (e.g., "Student Monthly AC").
        *   **Dynamic QR Code:** Refreshes every 30 seconds with an animated, rotating progress border.
        *   **Live Clock:** Displays the current time in HH:MM:SS with millisecond updates to prevent static screenshot fraud.
