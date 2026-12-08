# Aurora Earth

Photorealistic interactive 3D Earth (React + TypeScript + Vite + Three.js/GLSL) with real-time
day/night lighting and an aurora layer driven by NOAA SWPC OVATION forecast data.
Static frontend only: no backend, database, auth or API keys.

## Hard rules

- **Container-only on the host.** Never run `npm`, `node`, `npx` or install anything directly on the
  host machine. All Node work (install, dev server, build, audit, lint, type-check) runs inside Docker
  via `docker compose`. The host only needs Docker.
- **No public deployments without a direct order from the user.** Do not deploy to Vercel or any
  other public host, create projects there, or push images to registries unless explicitly told to.
- **Privacy texts must stay accurate:** if analytics, third-party requests or storage change, update
  the in-app privacy note (`InfoPanel.tsx`) and the README Privacy section.
- **Commits:** leave "Co-Authored-By: Claude" (and any other Claude attribution) lines out of commit
  messages. Commit only when asked.
- Never commit secrets. Never expose private env vars to client code (no non-`VITE_` secrets, and no
  secrets in `VITE_` vars either). Never mount the Docker socket into a container.

## Commands (all via Docker)

```bash
docker compose up --build                     # production-like: nginx serving the build at http://localhost:8080
docker compose --profile dev up dev           # Vite dev server with HMR at http://localhost:5173
docker compose run --rm dev npm install <pkg> # change dependencies (updates package-lock.json in the bind mount)
docker compose run --rm dev npm run build     # type-check + production build
docker compose run --rm dev npm run lint
docker compose run --rm dev npm audit --omit=dev --audit-level=high
```

Ports are published on `127.0.0.1` only. `node_modules` lives in a named volume, not on the host.

## Architecture

```
src/
  data/       NOAA fetching, validation, refresh scheduling, localStorage last-good cache
  astro/      solar position (subsolar lat/lon from UTC), GMST, time helpers
  geo/        lat/lon <-> Earth-fixed 3D coordinates, grid -> texture packing
  scene/      Three.js setup: Earth, clouds, atmosphere, aurora, stars, camera/controls
  shaders/    GLSL (earth day/night, atmosphere rim, aurora shell + curtains, clouds)
  components/ React UI (status line, forecast plate / mobile bottom sheet with "Data & privacy", view keys)
public/textures/  bundled NASA textures (public domain), served from 'self'
```

- React owns UI state; the Three.js scene is created once and mutated through refs/uniforms.
  Never rebuild geometry per frame, never fetch inside the animation loop.
- Data layer is independent of rendering: it produces validated, typed snapshots; the scene consumes
  them by updating uniforms/textures.

## Design decisions (agreed)

- **Coordinate frame:** everything is rendered in an Earth-fixed frame. The Sun direction is computed
  from the subsolar point (low-precision NOAA/Meeus solar algorithm from current UTC). Auto-rotation
  orbits the camera, so lighting always matches real geography. Initial view: Europe + Atlantic.
- **Textures** (`public/textures/`, 2K/4K/8K variants; `detectQuality()` in `EarthScene.ts` picks the
  tier, 8K is swapped in after first render on capable desktops; lights/clouds are R8 on the GPU): NASA Blue Marble NG Dec 2004
  (day), lights extracted from NASA Black Marble 2016, clouds from one NOAA CPC IR frame via NASA SVS
  #4439. The cloud source only covers ~±58° lat, so clouds fade out poleward (`CLOUD_DATA_LAT`).
  Clouds are illustrative, not current weather — UI says so.
- **Stars:** procedural decorative star field (not a catalog).
- **Aurora:**
  - OVATION grid (360 x 181, lon 0..359, lat -90..90, 1 deg) uploaded as a float/byte DataTexture;
    GPU bilinear interpolation gives the continuous field. Handle the 359 -> 0 longitude wrap.
  - Value = forecast **probability (%)** of visible aurora, not brightness. Label it as such.
  - Rendered by ray-marching a spherical shell (`aurora.frag.glsl`) at half resolution in
    `scene/AuroraPass.ts`, composited additively before bloom. Curtain structure/motion is
    synthesized in geomagnetic coordinates. UI states that motion is illustrative and
    distribution/intensity come from NOAA. Brightness knob: `uGain` in `scene/layers.ts`.
  - Height at true scale (100–300 km; `AURORA_HEIGHT_EXAGGERATION = 1`, was 2.5 — user chose realism).
  - Dimmed on the sunlit side (real aurora is not visible in daylight).
  - Small threshold to suppress near-pole noise. Crossfade old -> new grid over a few seconds.
  - Both hemispheres.
- **NOAA data:**
  - Fixed endpoints only (constants, never user-controlled):
    - `https://services.swpc.noaa.gov/json/ovation_aurora_latest.json` (~920 KB; keys
      `Observation Time`, `Forecast Time`, `Data Format`, `coordinates`, plus extra `type` — ignore
      unknown keys)
    - `https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json` — official 3-hourly Kp,
      array of objects `{time_tag, Kp, a_running, station_count}`; `time_tag` has no zone, treat as UTC.
  - Validate strictly (types, ranges, grid completeness); reject the whole payload if invalid.
  - Refresh ~every 5 min with backoff on failure; abort with timeout.
  - Keep the last good forecast in localStorage; show its age. Mark data stale when Forecast Time
    is well in the past.
  - Display distinctly: NOAA observation time, NOAA forecast time, last successful fetch (local),
    current UTC. Never show invented or unavailable values — show "unavailable" instead.
  - User-facing errors are generic; no stack traces or raw error text in the UI.
- **Security:** CSP + security headers in `nginx.conf` (Docker) and `vercel.json` (future Vercel) —
  keep both in sync. CSP baseline: `default-src 'self'; connect-src 'self'
  https://services.swpc.noaa.gov; img-src 'self' data: blob:; script-src 'self'; style-src 'self'
  'unsafe-inline'` (tighten if possible); no `unsafe-eval`. No `dangerouslySetInnerHTML`.
- **Docker:** multi-stage build (pinned Node LTS alpine -> `nginxinc/nginx-unprivileged:alpine`,
  non-root, port 8080), `/healthz` endpoint + compose healthcheck. No secrets in image layers.
- **Future web version:** native Vercel static build (`npm run build` -> `dist/`). Not deployed until
  the user orders it.

## Gotchas

- Shader edits hot-swap the module but the scene is created once: reload the page to see them.
- `window.__earth` exposes the scene in dev builds only (for debugging uniforms/camera).
- Dynamic resolution only steps the pixel ratio down (cap 2 on 8K tier / 1.5 otherwise, floor 1.0) when FPS < 48.
- The in-app browser pane caps rAF at ~30 Hz; don't judge FPS there.
- The 8K cloud source TIFF (SVS #4439, 8192 frames) uses associated alpha: multiply RGB by alpha when
  converting, otherwise clouds come out white.
- Vercel Web Analytics (`<Analytics />` in `App.tsx`) only works on Vercel; locally its script 404s.

## Verification

Before calling work done: production build passes in the container, `docker compose up --build`
serves at :8080 with healthy status, no console errors, aurora renders with live data and the app
degrades gracefully with NOAA blocked.
