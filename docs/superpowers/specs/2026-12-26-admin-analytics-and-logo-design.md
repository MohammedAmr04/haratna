# Admin analytics and Haratna mark

## Intent

Give the product owner a private dashboard for understanding how Haratna is growing, while keeping every guest message and individual account detail private. Refresh the small brand mark shown beside “حارتنا” so it reads as a deliberate product identity at small sizes.

## Goals

- Show reliable totals for created streets and received decorations.
- Show daily street creation and decoration activity over a selectable period (7, 30, or 90 days), with lifetime totals kept visible.
- Show only aggregate recovery-email verification counts and rates.
- Protect the dashboard with an admin-only credential separate from owner street sessions.
- Keep the dashboard read-only and Arabic-first with English parity.
- Replace the current single-letter badge with an original, compact SVG mark based on a Cairo street doorway and a small Ramadan lantern/crescent; keep the existing wordmark text.

## Non-goals

- Viewing message text, sender names, owner names, individual email addresses, public slugs, access codes, or account/session/token records.
- Editing or deleting streets, decorations, owner settings, or unlock configuration.
- Measuring page visits, shares, referrals, or funnels. Those events are not currently recorded; collecting them would be a separate tracking and privacy decision.
- Adding a third-party analytics provider or database schema migration.

## Approaches

1. **Aggregate database analytics with a dedicated admin login (selected).** Read counts and daily creation activity directly from existing Street and Decoration rows. This gives accurate creation/submission metrics without event tracking, new paid services, or personal data in the response. The dashboard is read-only.
2. **Event analytics provider.** Add tracking for visits, shares, and flows through a service such as PostHog. This would answer behavior questions the current database cannot answer, but adds a provider, tracking consent/privacy work, and service configuration that the project has not approved.

## Data and behavior

- Dashboard cards show lifetime street count, lifetime decoration count, verified recovery-email count and rate, and the current unlock state/date if configured.
- The recovery-email verification rate is verified emails divided by streets that have an email address; streets without an email are not in the denominator.
- Two small charts show streets created per day and decorations added per day. Period selection is 7, 30, or 90 days; daily boundaries use `Africa/Cairo`; empty periods show a clear zero state.
- The response contains aggregates only. Do not return or render message bodies, sender/owner names, email addresses, slugs, row identifiers, access-code digests, session tokens/digests, recovery token data, rate-limit identifiers, or idempotency keys.
- Counts and charts must be computed in bounded database aggregate/group-by queries and returned with `Cache-Control: no-store`.
- `/admin` and `/en/admin` require a separate admin login. The API validates a dedicated server-only `ADMIN_DASHBOARD_SECRET`; successful login establishes a short-lived HttpOnly, Secure-in-production, SameSite=Strict admin cookie. Owner sessions never grant admin access. Login attempts are rate-limited; auth failure is generic. If the secret is unset, admin access is unavailable rather than open.
- The credential is not added to Git, a client bundle, an analytics event, or a URL. Production secret setup is an operator action documented in the release runbook; it is not part of code deployment without explicit release approval.
- The dashboard is excluded from indexing and must not prefetch aggregate APIs when unauthenticated.

## Brand mark

- Keep the word “حارتنا” as text for legibility and localization.
- Draw a small original vector mark: a simplified arched doorway/house with one warm lantern or crescent detail, using the existing gold and midnight palette.
- Use the same mark in the site header and SVG favicon. Preserve accessible naming through the existing header link; the decorative vector is hidden from assistive technology.
- Do not copy the screenshot mark or add image-generation assets, external downloads, or dependencies.

## Constraints and builder calls

- Existing architecture sends `/api/*` to the VPS service, so admin authorization and aggregate queries stay on that server; the browser never connects to PostgreSQL.
- Existing sessions are owner-of-one-street sessions, not a suitable global admin role. Use a distinct credential and cookie.
- No schema changes are needed. The schema already has Street and Decoration creation timestamps and email verification timestamps.
- Builder review asked how to define the verification rate and daily buckets. Use only streets with a recovery email as the denominator and Cairo-local day boundaries.
- Initial scope is analytics only. Any per-record inspection, message access, user data display, or mutating control requires a separate product/security decision.

## Acceptance

- A configured admin can log in, view accurate aggregate metrics and period charts, and log out.
- An unauthenticated request and an owner-only session cannot read admin metrics.
- Admin responses, HTML, RSC payloads, and logs contain no private message text, personal identifiers, or credentials.
- The dashboard works in Arabic RTL and English LTR, has loading/empty/error states, keyboard access, and readable contrast.
- The updated mark stays recognizable at header and favicon size and uses no raster image or extra dependency.
