# Google Play Console — GUZE Kustomz assets

Brand colors used: cream `#FEF7DD`, navy `#333B8A` / `#2c2c6c`, orange `#FFA500`.

Upload these under **Play Console → Your app → Grow → Store presence → Main store listing** (and Graphic assets).

## Required

| Asset | File | Spec |
|-------|------|------|
| **Hi-res icon** | `icon/hi-res-icon-512.png` | 512×512 PNG (32-bit). Use `hi-res-icon-512-no-alpha.png` if alpha is rejected. |
| **Feature graphic** | `feature/feature-graphic-1024x500.png` (or `.jpg`) | 1024×500, no alpha |
| **Phone screenshots** | `phone/01-home.png` … `05-brand.png` | Min **2** required (upload at least 01 + 02). 1080×1920 / 1080×2340 |

## Recommended

| Asset | File | Spec |
|-------|------|------|
| **7" tablet** | `tablet-7/01-overview.png`, `02-landscape.png` | 1200×1920, 1920×1200 |
| **10" tablet** | `tablet-10/01-portrait.png`, `02-landscape.png` | 1600×2560, 2560×1600 |
| **TV banner** (Android TV only) | `promo/tv-banner-1280x720.png` | 1280×720 |

## Already in the Android app (AAB/APK)

These are separate from Play listing graphics — they ship inside the build via `app.json`:

- `assets/icon.png` (1024)
- `assets/splash-icon.png`
- `assets/android-icon-foreground.png` / `background.png` / `monochrome.png`
- `assets/favicon.png`
- `assets/play-icon-512.png` (copy of Play hi-res)

## Notes

1. Phone shots here are **branded marketing frames** (not live device captures). For best conversion, replace them later with real screenshots of Home, Store, Gallery, and Checkout.
2. Promo **video** (optional): host on YouTube and paste the URL in Play Console — not an image file.
3. Short description (~80 chars) / Full description are text fields in Console, not images.
4. Content rating, privacy policy URL, and data safety form are also required for publishing.

## Suggested store text (optional)

**Short description:**  
Custom shoes, art gallery & creative services from Kigali — your step, your story.

**App name:** GUZE Kustomz
