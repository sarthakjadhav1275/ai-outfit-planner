# Fold — AI Outfit Planner

Editorial digital wardrobe planner where **Open-Meteo weather**, **deterministic warmth/rain/clash rules**, and **one-time garment tagging** turn your closet into daily weather-matched outfits. Built as Project #5 of the 5 AI Projects roadmap (Lab 5) in the **Indyx Gallery Editorial** aesthetic (`#F6F5F3` cool chalk, `#FFFFFF` cutout pedestals, `#161413` obsidian espresso, `Cormorant Garamond` + `Figtree` + `JetBrains Mono`, plus a smoked-obsidian dark showroom toggle).

![Fold Walkthrough](./docs/demo/fold-demo.gif)

Watch full HD walkthrough: [docs/demo/fold-demo.mp4](./docs/demo/fold-demo.mp4)

## Demo Login

- **URL:** `http://localhost:3002` (PostgreSQL 16 on port `5436`, isolated from Projects #1–#4)
- **Email:** `nina@fold.local`
- **Password:** `FoldPass123!`
- **Seeded Closet:** 12 bespoke studio flat-lay garments (`Tee`, `Shirt`, `Sweater`, `Shorts`, `Jeans`, `Chinos`, `Rain Jacket`, `Blazer`, `Parka`, `Sneakers`, `Boots`, `Loafers`) matching `outfit_lab.py`, plus 2 logged outfits so **No repeats** excludes yesterday's look immediately.

## Screenshots

| Editorial Landing | Outfit Planner (Rainy 15°C) |
| --- | --- |
| ![Landing](./docs/screenshots/01-landing.png) | ![Planner Light](./docs/screenshots/02-planner.png) |

| Outfit Planner (Dark Showroom) | Warm 26°C Preset |
| --- | --- |
| ![Planner Dark](./docs/screenshots/03-planner-dark.png) | ![Planner Warm](./docs/screenshots/04-planner-warm.png) |

| 12-Item Studio Closet | Outfit History (No-Repeat Source) |
| --- | --- |
| ![Closet](./docs/screenshots/05-closet.png) | ![History](./docs/screenshots/06-history.png) |

| Privacy, Vision Consent & Weather Cache |
| --- |
| ![Settings](./docs/screenshots/07-settings.png) |

## Lab 5 Deterministic Rules (`src/lib/outfit-rules.ts`)

| Rule | Exact Behavior |
| --- | --- |
| **Temperature → warmth target** | `>= 25°C` → `2`, `>= 18°C` → `3`, `>= 10°C` → `5`, `< 10°C` → `7` |
| **Occasion target formality** | `casual: 2.0`, `work: 3.5`, `formal: 4.5` |
| **Formality-clash guard** | Rejects combinations where `max(f) - min(f) > 2` (never pairs loafers with shorts) |
| **Rain rule** | When raining, requires at least one waterproof `outer` OR waterproof `shoes`; returns `null` honestly with a clear explanation when no waterproof item exists |
| **No repeats** | Excludes yesterday's logged garments from today's pick when active |
| **Steering buttons** | `Warmer (+2)`, `Cooler (-2)`, `More professional (+1.5)`, `More casual (-1.5)` |
| **Tag once, store text** | Optional photo upload resizes client-side (`max 960px` JPEG), stores outside `public/`, and saves editable text tags so images are never re-sent |

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling & Fonts:** Tailwind CSS v4, self-hosted `@fontsource` (`Cormorant Garamond`, `Figtree`, `JetBrains Mono`), `lucide-react`, `next-themes`
- **Database & Auth:** PostgreSQL 16 (Docker port `5436`), Prisma 6, NextAuth v4 (`Credentials` + `bcryptjs`)
- **Weather & AI:** Keyless **Open-Meteo** (cached per city + UTC hour in `WeatherCache`), optional opt-in OpenAI Vision (`store: false`, `aiDataConsent: false` default) + deterministic keyword fallback

## Local Setup

```bash
docker compose up -d postgres   # starts Postgres 16 on localhost:5436
cp .env.example .env            # fill NEXTAUTH_SECRET with CSPRNG value
pnpm install
pnpm prisma generate
pnpm prisma db push --skip-generate
pnpm prisma seed
pnpm dev                        # opens at http://localhost:3002
```

On Windows, you can also run `start.bat`.

## Verification Results

```text
pnpm typecheck                  -> 0 errors
pnpm lint                       -> 0 errors, 0 warnings
pnpm test                       -> 9/9 passed
pnpm eval                       -> 20/20 passed (100.0%, threshold >= 90%)
pnpm build                      -> clean production build (exit 0)
impeccable detect --json src    -> [] (0 findings)
```

Live check on `http://localhost:3002` confirmed `GET /api/health` (`200`), unauth `401` on all private routes, **live Open-Meteo hourly caching** (`first: cached=false, tempC=9.3` → `second: cached=true`), and Playwright `0` console/hydration errors.

## Privacy, Attribution & Limits

- See [PRIVACY.md](./PRIVACY.md) for home/face photo guidance, private upload handling (`.private-uploads/closet/`), Vision opt-in (`store: false`), and full account deletion.
- Weather data provided by [Open-Meteo.com](https://open-meteo.com/) (free for non-commercial use up to 10,000 calls/day, CC BY 4.0). Commercial deployments require a paid Open-Meteo plan.
- Released under the [MIT License](./LICENSE).
