# Architecture & Tech Stack

> Each choice lists what it is, why we chose it, and what we gave up (the trade-off).

## Overview (v1, read-only MVP)
```
 Browser (phone/laptop)
     │  HTTPS
     ▼
 Next.js app on Vercel  ──►  USGS (earthquakes)
  - renders pages            Open-Meteo (weather)
  - fetches & caches data     GDACS / BIPAD (disaster events & reports)
     │
     └─ (v2+) Postgres database, scheduled jobs, Claude API
```

## Tech stack decisions
| Layer | Choice | Why | Trade-off |
|---|---|---|---|
| Language | **TypeScript** | JavaScript + *types*: catches mistakes before the code runs; industry standard | Slightly more to write and learn |
| UI | **React** | Build pages from reusable *components*; most in-demand UI skill | A big ecosystem to learn |
| Framework | **Next.js** | Front end *and* server code in one project; made by Vercel, so deploying is trivial | Some "magic" conventions to learn |
| Styling | **Tailwind CSS** | Style directly in markup; fast, consistent, mobile-friendly | Markup gets long-looking |
| Map | **Leaflet + OpenStreetMap** | Free, no API key, well documented | Fewer features than Google Maps |
| Hosting | **Vercel** | Push to GitHub → site updates automatically; free tier | Vendor-specific features |
| Tests | **Vitest** (Phase 4) | Fast, simple, works well with TypeScript | (none significant) |

## Data sources (verified 2026-12-05)
| Source | Status | Notes |
|---|---|---|
| USGS Earthquake API | ✅ Works, no key | Primary earthquake source |
| Open-Meteo | ✅ Works, no key | Weather forecast by coordinates |
| GDACS | ✅ Reachable | Global disaster alerts (floods, cyclones, quakes) |
| BIPAD Portal (Govt. of Nepal) | ⚠️ Works, needs research | Default results not newest-first; learn its filter/sort parameters |
| ReliefWeb (UN) | ❌ 403 for now | Requires an approved `appname`; request one (free) and add later |

## Later versions
- **v2 alerts:** Postgres database (subscribers), Vercel Cron (scheduled checks), email service
- **v3 community posts:** authentication (Sign in with Google), image storage, AI-assisted moderation (Claude)
