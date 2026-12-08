# Aurora Earth

A photorealistic, interactive 3D Earth in deep space with real-time day/night lighting, city
lights, clouds, an atmospheric rim and an animated aurora driven by the **NOAA SWPC OVATION**
aurora forecast.

Built with React, TypeScript, Vite, Three.js and custom GLSL shaders. Static frontend only: no
backend, database, authentication or API keys.

---

## Quick start (Docker only — nothing installed on the host)

Requirements: Docker Desktop (or Docker Engine + Compose v2).

**Production-like build** (multi-stage: Node build → non-root nginx):

```bash
docker compose up --build
```

Open **http://localhost:8080**. The container has a health check on `/healthz`; check it with
`docker compose ps`.

**Development server** with hot reload (source is bind-mounted, `node_modules` lives in a Docker volume):

```bash
docker compose --profile dev up dev
```

Open **http://localhost:5173**.

> Shader (`.glsl`) edits are hot-swapped as modules, but the three.js scene is created once.
> Reload the page to see shader changes.

If file changes are not picked up (rare with Docker Desktop), enable polling:
`DEV_POLLING=1 docker compose --profile dev up dev`.

**Tooling** (all inside the container):

```bash
docker compose run --rm dev npm run check        # type-check + unit tests
docker compose run --rm dev npm run build        # production build into dist/
docker compose run --rm dev npm run audit:prod   # npm audit, fails on high/critical in runtime deps
docker compose run --rm dev npm audit            # full audit incl. dev dependencies
docker compose run --rm dev npm install <pkg>    # change dependencies (updates package-lock.json)
```

Both services publish their ports on `127.0.0.1` only, so they are not reachable from the local network.

Stop everything with `docker compose down`. To also drop the dependency volume, run
`docker compose down -v`.

---

## What you are looking at

| Layer | Source | Live? |
|---|---|---|
| Day surface | NASA Blue Marble Next Generation, Dec 2004, topography + bathymetry (2K/4K/8K) | Static |
| City lights | NASA Black Marble 2016 (VIIRS); the lights are extracted from the base map | Static |
| Clouds | NOAA CPC global merged IR cloud layer, via NASA SVS (one frame) | **Static, illustrative** |
| Sunlight / terminator | Solar position computed locally from current UTC | Real time |
| Atmosphere | Analytic limb-scattering shader | — |
| Aurora location & intensity | NOAA SWPC OVATION forecast | Every ~5 min |
| Aurora curtain shapes & motion | Procedural (GLSL) | **Synthetic** |
| Your location: chance of aurora | OVATION value at your 1° grid cell + locally computed Sun elevation | Every ~5 min |
| Sun | Disc at its real direction and angular size (~0.53°), faint glare | Real time |
| Stars | Procedural random field | Decorative |

### Honesty notes (also shown in the UI)

- **OVATION is a forecast model**, not an observation of individual auroral curtains. Each value is
  the *probability (%) of visible aurora* at that grid point, valid at the "Forecast Time". The UI
  labels it as "peak aurora probability", not as brightness.
- **Curtain structure and movement are synthesized.** Folds, rays and flicker are procedural and
  aligned with geomagnetic latitude so they follow the oval. *Where* aurora appears and *how bright*
  it is come entirely from the NOAA grid.
- **Height is to scale.** The aurora occupies its real altitude band of roughly 100–300 km, so from
  far away it appears as a thin glowing band, as it does from space. (`AURORA_HEIGHT_EXAGGERATION`
  in `src/scene/layers.ts` can raise it for a more dramatic look.)
- **Aurora is dimmed on the sunlit side**, as in reality.
- **Clouds are a static satellite-derived layer**, not today's weather. The source covers about
  ±58° latitude, so clouds fade out towards the poles.
- **Timestamps:**
  - "Current UTC" is local rendering time.
  - "Aurora forecast for" is NOAA's Forecast Time.
  - "Based on observation" is NOAA's Observation Time.
  - "Last successful update" is when this browser last fetched valid data.

---

## Data sources

| Data | Endpoint | Notes |
|---|---|---|
| OVATION aurora forecast | `https://services.swpc.noaa.gov/json/ovation_aurora_latest.json` | ~0.9 MB; 360 × 181 grid (lon 0–359 E, lat −90–90, 1°) |
| Planetary Kp (3-hourly) | `https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json` | Array of `{time_tag, Kp, a_running, station_count}`; `time_tag` is UTC without a zone suffix and marks the start of the 3-hour interval |

Both endpoints send `Access-Control-Allow-Origin: *`, so the browser fetches them directly.

### Data handling

- **Fixed endpoints.** URLs are compile-time constants (`src/data/endpoints.ts`), never derived
  from user input. CSP `connect-src` allows only `'self'` and `https://services.swpc.noaa.gov`.
- **Fetch settings:** 20 s timeout, no credentials, no referrer, redirects rejected, and responses
  over 5 MB refused before parsing.
- **Strict validation** (`src/data/ovation.ts`, `src/data/kp.ts`):
  - OVATION: exact grid size; integer coordinates in range; values 0–100; no duplicate cells;
    parseable timestamps; forecast not implausibly far in the future. Any failure rejects the
    whole payload.
  - Kp: the newest row with a valid timestamp and 0 ≤ Kp ≤ 9 is used. Both the current and the
    legacy array formats are accepted.
- **Refresh:** every 5 minutes, separate from the render loop; every 15 minutes after 20 minutes
  without user interaction.
  - Backs off 30 s → 1 min → 2 min → 4 min on failure.
  - Pauses while the tab is hidden and refreshes on return or when the browser comes back online.
- **NOAA unavailable:**
  - The last good forecast stays on screen and the status shows "retrying".
  - The last good forecast is also kept in `localStorage`, re-validated on load and shown with its
    age, so a reload during an outage still shows it.
  - If no data has ever loaded, values show "Unavailable". Nothing is invented.
- **Smooth updates:** new grids cross-fade on the GPU over 4 s.
- **Error display:** users only see generic status text. Raw errors are logged to the console in
  development builds only.

---

## Privacy

- **No cookies and no advertising trackers.**
- **Vercel Web Analytics** (`<Analytics />` in `src/App.tsx`) collects anonymous, cookie-free
  page-view statistics on the Vercel deployment. It loads from the same origin
  (`/_vercel/insights/`), so the CSP needs no changes. Locally (Docker/Vite) the script is
  unavailable and simply fails to load.
- **Vercel** (hosting) and **NOAA** (data, fetched directly by the browser) both see visitors' IP
  addresses.
- **Browser storage:** the last valid forecast is kept in `localStorage` in the visitor's own
  browser.
- **Location (opt-in):** the browser's position is requested only when the visitor presses
  "Use my location" (or they click a spot on the globe instead). It is rounded to the 1° forecast
  grid at once, kept only in memory for the page session, and never stored or sent anywhere: the
  aurora % and day/night state are computed in the browser. `Permissions-Policy` allows
  `geolocation=(self)` only.

The in-app "Data & privacy" section of the forecast panel states the same.

---

## Architecture

```
src/
  astro/sun.ts            Solar declination, equation of time, subsolar point (NOAA/Meeus)
  geo/coords.ts           Earth-fixed frame convention, lat/lon <-> vector, geomagnetic rotation
  data/                   Endpoints, fetch wrapper, validators, localStorage cache, polling hook
  scene/EarthScene.ts     Renderer, camera, OrbitControls, post-processing, frame loop
  scene/layers.ts         Earth, clouds, atmosphere, aurora shell, sun, stars (created once)
  scene/AuroraPass.ts     Half-resolution aurora ray-march pass, composited additively
  shaders/*.glsl          Earth day/night, clouds, atmosphere, aurora ray-march, shared noise
  components/             TopBar, InfoPanel, ControlBar, EarthView (React UI)
```

**Coordinate frame.** Everything is rendered in an Earth-fixed frame:
- +Y is the North Pole, +X is (0°, 0°) and −Z is (0°, 90° E).
- The Sun direction is the computed subsolar point.
- Auto-rotation orbits the *camera*, so lighting always matches real geography.

**Aurora rendering.**
1. The OVATION grid is uploaded as a 360×181 `R8` texture (longitude wraps 359° → 0°). The GPU's
   bilinear filtering turns it into a continuous field.
2. A spherical shell is ray-marched between the 100 km and 300 km altitudes (true scale), using
   14–64 adaptive steps with per-pixel jitter.
3. Each sample's emission is the forecast intensity × a procedural curtain pattern in geomagnetic
   coordinates × an altitude profile:
   - green O I 557.7 nm low down
   - a cyan transition
   - faint violet at the top and along the lower edge
4. It renders at half resolution and is added before bloom.

**Performance.**
- Geometry, textures and materials are created once; per frame only uniforms change.
- **Texture tiers:** 2K on phones and small screens; 4K first on larger screens. Capable desktops
  (8192 px texture support, a fine pointer, and ≥ 8 GB memory where the browser reports it) then
  swap to 8K in the background, about 7.5 MB extra. The swap uploads one texture per frame.
- **GPU memory:** city-light and cloud maps are uploaded as single-channel R8 textures, so 8K
  needs about 270 MB of GPU memory in total.
- **Pixel ratio:** capped at 2 on the 8K tier and 1.5 otherwise. Downscale-only dynamic
  resolution steps it towards 1.0 if the frame rate stays under 48 FPS.
- **Anisotropic filtering** is up to 16x.

---

## Security

- **No secrets.** None exist, and none are accepted at build time. Only `VITE_`-prefixed variables
  would reach client code, and the app uses none. `.env*` files are git- and docker-ignored.
- **Dependencies** are pinned via `package-lock.json` and installed with `npm ci` in the image.
  Check them with `npm run audit:prod` (high/critical in runtime deps fail) and `npm audit`.
- **Docker:**
  - The multi-stage build ships only `dist/` and the nginx config.
  - The runtime image is `nginxinc/nginx-unprivileged:1.30-alpine` (pinned by digest),
    running as uid 101.
  - Compose runs it with a read-only root filesystem, a `tmpfs` `/tmp`, all capabilities dropped
    and `no-new-privileges`.
  - The Docker socket is never mounted.
- **HTTP headers.** These are set in `nginx/security-headers.conf` and mirrored in `vercel.json`;
  keep the two in sync.
  - Strict CSP: `default-src 'self'`, `script-src 'self'`, `style-src 'self'`, no `unsafe-eval`,
    `connect-src` limited to NOAA, `object-src 'none'`, `frame-ancestors 'none'`.
  - `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP and
    CORP.
  - HSTS is added only on Vercel (HTTPS).
- **nginx** hides its version, allows only GET/HEAD, doesn't serve dotfiles and limits request
  bodies to 1 KB.
- **No HTML injection.** No `dangerouslySetInnerHTML`. All NOAA data is rendered as text after
  validation.
- **No source maps** in production builds.


---

## Deployment to Vercel

The app is a plain Vite static site, so Vercel's native build works without containers.

**`vercel.json` sets:**
- install command: `npm ci`
- build command: `npm run check && npm run build`
- output directory: `dist/`
- the same security headers as nginx, plus HSTS
- cache rules

`package.json` pins `engines.node` to `26.x`, matching the Docker images.

**Recommended account and project settings:**
- 2FA on GitHub and Vercel
- branch protection on `main` (required CI)
- Deployment Protection for preview deployments
- spend or usage alerts in Vercel

**Steps:**

1. Push the repository to GitHub (private is fine). CI (`.github/workflows/ci.yml`) runs
   type-check, tests, build, `npm audit` and a Docker smoke test.
2. In Vercel, use **Add New → Project → Import** on the repository. The framework preset is
   detected as Vite. No environment variables are needed.
3. Let Vercel create a **preview** deployment first, then check it:
   ```bash
   curl -sI https://<preview-url>/ | grep -iE 'content-security|strict-transport|x-frame|referrer|permissions'
   ```
   Open the page and check that NOAA data loads and the console has no CSP errors.
4. Promote to production (or merge to `main`).

**Docker on Vercel:** `docker-compose.yml` is for local use only and is not deployed by Vercel. A
container-based deployment would need Vercel's own container offering and configuration; check
Vercel's current documentation before choosing that route. The native static build above is the
recommended path.

**Dependency hygiene:**
- Dependabot (`.github/dependabot.yml`) proposes weekly npm updates and monthly updates for GitHub
  Actions and the Docker base images.
- The base images are pinned by digest.
- The CI actions are pinned by commit SHA.

---

## Credits

- **Earth imagery:**
  - NASA Earth Observatory, Blue Marble Next Generation (Reto Stöckli, NASA GSFC)
  - NASA Earth Observatory, Black Marble 2016 (Joshua Stevens; Suomi NPP VIIRS data courtesy
    Miguel Román, NASA GSFC)
  - Cloud layer: NOAA Climate Prediction Center global merged IR, as published by the NASA
    Scientific Visualization Studio (SVS #4439)
  - NASA imagery is public domain; credit is requested.
- **Space weather data:** NOAA Space Weather Prediction Center (SWPC), OVATION Prime model and
  planetary K-index.
- **Typeface:** Overpass (Delve Fonts / Red Hat), SIL Open Font License 1.1, self-hosted from
  `src/assets/fonts/` (no third-party font requests).
- **Geomagnetic dipole pole:** IGRF-14 (approx. 80.8° N, 72.7° W, epoch 2025). Used only to orient
  the synthetic curtain structure.

Texture preparation (resize; light extraction `max(0, R − 0.9·B)`; cloud levelling) was done once
with ImageMagick in a throwaway container. The results live in `public/textures/`.
