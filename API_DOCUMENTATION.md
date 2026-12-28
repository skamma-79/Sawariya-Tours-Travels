# Sawariya Tour and Travels — REST API Documentation

**Base URL:** `/api` (e.g. `http://localhost:5000/api` locally or `https://<render-app>.onrender.com/api` in production)  
**Envelope Format:**
```json
{
  "success": true,
  "message": "...",
  "data": { ... }
}
```
Errors return `{ "success": false, "code": "...", "error": "...", "message": "...", "details": [...] }` with standard HTTP status codes (`400`, `401`, `403`, `404`, `409`, `429`, `500`).

---

## 1. Health & Translation

### `GET /api/health`
- **Auth:** Public
- **Local URL:** `http://localhost:5000/api/health`
- **Production URL:** `https://<your-render-service>.onrender.com/api/health` (replace the host with the backend URL shown in Render)
- **Response (`200`):** service identity, travel product features, database and translation-provider status, uptime, and timestamp.

Example response:
```json
{
  "success": true,
  "data": {
    "status": "ok",
    "availability": "online",
    "service": "Sawariya Tour and Travels API",
    "version": "1.0.0",
    "brand": "Sawariya Tour and Travels",
    "product": {
      "category": "Travel and chauffeur services",
      "features": [
        "Tour packages and destinations",
        "Vehicle rentals and outstation routes",
        "Bookings, inquiries, and pricing"
      ]
    },
    "integrations": {
      "database": "connected",
      "translationProvider": "MyMemory"
    },
    "uptimeSeconds": 120,
    "timestamp": "2026-12-28T06:00:00.000Z",
    "db": "connected",
    "database": "connected",
    "dbName": "sawariya_tours"
  },
  "message": "Service healthy",
  "error": null
}
```

### `POST /api/translate`
- **Auth:** Public (Rate-limited)
- **Body:** `{ "texts": ["..."], "target": "fr" }`
- **Response (`200`):** Translated strings array via configured translation provider / cache.

---

## 2. Authentication & Session (`/api/auth`)

### `POST /api/auth/register`
- **Auth:** Public
- **Security:** Always creates `role: "customer"` (any `role` in request body is ignored). Passwords hashed with `bcryptjs` (`cost = 12`).
- **Body:** `{ "name": "Priya", "email": "priya@example.com", "phone": "+91 9811122233", "password": "Password123!" }` (`password` min 8 chars)
- **Response (`201`):** `{ "data": { "token": "<jwt>", "user": { "_id", "name", "email", "role": "customer" } } }`

### `POST /api/auth/login`
- **Auth:** Public
- **Body:** `{ "email": "...", "password": "..." }`
- **Response (`200`):** `{ "data": { "token": "<jwt>", "user": { ... } } }` (`passwordHash` is never returned)

### `GET /api/auth/me`
- **Auth:** Bearer JWT (`protect`)
- **Response (`200`):** `{ "data": { "user": { ... } } }`

---

## 3. Fleet Vehicles (`/api/vehicles`)

- `GET /api/vehicles` — Public. Query filters: `?category=...&status=...` (returns active vehicles only).
- `GET /api/vehicles/:slugOrId` — Public. Fetch single active vehicle.
- `POST /api/vehicles` — Admin (`requireAuth(['admin'])`). Create vehicle (`pricing`, `specs`, `heroImage`, `gallery`).
- `PUT /api/vehicles/:slugOrId` — Admin. Partial or full update (preserves untouched nested `pricing` keys).
- `DELETE /api/vehicles/:slugOrId` — Admin. Delete vehicle.

---

## 4. Tour Packages & Circuits (`/api/packages`)

- `GET /api/packages` — Public. Filters: `state`, `category` (supports `&` / `and`), `mood`, `featured=true`, `popular=true`, `circuit=true`, `maxBudget`, `search` (returns `published: true` only).
- `GET /api/packages/:slug` — Public. Fetch single published package with `itinerary`, `inclusions`, `exclusions`.
- `POST /api/packages` — Admin. Create package.
- `PUT /api/packages/:slugOrId` — Admin. Update package (supports `published` & `featured` toggles).
- `DELETE /api/packages/:slugOrId` — Admin. Delete package.

---

## 5. Travel Moods (`/api/moods`)

- `GET /api/moods` — Public. List active travel moods sorted by `sortOrder`.
- `GET /api/moods/:slugOrId` — Public. Single active mood profile.
- `POST /api/moods`, `PUT /api/moods/:slugOrId`, `DELETE /api/moods/:slugOrId` — Admin CRUD.

---

## 6. Destinations (`/api/destinations`)

- `GET /api/destinations/states` — Public. Returns active states with embedded active `cities` arrays (`?explore=true`, `?ride=true`).
- `GET /api/destinations/states/:slug` — Public. Returns state details and cities (resolves `/jaipur` alias cleanly).
- `GET /api/destinations/states/:stateSlug/cities/:citySlug` — Public. Returns `{ state, city }`.
- `POST /api/destinations/states`, `PUT /api/destinations/states/:slugOrId`, `DELETE /api/destinations/states/:slugOrId` — Admin (`DELETE` cascades child cities).
- `POST /api/destinations/cities`, `PUT /api/destinations/cities/:idOrSlug`, `DELETE /api/destinations/cities/:idOrSlug` — Admin.

---

## 7. Outstation Routes (`/api/routes`)

- `GET /api/routes` — Public. Returns active outstation routes with backend-computed `oneWayFareINR`, `roundTripFareINR`, and active `pricingConfig`.
- `GET /api/routes/:slug` — Public. Returns single route corridor.
- `POST /api/routes`, `PUT /api/routes/:slugOrId`, `DELETE /api/routes/:slugOrId` — Admin CRUD.

---

## 8. Centralized Pricing Engine (`/api/pricing`)

### `GET /api/pricing/config`
- **Auth:** Public. Returns active `PricingConfig` (`driverAllowancePerDayINR: 300`, `gstRatePercent: 0`, `minimumDailyKm: 250`, `roundTripMultiplier: 1.8`, `rentalBaseHours: 12`, `rentalBaseKm: 80`, `customTripDailyVehicleINR: 3800`, `customTripNightlyHotelINR: 2800`).

### `PUT /api/pricing/config`
- **Auth:** Admin (`requireAuth(['admin'])`). Updates singleton `PricingConfig`.

### `POST /api/pricing/estimate`
- **Auth:** Public. Reads `Vehicle`, `Route`, and `PricingConfig` from MongoDB with strict numeric validation (overrides client-supplied distance when `routeSlug` matches a DB route).
- **Modes (`body.mode`):** `'route' | 'rental_12h' | 'custom_trip' | 'standard'`
- **Response (`200`):**
  ```json
  {
    "success": true,
    "data": {
      "mode": "route",
      "currency": "INR",
      "base": 4200,
      "driverAllowance": 300,
      "extras": 450,
      "discount": 0,
      "subtotal": 4950,
      "gst": 0,
      "estimatedTotal": 4950,
      "estimatedTotalINR": 4950,
      "breakdown": { ... }
    }
  }
  ```

---

## 9. Inquiries (`/api/inquiries`)

- `POST /api/inquiries` — Public (`optionalAuth`). Strict whitelist validation; ignores any client-submitted `estimatedAmountINR`/`status`, recomputes authoritative pricing server-side, and generates `referenceId` (`STT-INQ-...`).
- `GET /api/inquiries` — Admin (`requireAuth(['admin'])`).

---

## 10. Customer Bookings (`/api/bookings`)

- `POST /api/bookings` — Protected (`protect`). Sets `customerId` from JWT, computes `finalAmountINR` & `pricingBreakdown` server-side from MongoDB (`Package` / `Vehicle` / `Route` / `PricingConfig`), and generates `bookingNumber` (`STT-BK-...`).
- `GET /api/bookings/my` — Protected (`protect`). Returns bookings belonging to `req.user.id`.
- `GET /api/bookings/:id` — Protected (`protect`). Returns booking to owner or admin (`403` otherwise).
- `PATCH /api/bookings/:id/cancel` — Protected (`protect`, **owner-only**). Cancels booking if `bookingStatus` is not already `Cancelled` or `Completed`.

---

## 11. Guest Reviews (`/api/reviews`)

- `GET /api/reviews` — Public. Returns `approved: true` reviews only.
- `POST /api/reviews` — Public / `optionalAuth`. Forces `approved: false` until admin moderation.

---

## 12. Admin Operations (`/api/admin`) — All Require `role === 'admin'`

- `GET /api/admin/overview` — Live dashboard summary counts.
- `GET /api/admin/upload-config` — Unsigned Cloudinary client preset availability.
- `GET /api/admin/vehicles`, `GET /api/admin/packages`, `GET /api/admin/destinations/states`, `GET /api/admin/moods`, `GET /api/admin/routes` — Unfiltered admin catalog views (including inactive/unpublished items).
- `GET /api/admin/inquiries`, `PATCH /api/admin/inquiries/:id`, `DELETE /api/admin/inquiries/:id`
- `GET /api/admin/bookings`, `PATCH /api/admin/bookings/:id`, `DELETE /api/admin/bookings/:id`
- `GET /api/admin/reviews`, `PATCH /api/admin/reviews/:id/approve`, `PATCH /api/admin/reviews/:id`, `DELETE /api/admin/reviews/:id`
