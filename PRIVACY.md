# Privacy & Data Handling — Fold (AI Outfit Planner)

Closet photographs can reveal bedrooms, homes, and faces. Fold is designed so **your photos stay private** and **AI Vision is strictly opt-in**.

## What Fold stores
- Account credentials (`email` + salted `bcryptjs` password hash; plaintext passwords are never stored).
- Structured text garment tags (`name`, `kind`, `warmth`, `formality`, `waterproof`, `color`, `material`).
- Optional garment photos resized client-side before upload and stored outside `public/` in `.private-uploads/closet/` (served only through an authenticated owner-scoped API route).
- Outfit history logs and cached weather snapshots keyed by `location:YYYY-MM-DDTHH` (UTC hour).

## What is sent to external APIs
- **Open-Meteo Weather:** Sends city name only (no personal data, no API key required). Free non-commercial tier with attribution.
- **OpenAI Vision (optional, off by default):** Only called when **both** the server configures `OPENAI_API_KEY` **and** you explicitly turn on **AI Vision Consent** in `/settings`. Requests send a low-detail resized garment image once with `store: false`. Tags are saved as text so photos are never re-sent for outfit recommendations.
- When consent is off (default), tagging runs locally via deterministic keywords (`mode: "rule-fallback"`) with `$0` cost.

## How to delete your data
- Delete individual garments (removes the private image file too) on `/closet`.
- Delete outfit history logs on `/history`.
- Permanently delete your entire account, closet, uploaded photos, and usage history on `/settings` by typing `DELETE`.
