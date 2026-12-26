# Phase 05 quality and security audit

Date: 2026-12-25

## Security checks

- Public street data is built from an explicit ornament allowlist. The guest response does not include message text, sender names, email addresses, access codes, sessions, or read state. JSON APIs set `private, no-store`.
- Owner message list/detail/open/delete derive the street from the server session. Locked responses include only the count, unlock timestamp, server time, and locked state. Integration checks cover a second owner's denied read and delete.
- Guest input uses a strict Zod allowlist, an 8 KB streaming body limit, control-character rejection, and plain React text rendering. There is no `dangerouslySetInnerHTML` use.
- Mutations check `Origin`; message requests use durable per-IP/street and street-wide limits. Integration tests cover concurrent placement, replay, capacity, and rate-limit rejection.
- Recovery pages send `no-referrer` and `private, no-store`. No analytics, session replay, autocapture, or external scripts are configured.
- Production response headers were inspected with local `curl -I`: CSP, `no-referrer` for recovery, `nosniff`, frame denial, restricted camera/microphone/geolocation, and no-store were present.

The current CSP allows same-origin scripts plus inline scripts and styles required by the current Next.js rendering setup. This limits external script sources but does not block injected inline scripts. Revisit nonce-based CSP when the rendering and cache tradeoff is acceptable; keep unsafe HTML insertion prohibited.

## Performance and browser evidence

- Code review found an extra temporary WebGL context created on every page load. That probe was removed. The active canvas now switches to the poster/list fallback after a real `webglcontextlost` event, and retry remounts the canvas.
- The R3F canvas keeps its existing capped DPR and one shared scene light. There is no automatic camera motion or animation loop added by this phase.
- A manual guest-to-owner flow was completed in the ChatGPT in-app browser on the shared Linux desktop: create a street, visit its public link, submit a decoration, enter the owner code, and open the private message. The delete confirmation appeared and was dismissed; the integration suite completed the authorized delete and verified slot reuse.
- The available browser screenshot was 1250 × 711 pixels. The page was served from localhost with no network throttling. The exact browser user-agent was not captured.
- No Android/iOS device, 320/390 px viewport, throttled network, FPS, LCP, INP, or CLS measurement was available. Those results are unmeasured, not passed.
- Reduced-motion behavior is covered by the existing CSS preference rule and no scene auto-motion; it was not exercised with an OS-level preference. WebGL loss fallback is implemented but not forced in a live browser during this audit.

## Verification

- `npx eslint src tests scripts next.config.ts` — passed.
- `npm run typecheck` — passed.
- `npm test` — 19 passed.
- PostgreSQL integration suite — 6 passed, including auth/recovery lifecycle, owner isolation and unlock, public projection, concurrent slots, idempotency, capacity, and durable limits.
- `npm audit` — 0 vulnerabilities.
- `npm run build` — passed with the test-only PostgreSQL environment.

## Remaining release work

- Obtain actual 320/390 px and Android Chrome/iOS Safari checks, plus representative low-network/low-power performance measurements.
- Decide whether to accept the rendering and caching cost of a nonce-based CSP before launch.
- Privacy notice and consent decisions are still needed before adding an analytics provider or any user-level event tracking.

## Immersive UI phase 1 review (2026-12-26)

- Replaced the framed scene with a full-viewport street canvas and floating brand, street count, orbit, and decoration controls. The landing message and actions sit over the lower side of the scene.
- Verified Arabic RTL and English LTR in the local Chromium browser at 390 px and 1440 px widths. A mobile RTL alignment issue in the decoration strip was found and fixed; the strip now remains inside the viewport in both directions.
- `npm run lint`, `npm run typecheck`, and `npm test` passed (37 tests). `APP_ORIGIN=https://haratna.example npm run build` passed; a build without `APP_ORIGIN` fails as designed by the production metadata guard.
- This was a desktop browser viewport check, not a physical Android/iOS device test. Camera framing, lighting, scene detail, and customization remain subsequent prompt phases.

## Immersive UI phases 2–4 implementation (2026-12-26)

- Portrait scene scaling keeps the stable ornament slots in place. Orbit now has bounded zoom; light intensity is lower; built-in lanterns and original preset characters move gently only when motion is allowed and the page is visible.
- Owner customization previews building palettes, facade details, atmosphere, character preset, and outfit color directly in the scene. Save uses a same-origin authenticated PATCH and only changes five appearance columns. The public street projection includes these allowlisted settings and continues to omit messages, sender identities, and read state.
- Added a forward-only additive Prisma migration with defaults for existing streets. No database migration was applied to a remote database during this implementation.
- Added unit coverage for the presentation helper and strict customization allowlist. `npm test` — 41 passed; `npm run typecheck` — passed after Prisma client generation.
- No physical mobile devices were available for this pass. Confirm responsive panel and character positioning in browser viewports before release.
