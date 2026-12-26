# Sawariya Tour and Travels — Full-Stack MERN Platform (Premium Edition)

**Brand Name:** Sawariya Tour and Travels  
**Domain:** https://SawariyaToursTravels.in  
**Base Location:** Jaipur, Rajasthan, India  
**Contact / WhatsApp:** +91 7374817474 | +91 8561997438  

## What's Inside
- **Modular MERN Architecture (`client/` + `server/`)** matching the Master Project Brief folder layout.
- **Luxury Editorial UI & Motion System:** Animated hero banners, glassmorphic sticky utility & navigation bars, hover lift cards, staggered reveal animations, 2-column FAQ accordion, dual visual strips (Popular Cities + Travel by Mood), fleet comparison matrix, and transparent tariff rules.
- **State-Based Dynamic Theme System:** Rajasthan, Delhi/NCR, Uttar Pradesh, Goa, Kerala, Kashmir, and Himachal Pradesh with CSS custom properties.
- **Global Controls:** 13 languages (with RTL support for Arabic) + 9 currencies (INR, USD, EUR, GBP, AUD, NZD, CAD, JPY, AED) synced across cards, quotes, and WhatsApp lead payloads.
- **Site-wide language translation:** the language selector translates rendered page copy, route content, labels, and accessibility text through the backend translation endpoint. Configure `GOOGLE_TRANSLATE_API_KEY` in `server/.env` to enable it; the secret stays server-side.
- **SEO Ready:** Dynamic page titles, meta descriptions, canonical tags, JSON-LD (`LocalBusiness`, `Organization`, `BreadcrumbList`), `robots.txt`, and `sitemap.xml`.
- **Backend (`server/`):** Express REST API, MongoDB Atlas models, centralized fare engine, rate limiting, RBAC middleware, and inquiry persistence.

## Quick Start
```bash
# Backend
cd server && cp .env.example .env && npm install && npm run dev

# Frontend (new terminal)
cd client && cp .env.example .env && npm install && npm run dev
```

The site-wide language selector requires a Google Cloud Translation API key with Cloud Translation enabled and billing configured. Add it to `server/.env` as `GOOGLE_TRANSLATE_API_KEY=...`, then restart the API server. Without a key, the site remains in the selected language metadata but translated page copy cannot be fetched.
