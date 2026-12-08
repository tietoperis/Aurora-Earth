---
name: Aurora Earth
description: A live, sun-lit 3D Earth showing NOAA's aurora forecast, with one plain-worded sign for your own spot.
colors:
  space: "#000000"
  night-enamel: "#10161d"
  enamel-raised: "#19222c"
  plate-edge: "#26313d"
  hairline-rule: "#1f2832"
  snow: "#eef2f5"
  slate: "#9aa7b4"
  sign-yellow: "#f2c94c"
  stale-amber: "#f5a65b"
  fault-coral: "#ff8a7a"
typography:
  figure:
    fontFamily: "Overpass, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.02em"
    fontFeature: "tnum, lnum"
  headline:
    fontFamily: "Overpass, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  figure-phone:
    fontFamily: "Overpass, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "36px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.02em"
    fontFeature: "tnum, lnum"
  headline-phone:
    fontFamily: "Overpass, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Overpass, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.4
  body:
    fontFamily: "Overpass, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.4
  body-small:
    fontFamily: "Overpass, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.4
  note:
    fontFamily: "Overpass, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: 1.4
  label:
    fontFamily: "Overpass, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "12.5px"
    fontWeight: 600
    lineHeight: 1.4
rounded:
  key: "10px"
  plate: "14px"
  sheet: "20px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  row: "10px"
  md: "12px"
  lg: "16px"
  plate: "20px"
  margin: "24px"
components:
  plate:
    backgroundColor: "{colors.night-enamel}"
    textColor: "{colors.snow}"
    rounded: "{rounded.plate}"
    width: "384px"
  sign:
    textColor: "{colors.snow}"
    typography: "{typography.headline}"
    padding: "14px 8px 14px 20px"
    height: "72px"
  sign-figure-signal:
    textColor: "{colors.sign-yellow}"
    typography: "{typography.figure}"
  sign-figure-stale:
    textColor: "{colors.stale-amber}"
    typography: "{typography.figure}"
  button-primary:
    backgroundColor: "{colors.snow}"
    textColor: "{colors.night-enamel}"
    rounded: "{rounded.key}"
    padding: "0 16px"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.enamel-raised}"
    textColor: "{colors.snow}"
    rounded: "{rounded.key}"
    padding: "0 16px"
    height: "44px"
  button-quiet:
    textColor: "{colors.snow}"
    rounded: "{rounded.key}"
    padding: "0 16px"
    height: "44px"
  key:
    textColor: "{colors.slate}"
    typography: "{typography.label}"
    rounded: "{rounded.key}"
    width: "68px"
    height: "58px"
  key-active:
    backgroundColor: "{colors.enamel-raised}"
    textColor: "{colors.snow}"
    rounded: "{rounded.key}"
  keys-plate:
    backgroundColor: "{colors.night-enamel}"
    rounded: "{rounded.plate}"
    padding: "6px"
  status-line:
    backgroundColor: "{colors.night-enamel}"
    textColor: "{colors.snow}"
    typography: "{typography.body-small}"
    rounded: "{rounded.pill}"
    padding: "8px 14px 7px"
  fact-row:
    textColor: "{colors.snow}"
    typography: "{typography.body-small}"
    padding: "10px 0"
---

# Design System: Aurora Earth

## Overview

**Creative North Star: "The Trail Marker"**

The interface speaks like a trailhead sign in Nordic wayfinding: one solid enamel plate gives one plain answer, readable in the dark. The Earth is the identity and fills the screen edge to edge; every piece of interface is a small, opaque sign docked at its margin, never a floating glass panel over it. There is no logo or wordmark. The first thing a visitor reads is a question or an answer ("Can you see aurora?", "Low chance here · 2%"), set large, with jargon one tap deeper.

Density is low at rest and high on demand. Closed, the plate holds a headline, one subline and a big tabular figure. Opened, the same plate grows in place into ruled rows, one fact per row, label left and value right on a registered tabular column, with times, Kp, credits and privacy behind a "Data & privacy" disclosure. Rank comes from type size alone; colour is reserved for the chance level and the active state.

This world deliberately refuses the category default of a sci-fi glass HUD: no translucent blur, no neon glow, no gradient wordmark, no stack of data cards. Plates are flat enamel with a 1px edge, the way a painted sign is flat.

**Key Characteristics:**
- Full-bleed globe; interface docked to the corners on one shared bottom baseline.
- Opaque night-enamel plates with a 1px edge and 14px corners; no blur, glow or shadow.
- Overpass (road-sign lineage), sentence case, untracked; numerals large and tabular.
- Sign-yellow appears only on the chance level and on active pictograms.
- One surface: details slide out of the same plate rather than opening a new panel.
- Authored 2px-stroke pictograms, each with a visible text label.

## Colors

A night palette of black space, blue-black enamel and snow-white type, with one reflective sign-yellow held back for the single thing that matters.

### Primary
- **Reflective Sign Yellow** (sign-yellow): the chance figure when the level reads "Possible" or "Likely", and the pictogram of an active (pressed) key. Nothing else.

### Neutral
- **Space** (space): the page and canvas behind the globe.
- **Night Enamel** (night-enamel): every plate's fill: the sign plate, the keys plate, the status line. Also the text colour on the snow primary button.
- **Raised Enamel** (enamel-raised): hover and pressed fills for keys and the chevron target; the fill of secondary buttons.
- **Plate Edge** (plate-edge): the 1px border around every plate and button, the phone sheet's grabber, the loading ring track and the drawer scrollbar.
- **Hairline Rule** (hairline-rule): the 1px rules between fact rows, above the drawer body and inside the credits block. Quieter than the plate edge on purpose.
- **Snow** (snow): primary text, the primary button fill, the live status dot and the focus outline.
- **Slate** (slate): secondary text: sublines, row notes, "unavailable", idle key labels and pictograms, separator dots.

### State colours (status only, never decoration)
- **Stale Amber** (stale-amber): a forecast that is out of date: the chance figure, the stale value, and the status dot when NOAA is retrying or the forecast is stale.
- **Fault Coral** (fault-coral): the status dot only, when NOAA is unavailable.

### Named Rules
**The One Signal Rule.** Sign-yellow marks the chance level and the active state, and nothing else. If a third thing wants yellow, it should get size instead.

**The Enamel Rule.** Plates are fully opaque night-enamel. Never translucent, never blurred, never tinted by the globe behind them.

## Typography

**Display Font:** Overpass (variable, 100–900, self-hosted woff2, latin + latin-ext), falling back to ui-sans-serif / system sans
**Body Font:** Overpass, the same family
**Label/Mono Font:** none; numerals use Overpass with tabular, lining figures

**Character:** Overpass descends from highway-sign lettering, so the whole interface reads as signage: open, upright, plain. One family, ranked by size and weight rather than by colour or a second face.

### Hierarchy
- **Figure** (700, 40px, 1.0, -0.02em, tabular lining): the chance percentage on the sign. 36px on phones. Nudged down 4px because Overpass numerals sit high.
- **Headline** (700, 24px, 1.2, -0.01em): the sign's one plain sentence ("Can you see aurora?", "Low chance here"). 22px on phones.
- **Title** (700, 16px): section headings inside the drawer ("Your place", "Space weather") and the "Data & privacy" summary.
- **Body** (400, 15px, 1.4): the base size; button labels at 600.
- **Body small** (400, 14px): the sign's subline, the status line (13px on phones), fact-row labels and values, plate messages capped at 60ch.
- **Note** (400, 12.5px, slate): the explanatory line under a fact-row label. Credits and privacy paragraphs sit at 13px / 1.5 in slate with snow lead-ins at 600.
- **Label** (600, 12.5px): the text under each pictogram key.

### Named Rules
**The Size Ranks Rule.** Hierarchy is carried by size and weight. Colour never promotes a line; the only coloured type is the chance figure.

**The Sentence Case Rule.** Everything is sentence case and untracked. No uppercase labels, no letter-spaced caps.

**The Tabular Rule.** Every number that can change (percentages, Kp, times, coordinates) is set in tabular lining figures so values hold their column as they tick.

## Layout

The globe is full-bleed on a fixed, non-scrolling viewport. Interface sits at the margins with a 24px inset on desktop (20px from the top, respecting safe-area insets).

- **Desktop:** a single status pill top-left. At the bottom, a dock spans the width: the sign plate (384px, max 100%) bottom-left and the keys plate bottom-right, both aligned to one bottom baseline with a 16px gap.
- **Phone (≤640px):** the plate becomes a full-width bottom sheet with a 20px top radius, no bottom border and safe-area padding. Its closed header is 80px tall and carries a centred 40×5px grabber, the question at 22px and a 44px chevron target. The keys plate rides above the sheet, right-aligned with a 12px side margin and a 10px gap. The status pill moves to a 12px inset.
- **Drawer:** opens in place inside the plate, capped at the viewport height minus 220px on desktop and 62vh on phones, scrolling internally with contained overscroll.
- **Rhythm:** 4 / 8 / 10 / 12 / 16 / 20 / 24px. Plate content pads 20px horizontally; fact rows are 10px tall-padded with a 16px column gap; sections inside the drawer are separated by 8px plus an 18px heading top margin.

## Elevation & Depth

The system is flat. No box-shadows, no backdrop blur, no glow anywhere in the interface. Separation from the globe comes from opacity (solid enamel against a bright Earth) and a 1px plate edge. Inside a plate, depth is tonal: raised enamel for hover and pressed states, a hairline rule between facts. The only gradient in the frame is a radial vignette on the scene itself (transparent at 55%, 50% black at the corners), which belongs to the globe, not to the interface.

### Named Rules
**The Painted Sign Rule.** If an element needs to stand out, give it a solid fill or more size. Never a shadow, glow or blur.

## Shapes

Gently rounded rectangles, like enamel signs with eased corners. Plates use 14px corners; anything that sits inside a plate (buttons, keys) uses a tighter 10px so the inner radius reads concentric. The phone bottom sheet uses 20px on its top corners only. Full pills (999px) are reserved for the status line and the sheet grabber; small circles for the status dot, the 44px chevron target and the drawn separator dot. Borders are always 1px: plate-edge around plates and buttons, hairline-rule between rows.

Pictograms are authored on a 24-unit grid, drawn at 20px with round caps and joins so the stroke renders at 2px.

## Components

### Buttons
Plain, solid and sized for a thumb at night.
- **Shape:** gently rounded (10px), at least 44px tall, 16px horizontal padding, 8px gap between pictogram and label, 15px / 600 text.
- **Primary:** snow fill with night-enamel text and a snow border ("Use my location"). One per view.
- **Secondary:** raised-enamel fill, snow text, 1px plate-edge border ("Back to my location").
- **Quiet:** the secondary button with a transparent fill ("Clear place").
- **Hover / Focus:** border lightens to slate over 160ms (primary goes to pure white). Focus is a 2px snow outline at 2px offset. Disabled shows a progress cursor at 70% opacity.

### Sign plate (signature component)
The trailhead sign itself. A night-enamel plate whose whole header row is one button: headline and subline in the left column, the big tabular figure in the middle, a 44px chevron target on the right. Minimum 72px tall (80px as the phone sheet header). Tapping anywhere on the row opens the drawer in place: the drawer's height and opacity transition over 240ms on the out-expo curve and the chevron rotates 180°. The figure is snow by default, sign-yellow at "Possible" or "Likely", stale-amber when the forecast is out of date. Under the header, when no place is set, an action row offers the primary button and a slate hint ("or click the globe" / "or tap the globe").

### Fact rows
One fact per row inside a definition list. Label (14px snow) on the left with an optional 12.5px slate note beneath; value (14px, tabular) right-aligned on a shared column. Rows are separated by hairline rules, the first row unruled. Missing values read "Unavailable" in slate, never a dash or an invented number.

### Disclosure
"Data & privacy" is a native details/summary: a 48px-tall title-weight summary with a slate chevron that rotates on open, ruled off from the content above by a hairline. Inside: fact rows for times, then a ruled credits block of 13px slate paragraphs with snow lead-in words.

### Keys (navigation)
The view controls are a row of labelled pictogram keys inside their own night-enamel plate (6px padding, 4px gap). Each key is a 68×58px tile (60×54 on phones) with a 10px radius, a 20px pictogram over a 12.5px / 600 label. Idle: slate. Hover: raised-enamel fill, snow. Pressed (aria-pressed): raised-enamel fill, snow label, sign-yellow pictogram. The one-shot "Reset" key is snow at rest because it is an action, not a toggle.

### Status line
A single pill top-left: an 8px status dot (snow live, stale-amber warning, fault-coral unavailable, slate blinking while connecting), the state in snow and the data age in slate after a drawn separator dot. 14px text (13px on phones), night-enamel fill, plate-edge border.

## Do's and Don'ts

### Do:
- **Do** set every plate in opaque night-enamel with a 1px plate-edge border and 14px corners.
- **Do** answer in a plain sentence first, then give the number large and tabular, then put jargon (Kp, OVATION times) in the drawer.
- **Do** reserve sign-yellow for the chance level and the active key pictogram.
- **Do** give every pictogram a visible text label and a target of at least 44px.
- **Do** open details inside the same plate with the 240ms out-expo height-and-opacity transition, and respect reduced motion.
- **Do** put one fact per row on a ruled, right-aligned tabular column, and write "Unavailable" when a value is missing.

### Don't:
- **Don't** use translucent glass, backdrop blur, glow, neon accents or drop shadows on interface surfaces.
- **Don't** add a logo, wordmark or gradient title; the globe is the identity.
- **Don't** stack separate data cards; extend the one plate instead.
- **Don't** use colour to rank text; use size and weight.
- **Don't** use uppercase or letter-spaced labels.
- **Don't** ship icon-only controls whose meaning depends on hover.
