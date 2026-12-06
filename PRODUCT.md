# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Stack

Expo + React Native (TypeScript, `blank-typescript` template), with EAS Build for shareable Android preview `.apk` distribution.

## Users

- **Primary — Content Collectors & Learners:** People who regularly save Instagram Reels (recipes, coding tips, workouts, design ideas, travel spots) and struggle to find or revisit them later inside Instagram's unorganized Saved tab.
- **Initial Beta Group:** The developer and friends testing on physical Android devices and submitting feedback via Google Forms.

## Product Purpose

ReelVault turns passive Instagram Reel saving into an organized, searchable, and revisit-ready personal library—so high-value Reels do not vanish into a "saved content graveyard."

## Positioning

Unlike Instagram's native Saved folder (flat grid, no private notes, no status tracking, no active reminders), ReelVault separates **what** a Reel is about (**Categories**) from **why** you saved it (**Collections**), supports private personal **Notes**, tracks watch status (`TO_WATCH` → `WATCHED` → `COMPLETED` / `ARCHIVED`), and proactively surfaces forgotten Reels via a rule-based **Rediscovery Engine**.

## Operating Context

- Used one-handed on Android phones—often while browsing Instagram late at night or on mobile data.
- Reels are ingested via pasted URLs in-app or via Android's system **Share ➔ ReelVault** target directly from the Instagram app.
- Playback opens the original Instagram Reel rather than downloading or re-hosting creator video files.
- Powered by the existing ReelVault REST API (`/api/v1`) with JWT + Refresh Token Rotation, PostgreSQL, and Redis/BullMQ push notifications.

## Capabilities and Constraints

- **Included in V1 Beta:**
  - Email/password Registration & Login (`POST /api/v1/auth/*`) with secure on-device token persistence (`expo-secure-store`).
  - Rediscovery Home screen (`Watch again` 3×2 grid + `Recently saved`) and dedicated vertical in-app `Feed` tab (`GET /api/v1/rediscovery/feed?mode=infinite`) with explicit interaction logging (`OPENED`, `COMPLETED`, `DISMISSED`).
  - Saved Reels Library (`GET /api/v1/reels`) with Category and Status filtering + all-in-one Save Reel modal (URL, caption, suggested/custom Categories, Collections, and initial Note).
  - Reel Detail view with Status updates, Category/Collection tagging, private Notes (`GET/POST /reels/:id/notes`, `PATCH/DELETE /notes/:id`), and "Open in Instagram".
  - Collections management (`GET/POST/PATCH/DELETE /collections`).
  - User Preferences & Android Push Notification device registration (`/api/v1/preferences`, `/api/v1/devices`).
  - Android Share Intent integration in preview/EAS builds.
- **Deferred (Not in Initial Beta):**
  - Full-text keyword search (`?q=`), bulk Instagram ZIP import (`/imports`), and V2 AI/RAG semantic search (`docs/v2_future_decisions.md`).
- **Media Constraint:** Public Reels attempt a lightweight 2.5s OpenGraph/embed preview fetch (`thumbnailUrl` + fallback `caption`) on save without scraping private APIs. When Instagram blocks previews, a Reel is private, or CDN URLs expire, `ReelTile` renders cleanly using a **category-colored tile + Reel icon** fallback rather than broken image placeholders.

## Brand Commitments

- **Visual Direction Reference:** Inspired by **YouTube Music** on Android (dark OLED surfaces, ambient header glow, crisp high-contrast typography, 3×2 "Watch Again" poster grid, scannable media rows), adapted to Material Design 3 conventions.

## Evidence on Hand

- Full backend REST API and OpenAPI 3.1.0 specification (`docs/api/openapi.yaml`).
- Architecture and API decision logs (`docs/project_decisions.md`, `docs/api/API-decisions.md`).
- Working Android-first Expo TypeScript MVP in `mobile/` (`Home`, `Feed`, `Library`, `Collections`, `Settings`, `ReelDetail`, `CollectionDetail`, Auth).

## Product Principles

1. **Fast Capture, Zero Friction:** Saving a Reel from a share or pasted link must take one quick confirmation.
2. **Clarity Over Clutter:** Keep Categories (topics) and Collections (purposes) distinct and immediately understandable.
3. **Android-Native Discipline:** Honor the system Back gesture, edge-to-edge safe areas, and `48×48dp` touch targets.
4. **Honest Fallbacks:** Missing thumbnails or offline errors must degrade gracefully with clear recovery actions.
5. **Respect User Attention:** Rediscovery nudges and push notifications remain opt-in and dismissible.

## Accessibility & Inclusion

- Follow Android Material Design 3 minimum `48×48dp` touch targets with at least `8dp` spacing.
- Respect Android system font scaling (`sp`-based React Native text scaling) and ensure WCAG-readable contrast on dark surfaces.
