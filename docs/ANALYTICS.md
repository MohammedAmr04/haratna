# Analytics and product learning

The private admin dashboard reports aggregate counts derived from existing Street, Decoration, and email-verification records. Counts and daily activity describe rows that still exist; deleted decorations are not retained in the historical totals. It does not expose user-level data, message content, or analytics events. It cannot measure page visits or share clicks; those require the event tracking choices below and are not inferred from database counts.

Goal: learn whether the creation → sharing → decoration → return loop works, not collect personal messages. Proposed P1 PostHog, Sentry for redacted technical errors. Enable only after privacy decisions and consent/notice review, disable autocapture/session replay initially. No third-party tools on access/recovery screens carrying secrets.

## Event taxonomy
| Event | Trigger | Allowed properties |
|---|---|---|
| landing_viewed | landing rendered | none |
| create_street_started | open create form | entry source category |
| street_created | creation API success shown once | none |
| share_clicked | share intent | channel category, surface |
| street_visited | public view | none |
| scene_interacted | first meaningful drag or keyboard rotation per visit | input category |
| scene_rotated | first meaningful rotation per visit | input type |
| decoration_started | picker opened | surface |
| decoration_selected | confirmed type selection | type, palette color |
| decoration_submitted | decoration API success | type, color |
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

## Initial client integration
The implementation sends allowlisted `landing_viewed`, `create_street_started`, `street_created`, `share_clicked`, `street_visited`, `scene_interacted`, `decoration_started`, `decoration_selected`, and `decoration_submitted` through PostHog's capture endpoint. It captures only the small enum properties passed at the call sites. No URL or referrer is sent. Person profiles are disabled. There is no PostHog SDK, autocapture, or automatic pageviews/pageleaves.

Microsoft Clarity loads only after explicit opt-in and only on `/`, `/create`, `/en`, and `/en/create`. All form values and the private owner code are marked for masking. Clarity consent is withdrawn on opt-out and on navigation to public street, owner dashboard, access, or recovery routes. Configure IP handling and data retention in the PostHog project before adding its token to Vercel.

Capture remains off until a visitor explicitly opts in through the localized privacy notice. On first opt-in, the current page-entry event is sent once so the funnel does not lose its first step while waiting for consent. The choice is stored locally under a new consent version and can be changed from the privacy button. PostHog is inactive unless both `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` and `NEXT_PUBLIC_POSTHOG_HOST` are set. Clarity is inactive unless `NEXT_PUBLIC_CLARITY_PROJECT_ID` is set. Do not add private API keys or database URLs to client environment variables.

PostHog events are not sent on `/access`, `/recover`, `/recover/verify`, `/my-street`, or their `/en` counterparts, where credentials or private messages can appear. Clarity is restricted to `/`, `/create`, `/en`, and `/en/create` and is stopped on navigation elsewhere.

The same exclusions apply to `/en/access`, `/en/recover`, `/en/recover/verify`, and `/en/my-street`. If consented, Clarity may run on `/en` and `/en/create` only, with the same field masking and privacy conditions. Consent copy is localized, but the stored consent choice remains the same across languages.
