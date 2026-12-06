# ReelVault Android Beta Distribution & Testing Guide

This guide explains how to build a standalone Android `.apk`, connect it to your backend over HTTPS, install it on your phone and friends' phones, and collect structured beta feedback.

---

## 1. Pick a Backend URL (`https://` Required for APK)

In Expo Go, your phone could reach your laptop over plain `http://192.168.x.x:5000`.
Inside a **standalone Android APK**, Android blocks plain `http://` connections by default—so your APK needs an **`https://`** backend URL.

Choose one of two options before building:

### Option A — Quick Free Tunnel (Best for Solo Testing Today)
Keep Postgres, Redis, and `npm run dev` running on your laptop and expose port `5000` over HTTPS using **Cloudflare Quick Tunnel** (free, no account needed):

```powershell
cloudflared tunnel --url http://localhost:5000
```

Copy the generated HTTPS URL (e.g., `https://random-words.trycloudflare.com`) and append `/api/v1`:
`https://random-words.trycloudflare.com/api/v1`

*(Note: A Quick Tunnel URL stays alive only while your laptop is awake and `cloudflared` is running. For friends or background hourly push alerts, use Option B below.)*

### Option B — Free-Tier Cloud Hosting (Best for Friends + Background Push)
Host the backend 24/7 so your friends can use ReelVault anytime and hourly Rediscovery push notifications fire automatically:
- **PostgreSQL:** Neon or Supabase (free tier) — copy `DATABASE_URL` and run `npx prisma migrate deploy`.
- **Redis (for BullMQ hourly push alerts):** Upstash Redis (free tier) — copy `REDIS_URL`.
- **Express + BullMQ Worker (`backend/`):** Render or Railway — deploy `backend/` (`npm run build` then `npm start`) with env vars `DATABASE_URL`, `REDIS_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGIN=*`.

---

## 2. Build the Android `.apk` with EAS Build

`mobile/eas.json` is already configured with a `"preview"` profile that builds an installable Android `.apk` (no Google Play account required).

1. **Create a free Expo account** at https://expo.dev if you don't have one yet.
2. **Log in and link the project** inside `mobile/`:
   ```powershell
   cd e:\reel_vault\mobile
   npx eas-cli login
   npx eas-cli init
   ```
   *(Say **Yes** when asked to add `extra.eas.projectId` into `app.json`—that also unlocks Expo Push Token generation for `POST /api/v1/devices`!)*
3. **Set your HTTPS backend URL for EAS cloud builds** (because `.env` is gitignored):
   ```powershell
   npx eas-cli env:create --environment preview --name EXPO_PUBLIC_API_URL --value "https://YOUR-BACKEND-DOMAIN/api/v1" --visibility plaintext
   ```
4. **Build the `.apk`:**
   ```powershell
   npx eas-cli build --platform android --profile preview
   ```
5. When the build finishes (~10–15 min), EAS gives you a **QR code and direct `.apk` download link**. Send that link to your phone and your beta testers (enable *"Install unknown apps"* when Android prompts).

---

## 3. Beta Smoke-Test Checklist (On the Installed APK)

Verify these native features that couldn't run inside Expo Go:
- [ ] **Share ➔ ReelVault from Instagram:** Open any Instagram Reel ➔ tap **Share** ➔ choose **ReelVault** ➔ confirm `SaveReelModal` opens pre-filled with the Reel URL.
- [ ] **Per-Reel Reminder + Tap-to-Open:** Open a Reel ➔ **Remind Me** ➔ schedule `1–2 mins` ahead ➔ close ReelVault ➔ tap the arriving notification and confirm it opens directly to that Reel.
- [ ] **Device Push Token Registration:** Go to **Settings** ➔ toggle **Push Notifications** ON ➔ verify it confirms *"Device synced for background Rediscovery push alerts"*.
- [ ] **Core Flow:** Browse **Feed** (vertical Reel player + Done/Notes/Skip/Insta), **Home** (Watch Again + Recently Saved), **Library** (filters + search/tags), and **Collections**.

---

## 4. Google Form Beta Feedback Template

Create a quick Google Form and share the link alongside the `.apk`:

**Form Title:** `ReelVault Android Beta Feedback`
**Intro:** *"Thanks for testing ReelVault! This takes 2 minutes and helps decide what gets fixed or built next."*

1. **How easy was it to save a Reel from Instagram (`Share ➔ ReelVault`)?** *(Linear scale: 1 = Confusing, 5 = Instant)*
2. **Did you run into any issue playing Reels inside the Feed tab or loading thumbnails?** *(Multiple choice: Played smoothly / Private or login wall appeared / Slow or froze / Other)*
3. **How helpful was the Feed order & "Watch Again" section for rediscovering forgotten Reels?** *(Linear scale: 1–5)*
4. **Did you test setting a Reminder on a Reel (`Remind Me`) or Push Notifications?** *(Checkboxes: Tested custom reminder / Tested tap-to-open / Received daily/weekly push alert / Didn't try yet)*
5. **What annoyed you, felt slow, or broke while using the app?** *(Paragraph)*
6. **What single feature would make you use ReelVault every week?** *(Short/Paragraph — e.g., keyword search, folders, dark theme tweaks, auto-captioning)*
7. **Overall, would you keep ReelVault installed after this week?** *(Multiple choice: Definitely / Maybe / Probably not)*
8. **Your phone model & Android version (optional, helps fix screen/WebView bugs):** *(Short answer)*
