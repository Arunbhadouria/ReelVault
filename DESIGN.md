# Design System — ReelVault (Android)

<!-- impeccable:design-schema 1 -->

## Visual Authority & Mode

- **Surface Mode:** `Operate` (personal media utility; fast scanability, one-thumb reachability, and clear state feedback outrank decorative chrome).
- **Platform:** Android-first (Material Design 3 navigation, system Back gesture fidelity, edge-to-edge safe-area insets, `48×48dp` minimum touch targets).
- **World Reference:** YouTube Music–inspired dark media library — deep OLED canvas, crisp high-contrast pill filters, bold horizontal rediscovery cards, and compact scannable media rows.

---

## Color Tokens

All color values live in a single centralized module (`mobile/src/theme/tokens.ts`) so accent experimentation requires changing one constant.

### Surfaces & Backgrounds
| Token | Hex | Role |
|---|---|---|
| `bgCanvas` | `#030303` | Primary screen canvas (OLED dark) |
| `bgElevated` | `#141414` | Cards, media list rows, bottom navigation bar |
| `bgSurface` | `#1E1E1E` | Inputs, modals, bottom sheets, unselected pills |
| `bgSurfacePressed` | `#2A2A2A` | Pressed / active ripple feedback surface |
| `borderSubtle` | `#282828` | Hairline dividers and card outlines |

### Typography & Ink
| Token | Hex | Role |
|---|---|---|
| `textPrimary` | `#FFFFFF` | Primary headings, Reel captions, selected chip label (inverted) |
| `textSecondary` | `#AAAAAA` | Metadata (`Category · Date`), secondary labels |
| `textMuted` | `#717171` | Placeholders, timestamps, empty-state helper text |

### Brand Accent & Selection
| Token | Hex | Role |
|---|---|---|
| `accentPrimary` | `#FF2E54` | Primary CTAs (`+ Save Reel`, Open in Instagram, FAB, active tab highlight) |
| `accentSoft` | `rgba(255, 46, 84, 0.16)` | Subtle badge/icon container tint |
| `pillSelectedBg` | `#FFFFFF` | Active filter chip background (YT Music signature contrast) |
| `pillSelectedText` | `#030303` | Active filter chip label |

### Semantic Status Colors
| Status | Background Tint | Text / Dot Color |
|---|---|---|
| `TO_WATCH` | `rgba(255, 46, 84, 0.16)` | `#FF5C7A` |
| `WATCHED` | `rgba(59, 130, 246, 0.16)` | `#60A5FA` |
| `COMPLETED` | `rgba(34, 197, 94, 0.16)` | `#4ADE80` |
| `ARCHIVED` | `rgba(148, 163, 184, 0.14)` | `#94A3B8` |
| `error` | `rgba(239, 68, 68, 0.16)` | `#F87171` |

---

## Fallback Media Tile System (`thumbnailUrl === null`)

Every Reel row and Rediscovery card requires crisp square/poster media on the left or top. When `thumbnailUrl` is `null`:
- Render a rounded container (`10dp` radius on list tiles, `14dp` on Rediscovery cards) with a category-matched rich dark gradient/fill and a centered crisp Reel play icon (`▶`).
- Default Category Color Map (deterministic hash fallback for custom categories):
  - **Technology:** `#1E2A78` → `#3B4CCA`
  - **Food:** `#7C2D12` → `#C2410C`
  - **Fitness:** `#064E3B` → `#059669`
  - **Education:** `#78350F` → `#D97706`
  - **Travel:** `#0C4A6E` → `#0284C7`
  - **Entertainment:** `#581C87` → `#9333EA`
  - **Shopping:** `#831843` → `#DB2777`
  - **Others / Uncategorized:** `#1F2937` → `#374151`

---

## Typography Scale (Android `sp` Scaling)

Uses Android's system `Roboto` font stack with dynamic scaling preserved:
- `display`: `24sp` / Bold (`700`) / Line height `32sp` — Screen headers (`ReelVault`, `Library`)
- `headline`: `18sp` / SemiBold (`600`) / Line height `24sp` — Section headers (`Today's Rediscovery`, `Recently Saved`)
- `title`: `15sp` / Medium (`500`) / Line height `20sp` — Reel row caption title, Collection card title
- `body`: `14sp` / Regular (`400`) / Line height `20sp` — Notes, detail descriptions, forms
- `label`: `12sp` / Medium (`500`) / Line height `16sp` — Filter chips, status badges, tab bar labels

---

## Layout Highlights (YouTube Music–Inspired)

- **Shared Ambient Top Glow:** Soft multi-stop `LinearGradient` (`AmbientHeaderGlow`) behind the top of every screen, fading smoothly into `#030303`.
- **Home Screen (`Watch Again` + `Recently Saved`):** Clean brand bar (`ReelVault` + `+`) above a 3×2 responsive square poster grid (`showPlayBadge` centered white Play overlays) showing up to 6 priority-ordered Reels, followed by compact "Recently Saved" rows and a `"More"` shortcut pill to `Library`.
- **Library Glassy Rectangle Filters:** Squarer (`8dp` radius) translucent filter chips (`rgba(255,255,255,0.09)` with `hitSlop` preserving `48dp` targets) for Status and Categories.
- **In-App Vertical `Feed`:** Full-screen snapping `FlatList` playing official Instagram `/embed/` players isolated on `#030303` dark via WebView script injection (`FeedReelCard`), with floating Done / Notes / Skip / Insta actions.

---

## Spacing, Touch Targets & Android Rules

- **Base Grid:** `4dp` unit (`8dp`, `12dp`, `16dp`, `24dp`). Screen horizontal padding: `16dp`.
- **Minimum Touch Target:** `48×48dp` on every interactive button, row action (`⋮`), chip, and back control, with ≥ `8dp` separation.
- **Navigation Topology:**
  - **5 Bottom Tabs (`10sp` labels):** `Home` (Watch Again 3×2 + Recently Saved) · `Feed` (Infinite priority vertical embed player) · `Library` (All Reels + Filters + Save FAB) · `Collections` (2-column grid) · `Settings` (Rediscovery schedule, Push Notifications, Account).
  - **Stack Routes Above Tabs:** `ReelDetail`, `CollectionDetail` (honor Android System Back gesture).
  - **Auth Stack (Unauthenticated):** `Login`, `Register`.
- **List Virtualization:** Use `FlatList` (with `keyExtractor` on `reel.id` and memoized row components) for every scrollable Reel list—never `ScrollView` with `.map()`.
- **Feedback & States:** Always design explicit loading, empty (with CTA), and error-retry states; use non-blocking feedback banners/snackbars for mutations.
