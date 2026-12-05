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
