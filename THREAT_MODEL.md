# Aurora Earth — quick threat analysis (MVP, Vercel static hosting)

Date: 2026-12-06. Scope: the public static site on Vercel. The local Docker setup is out of scope
except where it shares build inputs.

## System summary

- Static SPA (HTML/JS/CSS + 6 JPEG textures) served by Vercel's CDN. No backend, database,
  accounts, forms, cookies or secrets.
- The browser fetches two fixed public JSON endpoints from NOAA SWPC
  (`services.swpc.noaa.gov`) every 5 min (15 min when idle). It stores the last forecast in
  `localStorage`.
- Build: GitHub → Vercel build (`npm ci`, type-check, tests, `vite build`). Runtime dependencies
  are `react`, `react-dom` and `three`.

**Assets worth protecting:** site integrity (no injected script or content), visitors' privacy,
availability, the GitHub and Vercel accounts, and the hosting bill.

**Trust boundaries:**
1. Visitor browser ↔ Vercel CDN.
2. Browser ↔ NOAA (third-party data).
3. Developer ↔ GitHub/Vercel (supply chain and deploy).

## Threats and mitigations

| # | Threat | Likelihood / impact | Mitigations in place | Residual |
|---|---|---|---|---|
| T1 | **GitHub or Vercel account takeover** → attacker deploys a malicious site | Low / High | (Account security is outside the code) | **Medium**: see action A1 |
| T2 | **Malicious npm dependency or update** (build-time or runtime code) | Low / High | Only 3 runtime deps; `package-lock.json` + `npm ci`; `npm audit` in CI; Dependabot PRs need review; CI actions pinned by SHA; strict CSP limits exfiltration to NOAA only | Low–Medium |
| T3 | **XSS / content injection** | Very low / High | No user input; no `dangerouslySetInnerHTML`; React escapes text; CSP `script-src 'self'`, no `unsafe-inline`/`unsafe-eval`, `object-src 'none'`, `base-uri 'none'` | Low |
| T4 | **Malicious or malformed NOAA response** (huge payload, wrong types, script-like strings) | Low / Low–Medium | Fixed URLs; 5 MB cap; 20 s timeout; `redirect: 'error'`; strict schema/range validation that rejects the whole payload on any error; values only reach GPU textures and text | Low |
| T5 | **NOAA data is wrong, stale or unavailable** (integrity can't be verified, since NOAA doesn't sign responses) | Medium / Low | Staleness labels; distinct forecast / observation / fetch timestamps; last-good cache with age; nothing invented when missing | Accepted |
| T6 | **Clickjacking / embedding** | Low / Low | `frame-ancestors 'none'`, `X-Frame-Options: DENY` | Low |
| T7 | **Privacy**: visitor IPs seen by NOAA (direct fetch) and Vercel (hosting logs); `localStorage` use | Certain / Low | No cookies, analytics or trackers; `credentials: 'omit'`, no referrer to NOAA; disclosed in the in-app note | Accepted (disclosed) |
| T8 | **Information leakage** (source maps, stack traces, secrets) | Low / Low | No source maps; generic UI errors with console logs only in dev; no env vars or secrets exist | Low |
| T9 | **Downgrade / MITM** | Low / Medium | HTTPS on Vercel + HSTS; `upgrade-insecure-requests`; NOAA fetched over HTTPS | Low |
| T10 | **Traffic spike or abuse → cost or outage** (~3–5 MB per first visit) | Low–Medium / Medium | Static CDN; long cache headers on hashed assets and textures | **Medium**: see action A3 |
| T11 | **Preview deployments exposed** (unreviewed branches publicly reachable) | Medium / Low | — | See action A2 |
| T12 | **Legal / licensing** (imagery, data, hosting terms) | Low / Low | NASA/NOAA public-domain sources credited in the UI and README | See action A4 |

## Actions before going public

- **A1 (required):** Turn on 2FA (passkey or TOTP) for the GitHub and Vercel accounts. Keep
  collaborators to a minimum. Protect `main` (pull request + passing CI required). Deploy
  production only from `main`.
- **A2 (required):** In Vercel, enable Deployment Protection for preview deployments (Vercel
  Authentication).
- **A3 (recommended):** Set Vercel spend management / usage alerts. Note: the Vercel Hobby plan is
  for non-commercial use only.
- **A4 (recommended):** Choose the project license and repository visibility before making the
  repo public. `package.json` currently says `UNLICENSED`.
- **A5 (required, after first preview deploy):** Check the served headers and that the page works:
  `curl -sI https://<preview-url>/` should show the CSP, HSTS and the other headers. The NOAA fetch
  should work in the browser with no CSP errors in the console.

## Accepted risks

- NOAA data authenticity can't be verified cryptographically (T5).
- Visitors' IP addresses reach NOAA and Vercel (T7). This is disclosed.
- Synthetic aurora animation is a visualization choice, clearly labelled in the UI (not a
  security issue, but a trust/accuracy one).

## Revisit when

You add a backend or API proxy, analytics, user accounts, any third-party script or font, a custom
domain, or any write path (forms, comments).
