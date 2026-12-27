# AUDAMBAR — 3D Plot Explorer & Admin Portal

Interactive, geo-anchored **3D Plot Explorer** and separate **Admin Portal** for **Audambar (Survey No. 77, Mauje Maan, Taluka Mulshi, Pune)** — *Beyond Land. A Legacy.*

- **Location:** `HPCH+98W Man, Maharashtra` (`18.571058, 73.728303` gate center)
- **Survey Totals:** 84 plots · Gross `14,408.27 sq.m` + Road `3,075.73 sq.m` = Net `17,484 sq.m` (+ `150 sq.m` 18m road = **`17,634 sq.m`**)
- **Direct Inquiry:** `+91 72193 31137` (Call & WhatsApp buttons inside every plot detail card)

## Architecture

| Service | Port | Tech | Purpose |
| --- | --- | --- | --- |
| **3D Explorer + API** | `:8000` | FastAPI + SQLAlchemy + WebSockets + Three.js | Public interactive 3D plotting world with Night Mode default, dynamic ESRI satellite ground tiles, live plot updates & REST API |
| **Admin Portal** | `:8001` | Standalone FastAPI + HTML/CSS/JS | JWT-protected portal to manage Available / Sold / On Hold plots, rates, buyer notes, bulk updates, audit log & CSV export |
| **Database** | — | SQLite (dev) / PostgreSQL (prod) | Idempotently seeded with exact Survey No. 77 table & initial Sold highlights |

## Key Features

### 3D Plot Explorer (`http://localhost:8000`)
- **4 Lighting Modes:** **Night (default)**, Sunset (Golden Hour), Daylight, Dawn — with sky gradient shader, stars, moon/sun disc, lit apartment windows, warm street lamps & glowing plot borders.
- **Google-Maps-style Navigation:** Smooth zoom (4 m to 4.2 km), Orbit / Map Pan toggle, Zoom-to-cursor, Compass reset to North, and 8 Camera Presets (*Hero Night, Aerial Map, VTP & Region, Gate View, River View, Shri Datta Mandir, Road Walk, Top Survey*).
- **Exact Site & Surrounding Context:**
  - **Grand Entrance Gate** with Audambar branding, security cabin & boom barrier
  - **Shri Datta Mandir** at exact GPS (`18.5672683, 73.7296725`) with stepped plinth, shikhara, kalash & waving saffron flag
  - **Water Supply Well & Overhead Tank** near the river/temple end (Plots 41–42)
  - **20 ft (6.1 m) Concrete Road** (~434 m), **18.0 m Thakar Nagar Rd**, **24 m Mhalunge–Maan Rd**, **Time Square Bridge** & animated **Mula River**
  - **Solar Street Lights**, **Drainage Grates**, **Jogging/Walking Path**, **CCTV Security Poles**, **Drinking Water Pillars**, **Underground Electricity & Transformer Box**, and **Avenue Trees**
  - **VTP Monarque** luxury high-rise township with crane & high-level detail badge, plus photo-matched colorful surrounding apartments & under-construction RCC frames
  - World-anchored labels for **roads (with measurements)**, **Mula River**, **VTP Monarque**, and major Hinjawadi–Maan landmarks (*Blue Ridge 2.8 km, Wipro Circle 3.7 km, Shivaji Chowk 4 km, Bliss Intl. School 3 km, Orchid Hotel 5 km*, etc.)
- **Live Plot Interaction:** Hover shows Plot #, Net Area (`sq.m` / `sq.ft` / `Guntha`) & Status (**Red = Sold**, **Emerald = Available**, **Amber = On Hold**). Click opens full breakdown with direct **Call** & **WhatsApp** inquiry buttons.

### Admin Portal (`http://localhost:8001`)
- JWT login configured via `.env` (`ADMIN_USERNAME` / `ADMIN_PASSWORD`)
- Interactive Survey No. 77 vertical strip mini-map & searchable table
- One-click status cycling, full edit modal, bulk updates & rate updates
- Audit log of every change & formula-safe CSV export
- Changes broadcast instantaneously over WebSocket to every open 3D Explorer tab

## Local Quickstart

```bash
cp .env.example .env
# Edit .env to set strong JWT_SECRET and ADMIN_PASSWORD in production

# Using uv (recommended) or python -m venv
uv venv --python 3.12 .venv
uv pip install --python .venv/bin/python -e ".[dev]"

# Terminal 1 — Public API + 3D Plot Explorer (:8000)
.venv/bin/uvicorn backend.main:app --reload --port 8000

# Terminal 2 — Standalone Admin Portal (:8001)
.venv/bin/uvicorn backend.admin_app:app --reload --port 8001
```

## Production Docker Setup

```bash
cp .env.example .env
docker compose up --build -d
```

## Free Cloud Hosting (Render.com + Neon Free PostgreSQL)

A one-click Blueprint is included in `render.yaml` for hosting **both** sites free with automatic HTTPS, WebSockets, and auto-deploy on `git push`:

1. Create a free-forever PostgreSQL database at **Neon.tech** (or **Supabase**) and copy its `postgresql://...` connection string.
2. Sign in to **Render.com** with GitHub → **New → Blueprint** → select `MoldByte-System/audambar-3d-plotting`.
3. When prompted during setup, enter:
   - `DATABASE_URL` → your Neon/Supabase PostgreSQL URL (automatically converted to `postgresql+psycopg://`).
   - `ADMIN_PASSWORD` → choose a strong password for the Admin Portal.
4. Click **Apply**. Render deploys both live HTTPS URLs:
   - `https://audambar-explorer-api.onrender.com` (3D Plot Explorer + API + WebSockets)
   - `https://audambar-admin-portal.onrender.com` (Standalone Admin Portal)
   *(If Render assigns a slightly different suffix to either hostname, update `ADMIN_PORTAL_URL` / `PUBLIC_API_URL` in the dashboard to match.)*

> **Note:** Render's free tier spins down after ~15 minutes of inactivity and wakes in ~30 seconds on the next visit. To keep it permanently awake (optional), ping `/api/health` on a free uptime monitor.

## Verification & Quality Checks

```bash
.venv/bin/pytest -v
.venv/bin/ruff check backend tests
```

## Note on Survey Alignment & Distances
- The 4 corner GPS pins anchor the exact corridor centerline, bearing, and length (`~434 m`). Plot areas match the official Survey No. 77 area table (`17,634 sq.m`) down to `0.00 sq.m`.
- The water supply well is placed near the river/temple end (Plots 41–42) matching the survey sheet marker; its coordinates can be adjusted easily in `explorer/js/amenities.js`.
- Owner-provided distances (Blue Ridge, Wipro Circle, Shivaji Chowk, Bliss Intl. School, Orchid Hotel) are shown directly alongside approximate nearby landmark distances (Symbiosis SIIB, Ruby Hall Clinic, DMart, Expressway, Lifepoint Hospital, Balewadi High Street, Pune Metro Phase 3).
