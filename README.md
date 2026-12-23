# Nepal Disaster Alert

**Live:** https://nepal-disaster-alert.vercel.app

![CI](https://github.com/Bikranta/nepal-disaster-alert/actions/workflows/ci.yml/badge.svg)

Location-based natural disaster alerts, news, and community reports for Nepal.

> 🚧 Work in progress, built in public as a learning project.

## What it does
- **Find your place:** search any village or town in Nepal, or use your current location
- **"Did you mean…?":** pick the right village when several share a name
- **Earthquakes:** map and list of recent quakes (magnitude 4+) within 500 km, from USGS
- **Weather:** 3-day forecast with a heavy-rain warning (flood/landslide risk)
- **Recent disasters:** floods, earthquakes, wildfires and droughts in Nepal over the last two years, from GDACS (UN / European Commission)
- **Alerts:** push notifications when a strong earthquake (M4.5+) hits near your place (the alert radius grows with magnitude), or when 50 mm+ of rain is forecast for today or tomorrow
- **Community reports:** on-the-ground updates from people in affected areas (planned, v3)

## Tech stack
Next.js · React · TypeScript · Tailwind CSS · Vercel. See [ARCHITECTURE.md](ARCHITECTURE.md) for the reasoning.

## Run it locally
```bash
npm install     # download dependencies (first time only)
npm run dev     # start the development server → http://localhost:3000
npm test        # test edge cases
npm run typecheck  # check TypeScript errors
```

## Project docs
- [REQUIREMENTS.md](REQUIREMENTS.md): user stories, MVP scope, product decisions
- [ARCHITECTURE.md](ARCHITECTURE.md): tech stack and data source decisions
- [LEARNING.md](LEARNING.md): concepts learned along the way
