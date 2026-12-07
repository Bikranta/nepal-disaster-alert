# Learning Log

My running notes on concepts and decisions from building this project. Also my interview study guide.

---

## Phase 1: Requirements

### User stories
A short description of a feature from the user's point of view:
*"As a [user], I want [goal], so that [reason]."* They keep the team focused on **user value**
instead of technical tasks. Agile teams (Scrum, Kanban) plan work around them.

### Functional vs. non-functional requirements
- **Functional** = *what* the system does ("show earthquakes near me").
- **Non-functional** = *how well* it does it (speed, security, privacy, reliability, cost).
- Interview tip: in system design rounds, **always ask about non-functional requirements first**
  (scale, latency, availability). Interviewers look for this.

### MVP (Minimum Viable Product)
The smallest version that delivers real value and can be put in front of users.
We cut v1 down to **read-only** features: no login, no database writes.
Ship early, learn, iterate. The risky features (user posts) come later, once the foundation works.

### Scope control & risk
Community posts sound simple but bring: authentication, storage, spam, abuse,
and **misinformation during emergencies**, which is a real-world harm. Naming risks early and
sequencing around them is a senior-engineer behavior.

> Interview answer pattern: *"I prioritized by value vs. risk. The read-only features gave
> most of the value with little risk, so they shipped first."*

### SDLC (Software Development Life Cycle)
Requirements → Design → Build → Test → Deploy → Maintain. Each phase of this project maps to one of these.

---

## Phase 0: Git basics

### The three places your code lives
1. **Working directory**: the files on disk you edit.
2. **Staging area** (`git add`): the changes you've picked for the next snapshot.
3. **Repository** (`git commit`): permanent snapshots (history).

The staging area lets you commit *some* changes and not others, which keeps each commit focused on one thing.

### `.gitignore`
Lists files Git should never track: OS junk (`.DS_Store`) and, critically, **secrets** (`.env` files with API keys).
Leaked API keys on GitHub get scraped by bots within minutes. Interview point: *"Secrets live in
environment variables, never in source control."*

### Commit messages (Conventional Commits)
`type: short description`, e.g. `feat: add earthquake map`, `fix: handle API timeout`, `docs: update README`.
A clean history shows reviewers (and recruiters) that you work in small, deliberate steps.

---

## Product decisions & trade-offs

### Every decision is a trade-off
There's rarely a "right" answer, only trade-offs. Good engineers **name both sides** and write down
why they chose one. We recorded our decisions in `REQUIREMENTS.md` section 8.

### Alert fatigue
If an app alerts too often, people start ignoring it, including the one alert that matters.
Too few alerts and people miss real danger. Picking thresholds (e.g. earthquake magnitude 4.5+ within 150 km)
balances the two, and we can tune them with real data later.

### Trust vs. friction
Requiring login to post adds **friction** (fewer people will post) but adds **trust** (less spam and fake news).
For a safety app, trust wins.

> Interview pattern: *"We chose X over Y because of Z; the cost was W, and we accepted it because…"*
> This one sentence shape answers most "why did you…" questions.

---

## Phase 2: Design

### How a website works: client, server, request, response
- **Client**: the program that *asks* (usually the browser). **Server**: the computer that *answers*.
- Every interaction is a **request** and a **response**, sent using **HTTP(S)**.
- "Client" and "server" are **roles**, not machines: our server becomes a *client* when it asks USGS for data.

### APIs and JSON
- An **API** is a server built for *programs* to talk to. It returns data, not web pages.
- **JSON** is the text format most APIs use for that data. Pick fields by exact name (`"mag"`),
  never by eye. There are many look-alike numbers (`rms`, `dmin`, `gap`).
- Query parameters in the URL (`?minmagnitude=4.5&limit=5`) are how you ask an API specific questions.

### Edge cases
`limit=5` means **at most** 5. The app must handle fewer results, *including zero*, without crashing
or showing a blank screen. Interviewers often ask: "What edge cases would you test?"

### Backend for Frontend (BFF)
Why our server sits between the browser and the data APIs:
1. **Caching**: fetch once, serve many users; be polite to free APIs.
2. **Combining sources**: merge earthquakes + weather + news into one response.
3. **Secrets**: API keys must never reach the browser (anyone can see what the browser receives).

### Verify assumptions early (de-risking)
Before committing to a design, we tested each data source with a real request:
- USGS ✅ works, no key. Open-Meteo ✅ works, no key.
- ReliefWeb ❌ returned **403 Forbidden**: needs an approved app name. *An API on paper isn't an API you can use.*
- BIPAD ✅ responds, but results weren't sorted newest-first. We need to learn its parameters.
Finding this in design costs minutes; finding it after building costs days.

---

## Phase 3: Coding fundamentals (lessons in `learning/`)

### async / await & Promises
`fetch` returns a **Promise** (an IOU for data that arrives later). `await` pauses the current
function until it resolves, without freezing the whole program.

### HTTP status codes
200 OK · 403 Forbidden · 404 Not Found · 500 Server Error. `response.ok` is true for 2xx.

### "200 OK" does not mean "the data you expected"
Exercise: I put a typo in the USGS URL (`queryy`). I expected a 404, but USGS answered
**200 with an HTML web page**. So `if (!response.ok)` was skipped, and the crash came one line
later, when `.json()` tried to parse HTML: `Unexpected token '<', "<!DOCTYPE"...`.
Lessons:
- Never trust external data. **Validate** its shape (e.g. with a library like Zod) before using it.
- Read error messages literally: `'<'` + `<!DOCTYPE` = "you got a web page, not JSON".
- Errors can surface far from their cause; trace backwards from where it failed.

### Reading a stack trace
The first line is the error. The lines below are the chain of function calls that led there,
most recent first. Look for the first line that mentions **your** file. If none does (as with the
`queryy` error, where every line was Node internals), the failure happened inside a built-in or library
call. Ask "which of *my* lines called into it?" (here: `await response.json()`).
