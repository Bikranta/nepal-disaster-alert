# Requirements: Nepal Disaster Alert (working title)

> Status: v1.0, approved 2026-12-05. Will evolve as we learn.

## 1. Problem statement
People in Nepal face earthquakes, monsoon floods, landslides and extreme weather, but
information is scattered across government sites, international feeds and social media.
There is no single, simple place to answer: **"Is anything dangerous happening near me right now?"**

## 2. Target users
| User | Need |
|---|---|
| Resident of Nepal | Know about dangers near *their* location, fast |
| Family abroad (diaspora) | Check what's happening in their family's district |
| Community member on the ground | Share what they're seeing locally |

## 3. User stories
Format: *As a [user], I want [goal], so that [reason].*

### Feature A: Disasters near me
- **A1.** As a resident, I want to see recent earthquakes, floods and severe weather near my location, so that I know if I'm at risk.
- **A2.** As a user who denies location access, I want to pick my district manually, so that the app still works for me.
- **A3.** As a user, I want to see events on a map, so that I understand where they are relative to me.

### Feature B: Latest news & updates
- **B1.** As a user, I want a feed of recent disaster news and reports about Nepal, so that I can see what has already happened.
- **B2.** As a user, I want the current weather forecast for my area, so that I can prepare.

### Feature C: Alerts (notifications)
- **C1.** As a resident, I want to be notified when a significant event happens near me, so that I don't have to keep checking the app.

### Feature D: Community reports
- **D1.** As a community member, I want to post what's happening in my area (text, maybe a photo), so that others get on-the-ground information.
- **D2.** As a reader, I want community posts clearly separated from official sources, so that I know what's verified and what isn't.
- **D3.** As the app owner, I want harmful or false posts to be filtered or removable, so that the app doesn't spread panic or misinformation.

## 4. Release plan (MVP first)
| Version | Includes | Why this order |
|---|---|---|
| **v1 (MVP)** | A1, A2, A3, B1, B2 | Read-only. No login, no database writes. Fastest path to something real and deployed. |
| **v2** | C1 | Needs a database (subscribers) and background jobs. |
| **v3** | D1, D2, D3 | Needs user accounts, storage, **moderation**. The hardest and riskiest feature. |

## 5. Non-functional requirements (how well it must work)
- **Performance:** home page loads in < 3 s on a mobile connection.
- **Mobile-first:** most users will be on phones.
- **Privacy:** location is used only in the browser/for the request; never stored without consent.
- **Reliability:** if one data source is down, the rest of the app still works.
- **Language:** English first; Nepali added later (AI-assisted translation).
- **Cost:** stay on free tiers wherever possible.

## 6. Out of scope (for now)
- Native iOS/Android apps (we build a mobile-friendly website)
- SMS alerts
- Official government warning authority. This app is informational, **not** an official warning system.

## 7. Candidate data sources (to verify in Phase 2: Design)
- Earthquakes: USGS Earthquake API (free, no key)
- Weather: Open-Meteo (free, no key)
- Disaster reports/news: ReliefWeb API (UN), GDACS
- Nepal-specific: BIPAD Portal (Government of Nepal disaster portal)

## 8. Product decisions (resolved 2026-12-05)
| Question | Decision | Rationale / trade-off |
|---|---|---|
| What counts as "near me"? | Show **all** recent events in and around Nepal, **sorted by distance**. Highlight events within **100 km** as "Near you". | Strong quakes are felt far away; hiding distant events would hide useful info. Sorting keeps the most relevant on top. |
| What triggers an alert? | Earthquakes **M4.5+ within 150 km**, or **M5.5+ anywhere in Nepal**; official flood / heavy-rain warnings for the user's district. | Balances missing real danger against **alert fatigue**. Thresholds are tunable later. |
| Community posts: anonymous or login? | **Login required to post** (e.g. Sign in with Google). **Reading is public.** Posts show display name only. | Reduces spam and misinformation; accepts fewer posts in exchange for more trust. |
