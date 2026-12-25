# Analytics and product learning

Goal: learn whether the creation → sharing → decoration → return loop works, not collect personal messages. Proposed P1 PostHog, Sentry for redacted technical errors. Enable only after privacy decisions and consent/notice review, disable autocapture/session replay initially. No third-party tools on access/recovery screens carrying secrets.

## Event taxonomy
| Event | Trigger | Allowed properties |
|---|---|---|
| landing_viewed | landing rendered | locale, coarse device class |
| create_street_started | open create form | entry source category |
| street_created | server creation success once | coarse device class |
| share_clicked | share intent | channel category, surface |
| street_visited | public view | coarse device class |
| scene_rotated | first meaningful rotation per visit | input type |
| decoration_started | picker opened | surface |
| decoration_selected | confirmed type selection | type, palette color |
| decoration_submitted | server persisted once | type, color, capacity band |
| access_code_used | successful owner return only | method category |
| message_opened | server first read after unlock | count band, no content |
| create_own_clicked | guest taps create own | surface |
| scene_load_failed | fallback shown | coarse error category |
| operation_failed | safe application error | operation, error code |

Use allowlisted props, random anonymous analytics identifier only when authorized; avoid raw slug, email, name, exact message IDs, messages, access code/token, full URLs, referrer query, fingerprinting and input DOM capture. Redact error stack context/breadcrumbs. Privacy-preserving aggregate server telemetry may be used when consent not granted, subject to policy. Do not use raw personal data for cross-device tracking. Deduplicate server success events by event/resource internally without transmitting resource identifiers.

## Funnels / questions
- Landing → create started → created: conversion, friction/errors.
- Created → share intent: share CTA discoverability (intent is not confirmed share delivery).
- Public visit → decorate started → submitted: guest flow completion.
- Created street → at least one decoration: activation (compute aggregate in DB without message content).
- Submitted decorations per active street; first-decoration latency.
- Owner return → message opened after unlock: retention/reveal.
- Guest create-own: referral loop.
- Scene error/fallback rate, FPS sampling in dev tests, mobile LCP/INP/CLS.

Define windows: same session for form funnel, 7 days from creation for activation, first 7 days after unlock for return/reveal. Report counts and rates with sample sizes, compare mobile/desktop. Proposed goals (hypotheses): >70% started→created, >50% started→submitted, >40% streets receive decoration, <2% scene failures; revise with data. No actual measurements yet.

## Validation
Test event names once per success; simulate failure/retry, verify redaction, disabled analytics and no effect on product availability. Never track each drag frame or message text.
