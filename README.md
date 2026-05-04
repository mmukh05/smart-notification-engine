<p align="center">
  <strong style="font-size:2rem;">NDE</strong>
</p>

<h1 align="center">Smart Notification Decision Engine</h1>

<p align="center">
  A full-stack decision engine that determines <strong>whether to send or suppress</strong> a notification,<br/>
  <strong>which channel</strong> (Push or SMS) to use, and <strong>exactly why</strong> — with full scoring transparency.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.9+-3776AB?style=for-the-badge&logo=python&logoColor=white" />
  <img src="https://img.shields.io/badge/FastAPI-0.111-009688?style=for-the-badge&logo=fastapi&logoColor=white" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/Vite-5.4-646CFF?style=for-the-badge&logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge" />
</p>

<p align="center">
  <a href="#-quick-start">Quick Start</a> · 
  <a href="#-how-the-decision-works">How It Works</a> · 
  <a href="#-features">Features</a> · 
  <a href="#-api-reference">API</a> · 
  <a href="#-bring-your-own-data">Your Data</a>
</p>

---

## What This Project Does

Modern apps bombard users with notifications — **fatigue leads to opt-outs leads to churn**. This engine sits between your business events and your notification delivery, answering three questions for every notification:

1. **Should we send it?** — Rule engine + ML-style scoring
2. **Which channel?** — Push vs SMS, based on historical user response
3. **Why?** — Full audit trail with plain-English explanation

No AI/ML training required. No external API dependencies. Fully explainable.

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Backend** | Python 3.9+, FastAPI, Pydantic, Uvicorn | REST API, decision logic, scoring, A/B testing |
| **Frontend** | React 18, Vite 5.4, JavaScript (JSX) | Interactive dashboard, landing page, data visualization |
| **Styling** | CSS Variables, Inline Styles | Dark theme, zero external CSS dependencies |
| **Data** | In-memory (Python dicts) | No database setup — upload CSV/JSON and go |
| **Copy Engine** | Python templates | Tone-aware, A/B-aware message generation — no LLM |
| **A/B Testing** | MD5 hash-based bucketing | Deterministic, reproducible user assignment |

**Zero external services.** Everything runs locally. Clone, install, run.

---

## Quick Start

### Prerequisites

- **Python 3.9+** — backend
- **Node.js 18+** — frontend

### One-command startup

```bash
git clone https://github.com/mmukh05/smart-notification-engine.git
cd smart-notification-engine
bash start.sh
```

The script clears ports, starts backend (:8000) and frontend (:3000), and verifies health.

### Manual startup

```bash
# Terminal 1 — Backend
cd backend && pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Terminal 2 — Frontend
cd frontend && npm install && npm run dev
```

**Open:** http://localhost:3000 | **API Docs:** http://localhost:8000/docs

---

## Architecture

```
┌──────────────────┐                     ┌────────────────────────────────────────┐
│  Landing Page    │   POST /evaluate    │            FastAPI Backend              │
│  + React App     │ ──────────────────▶ │                                        │
│  (Vite, :3000)   │ ◀────────────────── │  ┌───────────┐    ┌──────────────┐     │
└──────────────────┘    JSON response    │  │ Rule Engine│ →  │ Scoring Model│     │
                                         │  │  (4 rules) │    │ (3 signals)  │     │
                                         │  └───────────┘    └──────────────┘     │
                                         │         │                │              │
                                         │         ▼                ▼              │
                                         │  ┌──────────────────────────────┐       │
                                         │  │      A/B Test Layer          │       │
                                         │  │  (7 experiment presets)      │       │
                                         │  └──────────────────────────────┘       │
                                         │         │                               │
                                         │         ▼                               │
                                         │  ┌──────────────────────────────┐       │
                                         │  │ Channel Recommendation       │       │
                                         │  │ (Push vs SMS, per user)      │       │
                                         │  └──────────────────────────────┘       │
                                         │         │                               │
                                         │         ▼                               │
                                         │  ┌──────────────────────────────┐       │
                                         │  │ Decision + Smart Copy Engine │       │
                                         │  └──────────────────────────────┘       │
                                         └────────────────────────────────────────┘
```

**Decision Pipeline:** `Event → Rules → Scoring → A/B Test → Channel → Decision → Smart Copy`

---

## How the Decision Works

### Step 1 — Rule Engine (`rules.py`)

Four hard business rules — any one can block the notification:

| Rule | Logic | Example |
|------|-------|---------|
| **Quiet Hours** | Block 10 PM – 8 AM | "It's 11pm, don't disturb" |
| **Daily Cap** | Max 2 per day | "Already sent 2 today" |
| **Opt-Out** | Respect consent | "User opted out" |
| **Cooldown** | Min 2h between sends | "Last notif was 30min ago" |

### Step 2 — Scoring Engine (`scoring.py`)

Three signals scored 0–1 and combined:

```
Final Score = 0.4 × Engagement + 0.4 × Conversion − 0.2 × Fatigue
```

| Signal | Inputs | High = |
|--------|--------|--------|
| **Engagement** | Open rate + recency | User likely to interact |
| **Conversion** | Event importance | High-value notification |
| **Fatigue** | Notifs today + ignores | Over-notified |

**Score ≥ 0.50** and all rules pass → **SEND** | Otherwise → **SUPPRESS**

### Step 3 — A/B Test Layer (`ab_testing.py`)

Overrides threshold, tone, cap, cooldown, or channel per experiment group. Users are hash-bucketed deterministically (same user → same group, always).

### Step 4 — Channel Recommendation

Compares `push_open_rate` vs `sms_response_rate` per user:

| Higher Rate | Recommendation | Delivery Integration |
|-------------|---------------|---------------------|
| Push open rate | **Push** | APNs, FCM, OneSignal |
| SMS response rate | **SMS** | Twilio, Vonage, Sinch |

> This engine is a **decision layer** — it outputs SEND/SUPPRESS + recommended channel. You wire the SEND output to your delivery provider.

### Step 5 — Smart Copy Engine (`messages.py`)

- **4 tone modes:** friendly, urgent, personalized, minimal
- **A/B-aware:** different copy per experiment variant
- **User-aware:** adapts hooks based on engagement level
- **Dynamic events:** auto-generates copy for unknown event types

---

## Features

### Landing Page
- Interactive animated decision pipeline walkthrough
- 5-step clickable demo: Upload → Schema → Evaluate → Feedback → Segments
- A/B testing wizard demo (3 steps)
- Delivery channels section with integration guidance

### Evaluate Tab
- Pick any user + event → **SEND** or **SUPPRESS** with recommended channel
- Plain-English **"Why?"** narrative with exact scoring math
- Channel recommendation card (Push vs SMS with confidence %)
- Score breakdown bars (engagement, conversion, fatigue)
- Rule audit (pass/block per rule)
- A/B experiment assignments
- Notification copy preview
- **Feedback loop** — simulate opened/ignored/converted/opted-out → scores update live
- Decision history log

### User Segments Tab
- Auto-classification: **Power Users**, **Engaged**, **At Risk**, **Dormant**
- Per-user open rates + preferred channel badge (PUSH/SMS)

### A/B Experimentation Tab
3-step wizard with **7 preset strategies:**

| # | Strategy | What It Tests |
|---|----------|---------------|
| 1 | Send Aggressiveness | Lower score threshold |
| 2 | Frequency Cap | Allow more sends/day |
| 3 | Message Tone | Friendly vs urgent copy |
| 4 | Cooldown Period | Shorter time between sends |
| 5 | Personalization | Generic vs profile-aware copy |
| 6 | Send Timing | Preferred hour vs immediate |
| 7 | **Push vs SMS** | Always push vs best channel per user |

Results include: per-user outcomes with channel badges, send rates, channel split, winner declaration, and **ROI impact estimate**.

### Business Decision Matrix Tab
- Every user × every event in one grid
- Color-coded SEND/SUPPRESS with score + **via PUSH** / **via SMS**
- Summary KPIs + automated business insights

### Try Me Tab
- Step-by-step upload guide with field reference
- Upload CSV or JSON — auto-detects users vs events
- Full schema table with types, ranges, descriptions
- Sample formats (JSON + CSV) including channel fields
- Live data tables with Push Rate, SMS Rate, Best Channel columns
- One-click reset to demo data

---

## Project Structure

```
smart-notification-engine/
├── start.sh                # One-command startup (clears ports, starts both servers)
├── backend/
│   ├── main.py             # FastAPI app — all endpoints + A/B presets
│   ├── rules.py            # 4 business rules (quiet hours, cap, opt-out, cooldown)
│   ├── scoring.py          # Engagement + conversion − fatigue scoring
│   ├── ab_testing.py       # Hash-based deterministic A/B bucketing
│   ├── messages.py         # Smart copy engine (tone/A/B/user-aware templates)
│   ├── data.py             # Data layer + schema — CSV/JSON loader + defaults
│   ├── sample_users.csv    # 10 sample users with channel rates
│   ├── sample_events.csv   # 4 sample event types
│   └── requirements.txt    # fastapi, uvicorn, pydantic
├── frontend/
│   ├── src/
│   │   ├── App.jsx         # Dashboard UI (evaluate, segments, A/B, matrix, try-me)
│   │   ├── LandingPage.jsx # Animated landing page with interactive demos
│   │   ├── main.jsx        # React entry point
│   │   └── index.css       # Dark theme (CSS custom properties)
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── .gitignore
└── README.md
```

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | Health check |
| `GET` | `/users` | List all users with profile + channel data |
| `GET` | `/events` | List all event types |
| `GET` | `/experiments` | List active A/B experiments |
| `GET` | `/segments` | User segments with channel preferences |
| `GET` | `/ab-presets` | 7 experiment strategy presets |
| `GET` | `/schema` | Full data schema (types, ranges, descriptions) |
| `POST` | `/evaluate` | Evaluate user × event → decision + channel |
| `POST` | `/evaluate-all` | Batch: all users × all events |
| `POST` | `/compare-ab` | Run full A/B experiment simulation |
| `POST` | `/simulate-feedback` | Simulate user response → score changes |
| `POST` | `/what-if` | Evaluate with overridden user attributes |
| `POST` | `/upload-combined` | Upload users/events (CSV or JSON) |
| `POST` | `/reset-data` | Reset to built-in sample data |

```bash
# Quick test — Alice + refill_due
curl -X POST http://localhost:8000/evaluate \
  -H "Content-Type: application/json" \
  -d '{"user_id": "u1", "event_type": "refill_due"}'
```

Full interactive docs at **http://localhost:8000/docs** (Swagger UI).

---

## Bring Your Own Data

### Option 1 — Try Me tab (easiest)
Click **Try Me** in the sidebar → follow the step-by-step guide → upload CSV or JSON.

### Option 2 — Drop-in files
Replace `backend/sample_users.csv` and `backend/sample_events.csv` → restart.

### Option 3 — API upload
```bash
curl -X POST http://localhost:8000/upload-combined \
  -H "Content-Type: application/json" \
  -d '{"users": [...], "events": [...]}'
```

### User Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes | Unique identifier |
| `name` | string | Yes | Display name |
| `open_rate` | float | Yes | Notification open rate (0.0–1.0) |
| `last_active_days` | int | Yes | Days since last activity |
| `notifications_today` | int | Yes | Sends today |
| `ignored_recently` | int | Yes | Recent ignores |
| `opted_out` | bool | Yes | Opted out of notifications |
| `last_notification_hours_ago` | float | Yes | Hours since last send |
| `preferred_hour` | int | Yes | Preferred hour (0–23) |
| `push_open_rate` | float | No | Push open rate (defaults 0.5) |
| `sms_response_rate` | float | No | SMS response rate (defaults 0.5) |

### Event Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes | Unique identifier |
| `label` | string | Yes | Display name |
| `importance` | float | Yes | Business importance (0.0–1.0) |
| `description` | string | Yes | What the event represents |

---

## Delivery Channels

The engine recommends the channel but does not deliver. Integration paths:

| Channel | Providers | How |
|---------|-----------|-----|
| **Push** | APNs, FCM, OneSignal | Register device tokens → call provider API on SEND |
| **SMS** | Twilio, Vonage, Sinch | Store phone numbers → call aggregator API on SEND |

Scoring, rules, A/B testing, and copy generation work identically regardless of channel.

---

## Design Decisions

| Decision | Rationale |
|----------|-----------|
| In-memory data | No database = clone and run in 60 seconds |
| Single-file React | Easy to read, no component maze |
| Inline styles | Zero CSS deps, fully self-contained |
| Deterministic A/B | Hash-based = reproducible, testable |
| No AI/LLM deps | Fully explainable, runs offline, no API keys |
| Channel-agnostic | Decision layer only — plug in any provider |
| Python 3.9+ | Maximum compatibility |

---

## Built By

**Mohan Mukh** — [github.com/mmukh05](https://github.com/mmukh05)

---

## License

MIT — free to use, modify, and share.
