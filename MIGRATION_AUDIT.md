# Sawariya Tours and Travels — Deep Codebase & Data Audit (V2)

**Date:** 2026-12-27  
**Repository:** `skamma-79/Sawariya-Tours-Travels`  
**Deployment Targets:** Frontend `client/` (React + Vite ESM on **Vercel**) | Backend `server/` (Node.js + Express CommonJS on **Render Free Tier**) | Database (**MongoDB Atlas**)  
**Phase Rule:** Audit only — zero application code modified or datasets deleted in this phase.

---

## 0. Architecture Snapshot (Client vs Server)

- **`client/package.json` (`"type": "module"` — ESM):** Renders UI almost entirely from local JS data arrays (`client/src/data/*`, `client/src/themes/stateThemes.js`, `client/src/components/layout/navData.js`, and inline arrays inside `Home.jsx`, `CustomTrip.jsx`, `CustomTripPopup.jsx`, `GoldenTriangleShowcase.jsx`, `PolicyPage.jsx`). Only `submitInquiry()` in `client/src/services/api.js` actively calls the backend; `api.js` currently uses `timeout: 12000` (which risks timing out on Render free-tier 15-min cold starts).
- **`server/package.json` (CommonJS — no `"type": "module"`):** Node seed/migration scripts must load `client/src/data/*.js` via dynamic ESM `import()` (cannot `require()` ESM directly). Existing `models/index.js` defines `Inquiry`, `User`, `Package`, and `Vehicle`; existing `routes/api.js` serves `/health`, `/translate`, `/inquiries`, `/pricing/estimate`, `/packages`, and `/vehicles`; `auth.js` implements JWT RBAC; `pricingEngine.js` reads static `config/pricingDefaults.js`; `server.js` + `config/db.js` handle MongoDB startup; `AdminDashboard.jsx` is a placeholder stub.

---

## 1. Master Migration Table

| Dataset | File | Used By | Static UI vs DB Data | Existing Model / API | Target Model / API |
|---|---|---|---|---|---|
| **Vehicles, Tariffs & Multi-Angle Galleries** (`INITIAL_FLEET`, `FLEET_IMAGES`, `FLEET_GALLERIES`, `VEHICLE_OPTIONS`) | `client/src/data/catalog.js`, `CustomTrip.jsx` | `Home.jsx`, `VehicleRental.jsx`, `FleetShowcase.jsx`, `FleetCard.jsx`, `CarRentalBuilder.jsx`, `RouteTripBuilder.jsx`, `BookRideForm.jsx`, `CustomTrip.jsx`, `navData.js` | **DB Data** | `Vehicle` (`server/models/index.js`), `GET /api/vehicles` (missing rental fields, `slug`, gallery) | `server/models/Vehicle.js` + `GET /api/vehicles`, `GET /api/vehicles/:slug`, Admin CRUD `/api/admin/vehicles` |
| **Tour Packages & Package Galleries** (`PACKAGES`, `PACKAGE_IMAGES`, `packageGalleries`, `POPULAR_PACKAGE_SLUGS`) | `client/src/data/catalog.js`, `stateContent.js`, `Home.jsx`, `navData.js` | `Home.jsx`, `Packages.jsx`, `PackageDetails.jsx`, `PackageCard.jsx`, `PackageItineraryDetails.jsx`, `StateDetails.jsx`, `CityDetails.jsx`, `CustomerDashboard.jsx`, `Navbar.jsx`, `navData.js` | **DB Data** | `Package` (`server/models/index.js`), `GET /api/packages` (ignores query params), **`GET /api/packages/:slug` missing** | `server/models/Package.js` + `GET /api/packages` (filtered), `GET /api/packages/:slug`, Admin CRUD `/api/admin/packages` |
| **Curated Circuits & Golden Triangle Stops** (`CIRCUITS`, `circuitGalleries`, `GOLDEN_TRIANGLE_STOPS`) | `client/src/data/catalog.js`, `Home.jsx`, `GoldenTriangleShowcase.jsx` | `Home.jsx`, `GoldenTriangleShowcase.jsx` (`Home` & `PackageDetails`) | **DB Data** | None | `server/models/Circuit.js` (or `Package` stops/flags) + `GET /api/circuits`, Admin CRUD `/api/admin/circuits` |
| **States, Cities, Attractions, Sample Routes & Hero Slides** (`STATE_CONTENT`, `STATE_THEMES.cities`, `RIDE_STATES`, `destinations`, `cityCards`, `heroSlides`, `STATE_OPTIONS`, `POPUP_TRIPS`) | `client/src/data/stateContent.js`, `stateThemes.js`, `rideDestinations.js`, `Home.jsx`, `navData.js`, `CustomTrip.jsx`, `CustomTripPopup.jsx` | `Home.jsx`, `ExploreIndia.jsx`, `StateDetails.jsx`, `CityDetails.jsx`, `BookRideForm.jsx`, `CarRentalBuilder.jsx`, `CustomTrip.jsx`, `CustomTripPopup.jsx`, `Navbar.jsx`, `navData.js` | **DB Data** *(Visual CSS palette/fonts in `stateThemes.js` stay **Static UI**)* | None | `server/models/Destination.js` (States + embedded/child Cities + Slides) + `GET /api/destinations`, `GET /api/destinations/:stateSlug`, `GET /api/destinations/:stateSlug/:citySlug`, Admin CRUD |
| **Outstation Corridors & Distance Matrix** (`OUTSTATION_ROUTES`) | `client/src/data/catalog.js` | `Home.jsx`, `BookRide.jsx`, `RouteTripBuilder.jsx`, `navData.js` | **DB Data** | None | `server/models/OutstationRoute.js` + `GET /api/routes`, Admin CRUD `/api/admin/routes` |
| **Travel-by-Mood Profiles** (`MOODS`, `MOOD_PROFILES`, `moodImages`) | `client/src/data/catalog.js`, `moodData.js`, `Home.jsx` | `Home.jsx`, `TravelByMood.jsx` | **DB Data** *(Card layout renderers in `TravelByMood.jsx` stay **Static UI**)* | None | `server/models/TravelMood.js` + `GET /api/moods`, Admin CRUD `/api/admin/moods` |
| **Fare Engine & Pricing Rules** (`calculateRouteFareBreakdownINR`, 12h/80km logic, `3800*days + 2800*nights`, `pricingDefaults.js`) | `client/src/data/catalog.js`, `CarRentalBuilder.jsx`, `CustomTrip.jsx`, `CustomTripPopup.jsx`, `server/config/pricingDefaults.js`, `server/services/pricingEngine.js` | `Home.jsx`, `FleetShowcase.jsx`, `FleetCard.jsx`, `CarRentalBuilder.jsx`, `BookRide.jsx`, `RouteTripBuilder.jsx`, `CustomTrip.jsx`, `CustomTripPopup.jsx` | **DB Config + Backend Logic** | `pricingDefaults.js` + `pricingEngine.js` + `POST /api/pricing/estimate` (conflicting/incomplete) | `server/models/PricingConfig.js` (or `BusinessSetting`) + unified `pricingEngine.js` (`POST /api/pricing/estimate`) |
| **Guest Reviews & Testimonials** (`GUEST_REVIEWS`) | `client/src/data/reviews.js` | `Home.jsx` -> `GuestReviewsSection.jsx` | **DB Data** | None | `server/models/Review.js` + `GET /api/reviews`, Admin CRUD `/api/admin/reviews` |
| **FAQs** (`FAQS`, `faq.items` in 13 locale JSONs) | `client/src/data/catalog.js`, `client/src/i18n/locales/*.json` | `Home.jsx` | **DB Data** *(with fallback/i18n bridge)* | None | `server/models/Faq.js` + `GET /api/faqs`, Admin CRUD `/api/admin/faqs` |
| **Founder Bio, Contact Phones/Emails, Legal Policies & Stats** (`FOUNDER_PROFILE`, `POLICIES`, inline phones/emails) | `client/src/data/brand.js`, `PolicyPage.jsx`, `TopUtilityBar.jsx`, `Navbar.jsx`, `Footer.jsx`, `AboutContact.jsx`, `Home.jsx`, `whatsapp.js`, `seo.js` | Site-wide (`TopUtilityBar`, `Navbar`, `Footer`, `AboutContact`, `PolicyPage`, `CustomerDashboard`, `BookRideForm`, `CarRentalBuilder`, `RouteTripBuilder`, `CustomTrip`) | **DB Config Data** *(Developer credit & `BrandLogo` stay **Static UI**)* | None | `server/models/BusinessSetting.js` & `Policy.js` + `GET /api/settings`, `GET /api/policies/:key`, Admin `PATCH` |
| **Customer Inquiries, Auth & Bookings / Status Lookup** (`Inquiry`, `User`, `CustomerDashboard` check form, `AdminDashboard`) | `server/models/index.js`, `inquiryController.js`, `CustomerDashboard.jsx`, `AdminDashboard.jsx` | `AboutContact.jsx`, `BookRideForm.jsx`, `CarRentalBuilder.jsx`, `RouteTripBuilder.jsx`, `CustomTrip.jsx`, `CustomerDashboard.jsx`, `AdminDashboard.jsx` | **DB Transactional Data** | `Inquiry`, `User`, `POST /api/inquiries`, `GET /api/inquiries`, **`/api/bookings/my` & `/api/auth/*` missing** | `Inquiry.js`, `User.js`, `Booking.js` + `/api/auth/*`, `/api/inquiries`, `/api/bookings/my`, `POST /api/bookings/lookup`, `/api/admin/*` |
| **Travel Stories & Promo Coupons** (`TravelStories.jsx`, planned Coupons) | `client/src/pages/TravelStories.jsx`, `AdminDashboard.jsx`, `pricingEngine.js` (`discountINR`) | `TravelStories.jsx`, `AdminDashboard.jsx` | **DB Data** *(future Phase)* | None | `Story.js`, `Coupon.js` + `GET /api/stories`, `POST /api/coupons/validate`, Admin CRUD |
| **UI Theme Tokens, Layout Chrome, Animations, Preloader, Static Images & UI Chrome Translations** | `stateThemes.js` (colors/fonts/gradients), `tokens.css`, `global.css`, `index.html`, `BrandLogo.jsx`, `SitePreloader.jsx`, `HeaderUspMarquee.jsx`, `MobileBottomBar.jsx`, `client/public/images/*`, `i18n/locales/*.json` (UI keys) | Global App Shell | **Static UI** (Keep in `client/`) | N/A | **No migration** (trim `cities` out of `stateThemes.js` once Destinations API ships) |

---

## 2. Pricing & Data Discrepancy Report

*(Per V2 Prompt 1 instructions, no prices were modified in code during this audit.)*

### 2.1 Conflicting Rates & Driver Allowances (Frontend vs Backend `pricingDefaults.js`)

| Vehicle / Parameter | Frontend Source (`client/src/data/catalog.js`) | Backend Source (`server/config/pricingDefaults.js`) | Exact Discrepancy |
|---|---|---|---|
| **Swift Dzire Name & Rate/km** | Name: `'Maruti Suzuki Swift Dzire'` (`id: 'swift-dzire'`) · **`₹12 / km`** | Name: `'Swift Dzire'` · **`₹11 / km`** | **Name mismatch + ₹1/km lower on backend.** Any backend lookup passing `'Maruti Suzuki Swift Dzire'` falls back to `'Swift Dzire'` (`11`), underquoting by ₹1/km vs frontend. |
| **Toyota Etios Rate/km** | `'Toyota Etios'` (`id: 'toyota-etios'`) · **`₹12 / km`** | `'Toyota Etios'` · **`₹12 / km`** | Match |
| **Maruti Suzuki Ertiga Rate/km** | `'Maruti Suzuki Ertiga'` (`id: 'maruti-ertiga'`) · **`₹15 / km`** | `'Maruti Suzuki Ertiga'` · **`₹14 / km`** | **₹1/km mismatch** (`15` frontend vs `14` backend) |
| **Toyota Innova Crysta Rate/km** | `'Toyota Innova Crysta'` (`id: 'innova-crysta'`) · **`₹19 / km`** | `'Toyota Innova Crysta'` · **`₹18 / km`** | **₹1/km mismatch** (`19` frontend vs `18` backend) |
| **Daily Driver Allowance (Bata)** | **`₹300 / day`** (`DRIVER_ALLOWANCE_PER_DAY_INR`, used in `Home.jsx`, `BookRide.jsx`, `RouteTripBuilder.jsx`) | **`₹400 / day`** (`driverAllowancePerDayINR`) | **₹100/day discrepancy** between outstation route formulas (`300`) and backend estimator (`400`). |
| **Chauffeur Fee (12h/80km Rental)** | `chauffeurFee12hINR`: **`₹400`** (Dzire/Etios/Ertiga), **`₹500`** (Innova Crysta) | **Not present** | Backend `pricingEngine.js` only knows highway `driverAllowancePerDayINR: 400`, not 12h/80km local chauffeur fees. |

### 2.2 Divergent Calculation Formulas
1. **Outstation Route Formula (`catalog.js` -> `calculateRouteFareBreakdownINR`):**
   - `oneWayTotal = distanceKm * ratePerKmINR + 300`
   - `roundTripBase = Math.round(oneWayTotal * 1.8)` (10% return discount vs 2× one-way)
   - `extraDaysAllowance = Math.max(0, days - (isRoundTrip ? 2 : 1)) * 300`
   - `stopoverCost = extraKm * ratePerKmINR`
   - **No 5% GST added**; tolls/parking/permits shown as "at actuals".
2. **Backend `pricingEngine.js` Formula (`calculateEstimatedFare`):**
   - `distanceCharge = distanceKm * ratePerKm`
   - `driverAllowance = Math.max(1, days) * 400`
   - Adds `tollINR + parkingINR + permitsINR + accommodationINR + additionalServicesINR - discountINR`
   - **Adds `5%` GST** (`gstRatePercent: 5`) to total! Completely unused by React today.
3. **12 Hrs / 80 km Flexible Car Rental (`CarRentalBuilder.jsx` & `FleetCard.jsx`):**
   - `base = rental12h80kmINR` (`1800 / 1900 / 2400 / 3400`)
   - `+ (withChauffeur ? chauffeurFee12hINR : 0)` (`400 / 400 / 400 / 500`)
   - `+ Math.max(0, hours - 12) * extraHourINR` (`150 / 160 / 200 / 250`)
   - `+ Math.max(0, km - 80) * ratePerKmINR` (`12 / 12 / 15 / 19`)
   - **Zero backend support** in `pricingEngine.js`.
4. **Custom Trip Heuristic (`CustomTrip.jsx` line 90 & `CustomTripPopup.jsx` line 296):**
   - Duplicated verbatim in both components: `(days || 1) * 3800 + (accommodation === 'No hotel required' ? 0 : (nights || 0) * 2800)`
   - **Ignores** selected vehicle (`Dzire` vs `Innova Crysta` costs the exact same!), state, pax count, and stay tier (`Budget stay` vs `Luxury hotel` both cost `₹2,800/night`).

#### Resolution Applied in Prompt 5 (`PricingConfig` + `Vehicle` + `pricingDefaults.js`)
The production catalog values published across the website are now canonical in MongoDB (`Vehicle` + `PricingConfig` `key: 'default'`):
- **Vehicle per-km rates (from `Vehicle.pricing.ratePerKmINR`):** Maruti Suzuki Swift Dzire `₹12/km`, Toyota Etios `₹12/km`, Maruti Suzuki Ertiga `₹15/km`, Toyota Innova Crysta `₹19/km` (replacing stale `11/12/14/18` in old `pricingDefaults.js` and resolving the Swift Dzire name mismatch).
- **12 Hrs / 80 km Rental fees (from `Vehicle.pricing`):** Base `₹1,800 / ₹1,900 / ₹2,400 / ₹3,400`, optional chauffeur `₹400 / ₹400 / ₹400 / ₹500`, extra hour `₹150 / ₹160 / ₹200 / ₹250`.
- **Outstation Highway Allowance (`PricingConfig.driverAllowancePerDayINR`):** `₹300/day` (reconciling old `400` in `pricingDefaults.js` with every published outstation route fare such as `Delhi → Jaipur` `₹3,660 = 280 × 12 + 300`), `roundTripMultiplier: 1.8`, `minimumDailyKm: 250`.
- **GST (`PricingConfig.gstRatePercent`):** `0%` (matching the existing tax-inclusive / all-inclusive displayed estimates while keeping GST configurable in MongoDB).
- **Custom Trip Baseline (`PricingConfig`):** `customTripDailyVehicleINR: 3800`, `customTripNightlyHotelINR: 2800` (centralized on backend `POST /api/pricing/estimate`).

### 2.3 Structural Data Duplications Across Frontend
- **Outstation Routes vs Precomputed `fareINR`:** `OUTSTATION_ROUTES` embeds static `fareINR` numbers (`3660`, `3096`, `3180`, `5040`, etc.) computed at `₹12/km + ₹300`, duplicating `calculateRouteFareINR()`. If base rates change in MongoDB, static `fareINR` diverges immediately.
- **Packages vs Circuits Overlap:** `CIRCUITS` (6 items) duplicates names/durations/starting prices of 6 items in `PACKAGES` (`18500`, `29500`, `16500`, `24500`, `22000`, `26000`), while slide galleries live separately in `Home.jsx` (`circuitGalleries`, `packageGalleries`), `stateContent.js` (`PACKAGE_IMAGES`), `GoldenTriangleShowcase.jsx`, and `navData.js`.
- **Destinations Fragmented Across 7 Files:** Adding or updating a state/city currently touches `stateThemes.js`, `stateContent.js`, `Home.jsx` (`destinations`, `cityCards`, `heroSlides`, `regionHeroTitles`), `navData.js`, `CustomTrip.jsx` (`STATE_OPTIONS`), `CustomTripPopup.jsx` (`POPUP_TRIPS` — currently omits Kashmir and Himachal tabs even though packages/states exist), and `locales/*.json`.
- **Vehicle `ac` Type Mismatch:** `INITIAL_FLEET` stores `ac: 'AC'` (string), whereas `Vehicle` Mongoose schema defines `ac: Boolean`.
- **Phone / Email Duplication:** `FOUNDER_PROFILE` in `brand.js` duplicates phones (`7374817474`, `8561997438`) and emails (`info@sawariyatourstravels.in`, `rohit.savariya@sawariyatourstravels.in`) across 12+ React/utility files (`TopUtilityBar.jsx`, `Navbar.jsx`, `Footer.jsx`, `Home.jsx`, `AboutContact.jsx`, `PolicyPage.jsx`, `CustomerDashboard.jsx`, `BookRideForm.jsx`, `CarRentalBuilder.jsx`, `RouteTripBuilder.jsx`, `CustomTrip.jsx`, `whatsapp.js`).

---

## 3. i18n Impact Note (`client/src/i18n/index.js`, `locales/*.json` & `/api/translate`)

### How Translation Works Currently
- `client/src/i18n/index.js` imports **13 full static JSON dictionaries** (`en`, `hi`, `fr`, `it`, `de`, `es`, `ru`, `ja`, `ko`, `pt`, `nl`, `zh`, `ar`, with RTL handling for `ar`) via `react-i18next`.
- `LanguageContext.jsx` syncs `stt_lang` in `localStorage`, updates `<html lang dir>`, and exposes `t()`.
- **Unused backend translator:** `server/routes/api.js` implements `POST /api/translate` (Google Cloud Translation API v2 when `GOOGLE_TRANSLATE_API_KEY` is set, or multi-provider free fallback with an in-memory 15,000-entry cache), **which is no longer called anywhere in `client/`**.

### Impact of Moving Business Data to MongoDB
1. **Do NOT remove static UI keys from `locales/*.json`:** Navigation chrome, hero headlines, CTA buttons, tariff titles, booking steps, footer headings, form labels, units (`units.distanceKm`, `units.approxHrs`), and error/loading states must stay in the 13 static JSON files so multi-language rendering remains instantaneous offline/pre-API and preserves RTL Arabic support.
2. **Preserve Lookup Slugs/Keys Used by `t()`:**
   - `Home.jsx` & `Navbar.jsx` translate destination cards, package tabs, and mood labels using keys like `t(\`destinations.items.${key}.title\`)`, `t(\`packagesSection.tabs.${category}\`, category)`, and `t(\`moodsSection.items.${mood}\`, mood)`.
   - Keeping stable `slug` / `key` fields on MongoDB documents preserves all 13 native human/curated translations for existing items, while `react-i18next`'s second default-value argument (`t('...', item.title)`) safely falls back to the English DB text when an admin creates brand-new items.
3. **Eliminate the `FAQS` Double Source of Truth (`catalog.js` vs `locales/*.json`):**
   - `faq.items` (all 8 Q&As) is currently embedded in **every** one of the 13 locale JSON files AND duplicated in `catalog.js` (`FAQS`). Moving FAQs to MongoDB means editing an FAQ in Admin CMS would be ignored unless either:
     - (a) Dynamic DB records store an optional `translations` map (`{ hi: { q, a }, fr: { ... } }`) and/or `client/` calls the existing `POST /api/translate` endpoint with client-side + MongoDB caching when `language !== 'en'`, OR
     - (b) Dynamic prose fields (Package titles/itineraries/inclusions, State intros, City guides, Reviews, Policies, FAQs) pass through an optional on-demand batch translation helper backed by `/api/translate` when `language !== 'en'`, falling back cleanly to English if `/api/translate` is unavailable.
4. **Hardcoded Stats & Unit Strings:**
   - Keep `Home.jsx` stats counts (`States`, `Destinations`, `Packages`, `13` languages, `24/7`) derived dynamically from API payload lengths for states/cities/packages while keeping labels in `i18n`.

---

## 4. Broken, Missing & Disconnected Endpoints in `client/src/services/api.js`

Currently `client/src/services/api.js` exports 6 API functions with `timeout: 12000` (too short for Render Free Tier cold starts of 25–45s):

1. **`fetchPackages(params)` -> `GET /api/packages`**
   - **Status:** **Partially Broken / Disconnected.**
   - **Issues:** Backend handler ignores `req.query` (`params` such as `category`, `state`, `maxBudget`, `mood`), DB has no seed data yet, and **zero React components call `fetchPackages()`**.
2. **`fetchPackageBySlug(slug)` -> `GET /api/packages/:slug`**
   - **Status:** **MISSING (404).**
   - **Issues:** Route does not exist in `server/routes/api.js`; falls through to `notFoundHandler`. `PackageDetails.jsx` reads local `PACKAGES` instead.
3. **`fetchVehicles()` -> `GET /api/vehicles`**
   - **Status:** **Incomplete Schema / Disconnected.**
   - **Issues:** Route returns `{ items }`, but `Vehicle` model lacks `slug`, `rental12h80kmINR`, `chauffeurFee12hINR`, `extraHourINR`, `idealFor`, `cabinNote`, `bestFor`, `status`, `heroImage`, and `gallery`. Never called by React.
4. **`submitInquiry(payload)` -> `POST /api/inquiries`**
   - **Status:** **Connected, but Schema Drops Data.**
   - **Issues:** Because Mongoose defaults to `strict: true`, fields sent by `CarRentalBuilder.jsx` (`withChauffeur`, `rentalMode`, `basePackage`, `plannedHours`, `plannedKilometers`, `extraHours`, `extraKm`, `state`), `RouteTripBuilder.jsx` (`selectedRoute`, `customRoute`, `tripType`, `distanceKm`, `totalEstimatedKm`, `tripDays`, `enRouteStopover`, `customStops`), and `BookRideForm.jsx` (`tripCategory`, `passengers`, `state`) are **silently stripped and lost** before saving to MongoDB. Also no `referenceId` (`STT-...`) is generated for tracking on `CustomerDashboard.jsx`.
5. **`estimateFare(payload)` -> `POST /api/pricing/estimate`**
   - **Status:** **Outdated & Disconnected.**
   - **Issues:** Uses stale `pricingDefaults.js` rates (`11/12/14/18`, bata `400`, `+5% GST`), lacks `rental_12h`, `route`, and `custom_trip` calculation modes, and is never called by React.
6. **`fetchMyBookings(token)` -> `GET /api/bookings/my`**
   - **Status:** **MISSING (404).**
   - **Issues:** Neither `/api/bookings/my`, a `Booking` model, nor auth token endpoints (`/api/auth/register`, `/api/auth/login`) exist in `server/`. `CustomerDashboard.jsx` only creates a `wa.me` link.
7. **Other Needed Missing Endpoints (No helpers in `api.js` yet):**
   - Public `GET`: `/api/destinations`, `/api/destinations/:stateSlug`, `/api/destinations/:stateSlug/:citySlug`, `/api/routes`, `/api/circuits`, `/api/moods`, `/api/reviews`, `/api/faqs`, `/api/settings`, `/api/policies/:key`, `POST /api/bookings/lookup`.
   - Protected Admin/Auth: `/api/auth/login`, `/api/auth/register` (must force `role: 'customer'`), `/api/auth/me`, plus RBAC-protected `/api/admin/*` CRUD endpoints for `AdminDashboard.jsx`.

---

## 5. Recommended Phase Execution Order (Aligned with V2 Rules)

1. **Modularize Backend & Complete Core Schemas + Unified Pricing + Auth (`V2 Phase 2`)**: Split `server/models/*`, `controllers/*`, `routes/*` cleanly; resolve pricing discrepancies via configurable `PricingConfig` / `pricingEngine.js`; extend `Inquiry` (fixing dropped fields + `referenceId`), `Vehicle`, `Package`, and add `Booking`, `Destination`, `OutstationRoute`, `Circuit`, `TravelMood`, `Review`, `Faq`, `BusinessSetting`, `Policy`, plus `/api/auth/*` (forced `role: 'customer'`) & `seedAdmin.js`.
2. **Idempotent Seeding (`V2 Phase 3`)**: Register ESM-safe `$setOnInsert` upserts (`--dry-run` + counts + never overwriting admin edits) for Vehicles, Packages, Destinations/Cities, Routes, Moods, Reviews, FAQs, Settings, Policies.
3. **Wire Frontend via Axios (`timeout: 45000ms`) & Clean UI States (`V2 Phase 4–5`)**: Connect Fleet, Packages, Pricing Estimator, Destinations, Routes, Moods, Reviews, FAQs, Settings, Booking Lookup, and `AdminDashboard` with explicit loading/retry/error states; verify translations (`13` languages + RTL) and build; only then remove superseded local `client/src/data/*` files.
