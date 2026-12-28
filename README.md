# ReelVault

Save, organize, and actually revisit forgotten Instagram Reels.

ReelVault is an Android-first mobile app and self-hosted backend built to turn Instagram's write-only "Saved" tab into a structured personal library with private context, priority rediscovery, per-Reel reminders, and scheduled push alerts.

> **Live Backend Health:** [`https://reelvault-api.duckdns.org/health`](https://reelvault-api.duckdns.org/health) (AWS EC2 + Docker Compose + Caddy Auto-HTTPS)  
> **Mobile Distribution:** Standalone Android `.apk` via Expo Application Services (`eas.json` preview profile)

---

## Why ReelVault?

Saving 20+ Reels a week for recipes, coding tips, workouts, or travel ideas usually turns into a digital graveyard because Instagram gives you no way to record *why* you saved a Reel or schedule when to revisit it.

ReelVault separates **what a Reel is about** (**Categories**) from **why/when you need it** (**Collections** + **Private Notes**), then actively resurfaces forgotten saves via a rule-based **Rediscovery Engine**.

---

## Core Features

### Android Mobile App (`mobile/` — React Native, Expo, TypeScript)
- **Instagram Share-to-App (`Share -> ReelVault`):** Registers an Android `text/*` `SEND` intent filter (`expo-share-intent`) to capture shared Reel URLs directly into a prefilled save sheet.
- **Vertical Priority Feed (`FeedScreen`):** Full-screen snapping vertical Reel player powered by official Instagram `/embed/` WebViews with viewability + screen-focus lifecycle mounting so only active embeds stay live.
- **Home & Library (`HomeScreen`, `LibraryScreen`, `CollectionsScreen`):** YouTube Music-inspired OLED dark UI (`#030303` canvas, `#141414` elevated surfaces) featuring a "Watch Again" rediscovery grid, status filters (`To Watch`, `Watched`, `Completed`, `Archived`), custom Collections, and instant caption/category/note editing (`ReelDetailScreen`).
- **Offline Per-Reel Reminders (`ReminderSection`):** Schedule local Android `DATE` notification triggers (`In 1 hour`, `Tonight 8 PM`, `Tomorrow 9 AM`, or a custom date/time picker) that work offline and deep-link straight to that Reel on tap.
- **Encrypted Auth + Single-Flight Refresh:** Stores JWT access/refresh tokens in Android Keystore (`expo-secure-store`) with automatic `401` single-flight refresh rotation.

### Backend API & Worker (`backend/` — Node.js, Express, TypeScript, PostgreSQL, Redis)
- **Contract-First API:** Designed in a **2,165-line OpenAPI 3.1.0 specification** (`docs/api/openapi.yaml`) before implementing 9 backend modules across 13 PostgreSQL/Prisma models.
- **Idempotent Reel Ingestion & Metadata Preview:** Canonicalizes Instagram URLs (`/reel/`, `/reels/`, `/p/`), strips tracking query params (`utm_*`, `igsh`), handles concurrent duplicate saves via compound unique constraints (`userId + normalizedUrl`), and runs a `2.5s` fail-open OpenGraph preview fetch.
- **Rediscovery Engine:** Scores eligible Reels (`TO_WATCH +50`, `WATCHED +20`, weekly age boost up to `+52`, minus dismissal penalties), suppresses repeats with interaction-specific cooldowns (`30d` opened/completed, `14d` impression, `7d` dismissed, `3d` skipped), and supports both `strict` notification selection and `infinite` paginated in-app fallback tiers.
- **Hourly Background Push Pipeline (BullMQ + Redis):** Runs an hourly UTC cron sweep (`0 * * * *`) with deterministic `jobId` deduplication, exponential backoff retries, `100`-message Expo Push API v2 batching, automatic pruning of stale `DeviceNotRegistered` tokens, and graceful `SIGINT`/`SIGTERM` worker shutdown.

---

## System Architecture

```mermaid
flowchart LR
    IG["Instagram Share Sheet\n(ACTION_SEND text/*)"] --> App["ReelVault Android APK\n(Expo RN + Single-Flight 401\n+ Local Reminders)"]
    App -->|HTTPS / REST JSON| Caddy["Caddy 2 Reverse Proxy\n(Auto Let's Encrypt TLS :443)"]
    Caddy --> API["Express API + BullMQ Worker\n(Non-root node:22-slim :5000)"]
    API --> PG[("PostgreSQL 18\n(13 Prisma Models)")]
    API --> Redis[("Redis 8\n(AOF + Password Auth)")]
    API -->|"100-msg batches"| Expo["Expo Push API v2 -> FCM"]
    Expo --> App
```

On AWS EC2 (`908 MiB` RAM + `2 GB` swap), the live 4-container runtime stack (`caddy`, `api`, `postgres`, `redis`) uses **`~150 MiB` total RAM** (`docker stats`), with a `migrate` init container running `prisma migrate deploy` before `api` boots.

---

## Key Engineering Decisions & Bugs Solved

| Challenge | Solution |
| --- | --- |
| **Concurrent `401` Race Under Refresh Token Rotation** | Parallel screen requests expiring at the same instant would trigger multiple refresh calls and trip token-reuse revocation. Added a shared `refreshInFlight` promise lock in `mobile/src/services/apiClient.ts` so concurrent `401`s await one `/auth/refresh` rotation and replay cleanly. |
| **Multi-Tenant IDOR Prevention Without Redundant Columns** | Enforced tenant boundaries at the database/repository layer using composite ownership keys (`[reelId, userId]`) and relational `reel: { userId }` filters on `Note` queries rather than denormalizing `userId`. |
| **Android Resume Crash on Notification Tap** | Navigating synchronously inside `react-native-screens` while Android was mid-resume caused a silent native crash. Gated deep-linking in `RootNavigator.tsx` on `AppState === "active"` plus a frame/settle delay, and dropped `clearLastNotificationResponse()` in favor of JS response-key deduplication. |
| **Unreliable Third-Party Embeds & Expiring Thumbnails** | Isolated Instagram `/embed/` chrome inside `FeedReelCard`, bounded metadata scraping with a `2.5s` `AbortController` timeout, and added deterministic category-colored fallback tiles (`ReelTile.tsx`) on `onError`. |
| **PaaS Idle Sleep Breaking Cron Workers** | Free PaaS hosts sleep when idle, stalling BullMQ's hourly cron. Containerized the stack with a multi-stage `Dockerfile`, private Docker bridge networking, and automatic Caddy TLS for self-hosted VPS deployment. |

---

## Tech Stack

- **Mobile:** React Native `0.88`, Expo SDK `58`, TypeScript, React Navigation (`native-stack`, `bottom-tabs`), `expo-secure-store`, `expo-notifications`, `expo-share-intent`, `@react-native-community/datetimepicker`, `react-native-webview`, `expo-linear-gradient`
- **Backend:** Node.js `22`, Express `5`, TypeScript, Prisma `7` (`@prisma/adapter-pg`), Zod `4`, Argon2 (`@node-rs/argon2`), `jose` (JWT), `helmet`
- **Data & Queues:** PostgreSQL `18`, Redis `8`, `ioredis`, BullMQ `6`
- **Infrastructure & Docs:** Docker, Docker Compose, Caddy `2`, AWS EC2 (Ubuntu 24.04 + UFW + DuckDNS), EAS Build, OpenAPI `3.1.0`, Vitest

---

## Repository Structure

```text
reel_vault/
├── backend/
│   ├── prisma/                 # schema.prisma (13 models) + SQL migrations
│   ├── src/
│   │   ├── config/             # Redis & BullMQ connection parsing
│   │   ├── database/           # PrismaPg adapter singleton
│   │   ├── middleware/         # Auth guard & uniform error middleware
│   │   ├── modules/            # auth, users, reels, categories, collections,
│   │   │                       # notes, preferences, rediscovery, devices
│   │   ├── queues/             # BullMQ rediscovery-notifications scheduler
│   │   └── workers/            # Hourly sweep worker + Expo Push v2 client
│   ├── Caddyfile               # Auto-HTTPS reverse proxy config
│   ├── Dockerfile              # Multi-stage: deps -> builder -> migrator -> runner
│   ├── docker-compose.yml      # Local dev Postgres 18 + Redis 8
│   └── docker-compose.prod.yml # 5-container private bridge production stack
├── mobile/
│   ├── src/
│   │   ├── components/         # FeedReelCard, SaveReelModal, ReminderSection, ReelTile...
│   │   ├── features/           # Auth, Reels, Collections, Notes, Preferences, Rediscovery APIs
│   │   ├── navigation/         # RootNavigator, MainTabs, navigationRef (deep linking)
│   │   ├── screens/            # 9 screens (Home, Feed, Library, Collections, Detail, Settings...)
│   │   ├── services/           # apiClient (single-flight 401), tokenStorage, notifications, shareIntent
│   │   └── theme/tokens.ts     # Centralized OLED dark tokens + 48dp MD3 touch targets
│   ├── app.json                # Expo plugins (notifications, share-intent, datetimepicker, secure-store)
│   └── eas.json                # development / preview (.apk) / production (.aab) profiles
├── docs/
│   ├── api/openapi.yaml        # 2,165-line OpenAPI 3.1.0 contract
│   ├── api/API-decisions.md    # REST, auth & database architectural decisions
│   ├── beta_distribution_guide.md
│   ├── devops_self_hosting_guide.md
│   ├── project_decisions.md    # Full engineering log
│   └── topics.md               # Curated engineering study guide
├── PRODUCT.md                  # Product scope & MVP boundaries
└── DESIGN.md                   # Visual design system rules
```

---

## Quick Start (Local Development)

### 1. Backend API & Databases
```bash
cd backend
cp .env.example .env
# Edit .env with your JWT_SECRET (32+ chars)

docker compose up -d
npm install
npx prisma migrate deploy
npm run dev
```
Verify the server is up at `http://localhost:5000/health`.

### 2. Mobile App (Expo Go)
```bash
cd mobile
cp .env.example .env
# Set EXPO_PUBLIC_API_URL=http://<YOUR_LAN_IP>:5000/api/v1 (or http://10.0.2.2:5000/api/v1 for Android Emulator)

npm install
npx expo start
```
*(Note: Local per-Reel reminders work in Expo Go, while Android Share-to-App (`Share -> ReelVault`), remote push token registration, and notification tap deep-linking require a standalone `.apk` built via `eas.json`.)*

---

## Self-Hosted Production Deployment & Beta Builds

- **Production Docker + AWS EC2 + Caddy Auto-HTTPS:** Follow [docs/devops_self_hosting_guide.md](docs/devops_self_hosting_guide.md) to boot the 5-container `docker-compose.prod.yml` stack on Ubuntu with `ufw` hardening, DuckDNS, automatic TLS certificates, and nightly `pg_dump` backups.
- **Building & Distributing the Android `.apk`:** Follow [docs/beta_distribution_guide.md](docs/beta_distribution_guide.md) for EAS preview builds (`npx eas-cli build --platform android --profile preview`) and the beta feedback checklist.

---

## Documentation

- [OpenAPI 3.1.0 Specification](docs/api/openapi.yaml)
- [API & Database Architecture Decisions](docs/api/API-decisions.md)
- [Project Engineering Log](docs/project_decisions.md)
- [Product Specification](PRODUCT.md) & [Design System](DESIGN.md)
- [Technical Topics Roadmap](topics.md)
