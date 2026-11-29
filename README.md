<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:08101a,50:0f3d3e,100:3cc4b4&height=220&section=header&text=VayuKawach&fontSize=68&fontColor=ffffff&animation=fadeIn&fontAlignY=38&desc=Urban%20Air-Quality%20%26%20Family-Protection%20Assistant&descAlignY=58&descSize=20" />

<img src="https://readme-typing-svg.demolab.com/?lines=CPCB+7-Pollutant+AQI+Math+%F0%9F%93%8A;Open-Meteo+CAMS+%2B+Official+CPCB+%F0%9F%8C%AC%EF%B8%8F;Deterministic+Planner+%2B+Gemini+AI+%F0%9F%A4%96;HAVEN+Frosted-Glass+UI+%2B+PeakChart+%E2%9C%A8;80+Test+Suites+%E2%80%A2+309+Tests+Passing+%E2%9C%85&font=Fira+Code&center=true&width=680&height=45&color=3cc4b4&vCenter=true&size=21" />

<br/>

[![CI](https://github.com/shaktisingh5580/vayukawach/actions/workflows/ci.yml/badge.svg)](https://github.com/shaktisingh5580/vayukawach/actions/workflows/ci.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](tsconfig.json)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](package.json)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](src/index.css)
[![Tests](https://img.shields.io/badge/tests-380_passing-10b981?style=for-the-badge)](#testing--verification)

[![Stars](https://img.shields.io/github/stars/shaktisingh5580/vayukawach?style=social)](https://github.com/shaktisingh5580/vayukawach/stargazers)
[![Forks](https://img.shields.io/github/forks/shaktisingh5580/vayukawach?style=social)](https://github.com/shaktisingh5580/vayukawach/network/members)
[![Last Commit](https://img.shields.io/github/last-commit/shaktisingh5580/vayukawach?style=flat-square)](https://github.com/shaktisingh5580/vayukawach/commits)

**📦 Repository:** [github.com/shaktisingh5580/vayukawach](https://github.com/shaktisingh5580/vayukawach)

[![Live Demo](https://img.shields.io/badge/🌐_Live_Demo-vayukawach.vercel.app-10b981?style=for-the-badge)](https://vayukawach.vercel.app/)

**🚀 Live App:** [vayukawach.vercel.app](https://vayukawach.vercel.app/)

</div>

---

## 💡 Why VayuKawach Exists

Most air-quality apps show a single number and stop. Most "AI assistants" invent the number. **VayuKawach** helps households in smog-prone cities decide what to do today — when to ventilate, how to commute, how to protect children and older adults, and what actually helps indoors — built around three non-negotiable commitments:

1. **Real data or an honest gap.** No demo readings or synthetic numbers are ever substituted for a failed provider.
2. **Provenance is part of the UI.** Model estimates (Open-Meteo CAMS) and official station observations (CPCB via `data.gov.in`) live in separate cards with separate numbers and explicit labels.
3. **The AI never does the maths.** AQI sub-indices, sliding forecast windows, transport CO₂e savings, exposure proxies, and CADR sizing are computed in deterministic, unit-tested TypeScript. Gemini (`gemini-3.5-flash-lite`) only writes bounded explanations around those verified numbers.

---

## 🏗️ System Architecture & Data Flow

```mermaid
flowchart LR
    subgraph Client["Browser (React 19 + TypeScript + Vite 8 + Tailwind v4)"]
        UI["HAVEN Frosted-Glass UI<br/>Collapsible Icon-Rail + 8 Routes + PeakChart"]
        CTX["AppContext (localStorage vayu.*.v1, Zod-validated)"]
        HOOK["useAirQuality (fetch, TTL cache, stale handling)"]
        MATH["Pure Maths (utils/aqi.ts, impact.ts, indoorImpact.ts, share.ts)"]
        UI <--> CTX
        UI <--> HOOK
        HOOK --> MATH
    end

    subgraph Providers["Public Model & Geocoding"]
        OM_AQ["Open-Meteo Air Quality (CAMS)"]
        OM_WX["Open-Meteo Weather"]
        OM_GEO["Open-Meteo Geocoding"]
    end

    subgraph Serverless["Vercel Serverless Functions (Node.js · bom1 Mumbai)"]
        API_AQI["/api/aqi · data.gov.in CPCB Adapter"]
        API_CHAT["/api/chat · Zod → Gemini → Deterministic Fallback"]
        API_PLAN["/api/plan · Zod Enum Sections → Gemini → Fallback"]
        API_HEALTH["/api/health · Safe Config Flags Only"]
    end

    HOOK -->|HTTPS| OM_AQ
    HOOK -->|HTTPS| OM_WX
    UI -->|City Search| OM_GEO
    HOOK -->|Best-effort Official| API_AQI
    UI -->|Context Snapshot| API_CHAT
    UI -->|Plan Snapshot| API_PLAN
```

### Bounded GenAI Request Lifecycle

```mermaid
sequenceDiagram
    autonumber
    participant U as Household User
    participant FE as React Client
    participant API as Vercel Serverless (/api/chat or /api/plan)
    participant RL as Rate Limiter (Upstash Redis / In-Memory)
    participant AI as Gemini (gemini-3.5-flash-lite)

    U->>FE: Ask question or request AI daily brief
    FE->>API: POST JSON (location, AQI snapshot, profile, prompt)
    API->>API: Validate request with Zod .strict() schema
    API->>RL: Check fixed-window rate limit (20/min chat, 10/min plan)
    API->>AI: Send bounded context + untrusted user input block
    alt Gemini responds within 18s deadline (max 1 retry on 503)
        AI-->>API: Structured JSON response
        API->>API: Validate response + deterministic safety filter (aiOutput.ts)
        API-->>FE: 200 OK (source: "gemini")
    else Gemini unavailable, unconfigured, or invalid output
        API-->>FE: Deterministic intent/template fallback (source: "unavailable" / "fallback")
    end
```

---

## ✨ What VayuKawach Does

| Area | Behaviour & Key Design |
| --- | --- |
| **Onboarding** | Four-step modal (location, household, routine, plain-language review). Every field is optional; sensible defaults apply and are stored locally only (`vayu.*.v1`). |
| **Home Overview (`/`)** | Priority action hero, day's three decision points, three tickable actions, household reasoning, estimated AQI / dominant pollutant / weather cards, and dual **PeakChart** 24-hour forecast cards (`Peak estimated AQI` & `Peak PM2.5`). |
| **Live Air & Forecast (`/air-quality`)** | Separate Model AQI card and Official CPCB Station card, full 7-pollutant table with sub-indices and CPCB averaging periods, dual **PeakChart** cards, and an accessible `<details>` hourly data table. |
| **Today's Plan (`/planner`)** | Deterministic, profile-aware actions across morning, commute, outdoor, indoor, school, elderly, evening, and night — each with why/when/who/effort/cost/benefit/limitations/sources, progress checklist, and optional Gemini daily brief. |
| **Indoor Air Guide (`/indoor-air`)** | Source-control-first guidance filtered by budget, interactive room configurator with CADR sizing (`volume × target ACH`), and explicit safety rules (no ozone generators, no unsafe DIY filters, no blind window opening). |
| **Action Impact (`/impact`)** | Transport CO₂e savings vs. solo car (`vayu-planning-2026.1`, ±20% range), outdoor exposure-time proxy (`PM2.5 × hours`), indoor intervention comparison, and sustainable transport/household/community alternatives. |
| **Family Care (`/family`)** | Tailored guidance for children, older adults, outdoor workers, respiratory and cardiovascular sensitivities, mask selection, and a privacy-safe **"Pass this on"** copyable text summary (excludes household composition). |
| **Ask VayuKawach AI (`/advisor`)** | Context-aware conversational assistant grounded in current location, AQI, forecast windows, and household profile, with deterministic intent-based fallback and explicit source labels. |
| **Preferences & Privacy (`/settings`)** | Edit household/location, inspect provider health (`/api/health`), restart onboarding, reset profile, or wipe all local storage. |

### UI & Design System

- **HAVEN Spatial Frosted-Glass Theme:** Built with Tailwind CSS v4 and modular CSS (`src/styles/tokens.css`, `base.css`, `layout.css`, `components.css`, `modals.css`, and per-page stylesheets under `src/styles/pages/`) featuring frosted-glass surfaces and mint/teal/lime accents (`#e3fbb0`, `#7ee8d0`, `#3cc4b4`).
- **Collapsible Icon-Rail Sidebar:** `AppShell` collapses into a slim icon rail on desktop and expands on click, with a full accessible off-canvas drawer and focus management on mobile viewports (`>= 320 px`).
- **Custom Canvas `PeakChart`:** `src/components/ui/peak-chart.tsx` renders smooth spline curves with ambient glow shaders and interactive hover/focus scrubbers for both AQI and PM2.5 24-hour forecasts.

---

## 🛠️ Tech Stack

<div align="center">

![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript_5.9-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite_8-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3E67B1?style=for-the-badge&logo=zod&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Gemini_3.5_Flash_Lite-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright_+_axe--core-2EAD33?style=for-the-badge&logo=playwright&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel_bom1-000000?style=for-the-badge&logo=vercel&logoColor=white)

</div>

---

## 🚀 Quick Start

```bash
git clone https://github.com/shaktisingh5580/vayukawach.git
cd vayukawach
npm install
npm run dev          # http://localhost:5173
```

> `npm run dev` serves the React frontend. Serverless routes (`/api/*`) run under `vercel dev` or on Vercel; when `/api/*` is absent, the UI displays explicit `"unavailable"` states and continues operating with Open-Meteo model data and deterministic planning/chat.

### Environment Variables (All Optional)

Copy `.env.example` to `.env` for local serverless development. No key is required for the core app to run.

| Variable | Enables |
| --- | --- |
| `GEMINI_API_KEY` | AI chat (`/api/chat`) and AI daily brief (`/api/plan`) via `@google/genai` |
| `GEMINI_MODEL` | Override default model (`gemini-3.5-flash-lite`) |
| `DATA_GOV_IN_API_KEY` | Official CPCB station observations via `data.gov.in` (`/api/aqi`) |
| `DATA_GOV_IN_RESOURCE_ID` | `data.gov.in` resource ID (defaults to `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69`) |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Optional shared fixed-window API rate limits (falls back to bounded per-instance limits) |

---

## 📁 Project Structure

<details>
<summary>Click to expand full repository layout</summary>

```text
vayukawach/
├── .github/workflows/ci.yml        # Typecheck, oxlint, Vitest coverage, production build
├── api/                            # Vercel Node.js serverless functions (bom1 region)
│   ├── _lib/                       # Shared adapter, rateLimit, aiOutput, response helpers
│   ├── aqi.ts (+ aqi.test.ts)      # Best-effort data.gov.in official CPCB station adapter
│   ├── chat.ts (+ chat.test.ts)    # Bounded Gemini chat + deterministic fallback
│   ├── plan.ts (+ plan.test.ts)    # Bounded Gemini daily brief + Zod enum sections
│   └── health.ts (+ health.test.ts)# Safe provider configuration flags (never secrets)
├── docs/                           # Architecture, AI design, methodology, security, testing
├── e2e/                            # Playwright + @axe-core/playwright end-to-end specs
├── scripts/                        # Provider health & verification scripts
├── src/
│   ├── components/
│   │   ├── dashboard/              # Dashboard hero, moment cards, checklist widgets
│   │   ├── impact/                 # Transport, Exposure, Indoor & Alternatives panels
│   │   ├── planner/                # Planner cards, category filters, AI brief card
│   │   ├── ui/                     # PeakChart canvas component & math/layer/draw helpers
│   │   └── *.tsx                   # AppShell, AqiGauge, DataProvenance, Modal, etc.
│   ├── constants/                  # CPCB breakpoints, profile options, alternatives
│   ├── context/                    # AppContext & localStorage state persistence
│   ├── hooks/                      # useAirQuality hook (caching, stale handling)
│   ├── pages/                      # 8 lazy-loaded routes + NotFound
│   ├── services/                   # Open-Meteo, geocoding, official, planner & chat services
│   ├── styles/                     # Modular CSS tokens, base, layout, components, pages/*
│   ├── types/                      # Domain TypeScript types
│   └── utils/                      # CPCB AQI math, impact math, CADR, share summary, date
├── vercel.json                     # bom1 region pin, CSP & security headers, SPA rewrites
└── vitest.config.ts                # v8 coverage configuration & enforced thresholds
```

</details>

---

## 🔌 API Endpoints

| Endpoint | Method | Purpose | Rate Limit |
| --- | --- | --- | --- |
| `/api/aqi` | `GET` | Fetches and normalises official CPCB station concentrations from `data.gov.in` (never synthesises AQI) | `60 / min` |
| `/api/chat` | `POST` | Sends bounded context + untrusted user message to Gemini; returns structured reply or deterministic fallback | `20 / min` |
| `/api/plan` | `POST` | Generates enum-validated AI daily brief sections from the displayed deterministic plan snapshot | `10 / min` |
| `/api/health` | `GET` | Returns boolean configuration flags (`geminiConfigured`, `officialProviderConfigured`) without secrets | Unauthenticated status |

---

## 🧪 Testing & Verification

Unit and integration tests cover core domain logic, services, components, pages and API handlers. Strict lint checks and module-size limits guard all production TypeScript.

```bash
npm run typecheck       # tsc -b (app + node + api projects)
npm run lint            # oxlint (warnings fail)
npm run lint:quality    # six strict production lint rules plus module-size limit
npm run test:coverage   # Vitest + v8 coverage thresholds
npm run build           # Production Vite bundle check
npm run check:providers # Probe Gemini + data.gov.in directly with .env keys
```

### Verified Local Results

| Check | Result |
| --- | --- |
| `npm run typecheck` | **PASS** (`tsc -b`, 0 errors) |
| `npm run lint` | **PASS** (zero standard lint warnings or errors) |
| `npm run test:coverage` | **PASS** (**87 test files**, **380 tests passed**) |
| `v8` Coverage (`vitest.config.ts` scope) | **90.55% Statements** · **81.75% Branches** · **86.44% Functions** · **93.09% Lines** (thresholds: 90/80/85/92) |
| `npm run lint:quality` | **PASS** (zero strict warnings in production; all modules at most 200 lines) |
| `npm run build` | **PASS** (`vite build` production bundle) |
| Playwright E2E (`e2e/app.spec.ts`) | **PASS** (10 browser tests, including 8 routes with no serious or critical axe violations; synthetic provider fixtures) |

---

## 🔒 Security, Privacy & Accessibility

| Pillar | Controls Implemented |
| --- | --- |
| **API & Secret Safety** | Gemini & `data.gov.in` keys live strictly in `process.env` on Vercel (`bom1` Mumbai region); never bundled to the browser. |
| **Input & Output Hardening** | Zod `.strict()` validation on all `/api/*` payloads, prompt injection boundary blocks, deterministic output sanitizer (`api/_lib/aiOutput.ts`), zero `eval()` / `dangerouslySetInnerHTML` / `any`. |
| **Headers & CSP** | Configured in `vercel.json`: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`, `Permissions-Policy` (`geolocation=(self)` only; camera/mic disabled), and strict `Content-Security-Policy`. |
| **Local-First Privacy** | Household counts, preferences, and ~1 km rounded coordinates stay in `localStorage` (`vayu.*.v1`). No analytics, cookies, names, exact GPS, or medical records. |
| **Accessibility** | Skip link, semantic landmarks, single `<h1>` per page, `<dialog>` modals, `:focus-visible` rings, `aria-live` status regions, `<details>` hourly data tables alongside `PeakChart`, and `prefers-reduced-motion`. |

---

## ⚠️ Known Limitations

- **Official CPCB data requires a personal `data.gov.in` key.** The default CPCB real-time resource publishes station concentrations without an AQI field, so the official card displays concentrations and never invents an official index.
- **CO unit ambiguity upstream.** `data.gov.in` does not document CO's unit consistently, so VayuKawach renders it `"as published"` rather than asserting mg/m³ or µg/m³.
- **Model AQI is an estimate.** Instantaneous Open-Meteo CAMS concentrations are not official CPCB 24-hour/8-hour rolling averages and are always labelled as estimated CPCB-style model AQI.
- **No indoor sensor input.** Indoor guidance provides source control and CADR sizing rather than predicting indoor pollutant concentrations.

---

## 📚 Documentation

- [`AGENTS.md`](AGENTS.md) — Engineering standards, CPCB methodology & AI contracts
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — State flow, component structure & rendering
- [`docs/DATA_METHODOLOGY.md`](docs/DATA_METHODOLOGY.md) — CPCB 7-pollutant breakpoints, providers & provenance
- [`docs/AI_DESIGN.md`](docs/AI_DESIGN.md) — Prompts, Zod contracts, validation & deterministic fallbacks
- [`docs/SECURITY.md`](docs/SECURITY.md) — Threat model, controls & audit findings
- [`docs/TESTING.md`](docs/TESTING.md) — Test strategy, coverage thresholds & E2E setup
- [`docs/DEMO_GUIDE.md`](docs/DEMO_GUIDE.md) — End-to-end walkthrough

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:08101a,50:0f3d3e,100:3cc4b4&height=120&section=footer" />

</div>

See [maintainability notes](docs/CODE_QUALITY_REPORT.md) for the verification results, architecture decisions and remaining limits.
