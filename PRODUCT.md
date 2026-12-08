# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two audiences, weighted equally:

- **Aurora chasers** checking "can I see aurora from my spot right now?", often on a phone, outdoors, at night.
- **Curious visitors** who come for the live, photoreal globe and stay to explore it.

The first screen is globe-first, and the local answer is one tap away.

## Product Purpose

A live 3D Earth that shows where the aurora is forecast right now. It uses real-time day/night lighting and NOAA SWPC OVATION data. When the viewer has set a location, it says what the forecast means for that place. Success means a visitor understands within seconds where the aurora is and what their own chance is, and never mistakes a forecast probability for an observation.

## Positioning

Real NOAA OVATION probabilities are rendered as aurora at its true altitude, on a geographically correct, sun-lit Earth. The app is honest about what is forecast and what is illustrative.

## Operating Context

- Phones are used outdoors at night, often one-handed.
- Desktop is used for exploring the globe.
- It is a static site with no accounts. The viewer's location comes from the device on request (rounded to 1°) or from tapping the globe. It is not stored.

## Capabilities and Constraints

- Data comes from fixed NOAA endpoints: the OVATION grid (probability % of visible aurora) and the 3-hourly Kp index. Refresh is about every 5 minutes, and the last good copy is cached in localStorage.
- The UI distinguishes the NOAA observation time, the forecast time, the last successful fetch and the current UTC. These must stay available in-app, though they may live in a secondary "Data & privacy" view.
- Missing values show "unavailable" and are never invented. User-facing errors are generic.
- Clouds are static and illustrative. Curtain shape and motion are synthetic. Aurora height is to scale.
- The privacy note in the app and in the README must stay accurate (Vercel Web Analytics, NOAA requests, localStorage, location use).
- Security constraints: a strict CSP (no unsafe-eval, self-hosted assets only) and no dangerouslySetInnerHTML.

## Brand Commitments

- Name: "Aurora Earth" (page title).
- No visible logo or wordmark in the UI: the globe is the identity (user decision, 2026-12-08).

## Evidence on Hand

- NASA Blue Marble and Black Marble textures and the NOAA CPC cloud layer, all in `public/textures/`.
- Live NOAA data.
- No testimonials, users or press, and none may be invented.

## Product Principles

1. The Earth leads; the interface recedes.
2. Answer the real question in plain words first ("chance at your location, is it dark"), with jargon secondary.
3. Never blur forecast into observation: label probability as probability and illustration as illustration.
4. Phone-at-night is a first-class scene: large targets and legible contrast.

## Accessibility & Inclusion

- WCAG AA contrast for all text, including over the globe.
- Touch targets of at least 44px.
- Respect reduced motion.
- Help text must be reachable without hover.
