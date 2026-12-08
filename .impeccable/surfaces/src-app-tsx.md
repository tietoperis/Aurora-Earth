---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: ["src/styles.css","src/components/InfoPanel.tsx"]
---

# Surface: Aurora Earth main view (globe + HUD)

Mode: Experience. The globe leads and the interface recedes.
Audience: aurora chasers checking their own spot (often on a phone at night) and curious visitors exploring the globe, weighted equally.
Task: see where the aurora is now; set a location and read its chance plus sky darkness in plain words; toggle layers; reach the data times and the privacy note in one tap.
Constraints: PRODUCT.md and CLAUDE.md honesty rules. Times, credits and privacy move into a "Data & privacy" disclosure but stay accurate. No visible brand mark (user decision). Scope covers findings P0–P2 from the 2026-12-08 critique.

## Direction contract

THESIS: The interface speaks like a trailhead sign: one solid plate gives one plain answer, readable in the dark. It refuses the category default of a sci-fi glass HUD with neon accents, gradient wordmark and a stack of data cards.

OWN-WORLD:
- Plates: opaque night-enamel #10161D with a 1px #26313D edge, 14px corners, no blur, glow or shadow.
- Type: snow #EEF2F5 text and slate #9AA7B4 secondary, set in self-hosted Overpass (road-sign lineage), sentence case, untracked. Numerals are large and tabular.
- Signal: reflective sign-yellow #F2C94C, used only to mark the chance level and the active state.
- Pictograms: 2px stroke, each action its own sign.

STORY: The visitor sees the live Earth with the aurora on it and reads one sign. With no location set, it asks where they are. With a location, it says "2% · Low chance · Dark sky". A tap opens the same plate to the details, with times, Kp and privacy set one fact per row.

FIRST VIEWPORT:
- Desktop: the globe is full-bleed. A sign plate about 360px wide is docked bottom-left with the answer at 32–40px. A row of four labelled pictogram keys sits bottom-right. A single status line sits top-left ("Live · updated 2 min ago").
- Phone: a bottom sheet whose 80px header carries the answer and a grabber/chevron; the pictogram buttons form a row above it. The primary action is "Use my location", or tapping the globe.

FORM: Trail Marker (Nordic wayfinding signage), position 7 on my ordered list. seed:914fcf42d6873b4a.
Raises:
- one fact per row on a registered tabular column (from forging);
- one surface, with the details sliding out of the same plate (from ebru);
- credits as a hairline-ruled row (from the design annual plate);
- rank by type size alone, colour only for the chance level (from the fight poster).

Signature interaction: the sheet/plate expands in place with a 240ms ease-out height and opacity, and its chevron rotates.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Recorded deviations (after finish review, 2026-12-08)

- Face: Overpass instead of system sans. The craft floor bans a system display face on an own-world page, and Overpass descends from road-sign lettering.
- Keys: labelled 68×58 tiles (60×54 on phones), not icon-only 44px circles. PRODUCT.md requires help reachable without hover, and critique F16 flagged hover-only meaning.
- Plate radius is 14px, not 12px.
- Phone sheet header is 80px, not 56px. It holds the grabber, a 22px question and a 44px chevron target.
