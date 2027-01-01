# API contracts

JSON over same-origin HTTPS. App Router route handlers, Zod at boundary, server-only services. Contracts below describe implemented endpoints unless marked proposed.

## Pages
/ landing; /create create; /access code access; /s/[slug] public street; /my-street private view; /my-street/messages list; /recover request; /recover/verify confirmation; /privacy; /terms. Owner pages enforce session; invalid sessions redirect to /access.

English page equivalents use `/en` before the path (`/en`, `/en/create`, `/en/s/[slug]`, and so on). Existing Arabic links remain valid. `/api/*` paths are never language-prefixed. Safe API error codes are localized by the UI; `Accept-Language` is allowlisted to Arabic or English for verification/recovery email copy and direct locale-specific confirmation links.

## Shared conventions
Success: { data: ... }. Error: { error: { code, message, fieldErrors? }, requestId? }. Localize safe errors on client; do not leak exception messages. Status 400 validation, 401 missing/invalid session, 403 unauthorized or CSRF, 404 not found, 409 capacity/conflict, 429 throttled + Retry-After, 500 generic.
Mutations accept JSON, enforce origin/CSRF where applicable. Use Idempotency-Key for creation/submission. Private/auth responses Cache-Control: no-store. Public projections explicit allowlist.

## Public and auth endpoints
| Method / path | Input | Success / behavior |
|---|---|---|
| POST /api/streets | ownerName, email?, customization? | 201 { publicSlug, ownerName, accessCode, emailVerificationPending }; set owner session; accessCode only once; optional appearance is strictly validated and saved at creation |
| GET /api/streets/[slug] | slug | 200 public street DTO |
| POST /api/streets/[slug]/decorations | type, color, senderName?, isAnonymous, message | 201 public ornament DTO + count; server assigns slot |
| POST /api/auth/access | publicSlug, accessCode | 200 { publicSlug }; set session cookie; generic invalid-credentials response. `publicSlug` accepts current 12-character and legacy 24-character values. |
| POST /api/auth/email/request | email | owner only; send verification to pending address; generic acknowledgement |
| POST /api/auth/recover | email | 202 neutral response regardless of existence; send only to verified addresses |
| POST /api/auth/verify | token, purpose | consume one-time token after confirmation; verify email (owner-bound) or recover (rotate code, revoke sessions, issue fresh session + code once) |
| POST /api/auth/logout | none | revoke session, clear cookie, 204 |

Public street DTO:
```json
{
  "publicSlug": "example-slug",
  "ownerName": "محمد",
  "layoutVersion": "v1",
  "theme": "default",
  "customization": {"buildingPalette":"sand","atmosphere":"night","facadeStyle":"arches","characterPreset":"none","characterColor":"gold"},
  "decorationCount": 1,
  "decorations": [{"id":"example-id","slotId":"rope-1-01","type":"lantern","color":"gold"}]
}
```
No message, senderName, email, accessCode, internal owner ID or openedAt in public response. The customization object contains only allowlisted appearance enums. Never trust client slot IDs. Enum colors proposed: gold, terracotta, emerald, cream, blue; type list in 3D_SCENE.md.

## Owner endpoints
| Method / path | Input | Success / behavior |
|---|---|---|
| GET /api/me/street | session | owner summary with unlock state and up to 200 decoration previews `{id,slotId,type,color,senderName,isAnonymous}`; no message text or raw code; private no-store |
| PATCH /api/me/street | {buildingPalette,atmosphere,facadeStyle,characterPreset,characterColor} | authenticated owner only; same-origin required; validates enums, saves street appearance and returns saved values |
| GET /api/me/messages | session | returns separate Ramadan and Eid `{locked,unlockAt,count}` states; message arrays with up to 200 owner messages are included only for each unlocked reveal |
| PATCH /api/me/messages/[id] | {opened:true} | only after that decoration's releaseAt, server sets openedAt once, own message only |
| DELETE /api/me/messages/[id] | session | 204; delete owned decoration/message, free slot; before unlock permitted by ornament metadata, with confirmation |

For tapping ornaments, owner list or an owner-only message detail endpoint may lazily fetch a single message; apply identical authorization/unlock policy. Cross-street IDs return not-found; client-supplied street ownership ignored. Missing users, validation and auth failure tested. Before unlock, the authenticated owner summary may contain sender names and ornament metadata. Message bodies remain absent from network responses, SSR markup, RSC payloads and prefetched data until unlock. Public responses never contain sender names.

## Time and sharing
Use ISO UTC timestamps, serverNow to display countdown; client clock never unlocks server. Share canonical public URL only, no recovery or access credentials. New recovery links carry the opaque token in a URL fragment (not sent to the server); the client removes it from browser history before confirmation. Legacy query-token links are accepted for compatibility. Suppress referrer/logging; GET does not redeem.

## Admin analytics endpoints
| Method / path | Input | Success / behavior |
|---|---|---|
| GET /api/admin/session | signed admin cookie | 200 `{ authenticated }`; validates the cookie against the singleton admin account and does not query analytics data |
| POST /api/admin/session | `{ email, password }` | same-origin, durable IP/email rate-limited; 200 `{ authenticated: true }` and a 30-minute admin cookie, 401 generic credential failure |
| DELETE /api/admin/session | same-origin request | clears the admin cookie |
| GET /api/admin/credential/status | none | 200 `{ activated }`; reports whether first activation has completed |
| POST /api/admin/credential/otp | `{ purpose: activation\|reset }` | same-origin, durable rate-limited, neutral 202 acknowledgement; sends a 10-minute code to configured `ADMIN_EMAIL` only when that purpose is applicable |
| POST /api/admin/credential/complete | `{ purpose, code, password }` | same-origin, rate-limited; consumes a valid one-use code and activates or changes the admin password |
| GET /api/admin/metrics?days=7\|30\|90 | signed admin cookie | aggregate street/decor counts, verified-email count/rate, unlock state/date and zero-filled daily street/decor series in `Africa/Cairo`; 401 without admin auth, 400 for an unsupported period |
| POST /api/admin/unlock | `{ date: YYYY-MM-DD }`, signed admin cookie | same-origin; schedules Ramadan midnight Africa/Cairo as UTC, future date only, requires a later Eid schedule, refuses changes after opening |
| POST /api/admin/eid-unlock | `{ date: YYYY-MM-DD }`, signed admin cookie | same-origin; schedules Eid midnight Africa/Cairo as UTC after the Ramadan date, future date only, refuses changes after opening |

Admin session, credential, and metrics responses are `private, no-store`. Admin credentials and OTP delivery are bound to server-configured `ADMIN_EMAIL`; the separate `GMAIL_USER` setting authenticates the SMTP sender. Clients cannot choose either address. Passwords are stored as salted scrypt digests; OTPs are stored as HMAC digests and expire after 10 minutes, with five guesses maximum and one successful use. Password reset changes the cookie-signing input and invalidates all existing admin sessions. Admin metrics responses contain no per-street or per-decoration records, message bodies, identities, emails, slugs, IDs, codes, sessions, or tokens. `verifiedEmailRate` divides verified addresses by streets with a recovery address; it is zero when the denominator is zero.
