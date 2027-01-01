# Functional requirements

## User roles
- Guest: view public street, send decoration, share, create own street; no login.
- Owner: session authenticated to exactly one street, see public scene plus own private messages when unlocked; mark read, remove own received messages, sign out.
- Operator: configure unlock, handle abuse and lifecycle using restricted operational procedures; no admin UI in MVP.

## Core user stories and acceptance criteria

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-01 | Landing | Hero shows street or fallback; primary “اعمل حارتك” and secondary “ادخل بكودك”; usable before 3D finishes. |
| FR-02 | Create | Name required (1–40 chars), optional email, live preview of allowlisted appearance choices; server validates and generates a 12-character public slug and an eight-character private code, creates session, returns code only once; duplicate submission protected. |
| FR-03 | Sharing | Show the private code first with an explicit saved-code continuation step. Share the public link or download an original street image with no private data; native link share and copy alternatives remain available. Never share the code. |
| FR-04 | Public street | Anyone with slug can view name, decoration count and public ornament geometry; missing slug renders friendly not-found; private message content/identity absent from payload. If the same browser has a valid owner session for this slug, opening the public link takes the owner to their private street. |
| FR-05 | Rotation | Mouse/touch drag horizontally, full 360°, smooth damping, reset; no pan or free walk; keyboard/list alternative; mobile page can scroll outside canvas. |
| FR-06 | Decoration | Choose allowed type and palette color; preview; sender name or anonymous, message (1–500 chars), confirmation; server chooses next slot atomically; update count/scene on success. |
| FR-07 | Access code | Enter the public slug or paste the public street link with the private eight-character code on /access; normalize and verify on server; generic failure, durable throttling, secure session cookie. The public slug is not secret. Successful access routes to /my-street. |
| FR-08 | Email verification/recovery | Optional email confirmation; verified email can request one-time recovery link; generic responses; confirm before token redemption, then session and new code if rotating. Unverified email cannot recover. |
| FR-09 | Owner view | Owner sees one full-height immersive hero with the scene taking about two thirds of desktop width on the left and a compact details rail on the right; phones keep the scene full-bleed with a compact overlay in the same hero. The rail has lock/count status, share and message actions, optional recovery-email verification and sign out. Sharing opens a dialog with the public link and street image action. The message action opens a side drawer on desktop or bottom sheet on phones. The owner sees ornaments and sender names in a tooltip or accessible list before unlock, but no message text. After unlock, selecting a decoration opens its private message. No secret code reread. |
| FR-10 | Reveal | Server controls separate Ramadan and Eid UTC unlocks. The authenticated admin sets both future opening days in Africa/Cairo time, with Eid after Ramadan; the server prevents edits after each opening. Decorations submitted before Ramadan use the Ramadan reveal; those submitted during Ramadan use Eid. Before each reveal, its message text is absent; only the authenticated owner sees sender names. Guests never receive sender names or messages. After reveal, tapping an ornament opens its message and persists read status. The owner can also start or resume an oldest-to-newest Eid message sequence with one modal per decoration. |
| FR-11 | Remove | Owner can remove an ornament/message after confirming; deletion authorized and frees its slot; messages are never publicly displayed. No in-product report flow is planned. |
| FR-12 | Fallback | If WebGL unavailable, scene fails or device has reduced motion, provide pleasant static/free-motion alternative with decoration list and same actionable flows. |
| FR-13 | Privacy & exit | Privacy info, clear recovery limitations and sign out; no secret values in share, URLs, logs or analytics. |
| FR-14 | Bilingual experience | Every page and state is available in Egyptian Arabic at existing URLs and English under `/en`; correct `lang`, RTL/LTR, locale-aware links, sharing, validation and recovery email; user text is preserved with automatic direction. |

## Flows
Owner create: landing → short form → success (copy link, save code, optional email verification) → dashboard → invite friends.
Guest: public link → orbit → add decoration → pick type/color → message/name or anonymous → submit → success → share/create own.
Owner return: access code or verified-email recovery → private dashboard → lock explanation OR open messages.
Recovery: request email → generic confirmation → follow one-time link → confirm → create session; optionally rotate code, show new code once and revoke old sessions.

## UI state matrix
| Surface | Loading | Empty/locked | Error and recovery | Success |
|---|---|---|---|---|
| Create/access/recover | Disable duplicate actions, accessible status | Required fields / code guidance | Field errors, network retry, generic auth error | Share / dashboard / neutral email result |
| Scene | Poster or skeleton with fixed height | Base street, no decorations | Fallback and retry | Orbitable scene |
| Decoration form | Pending submit | Pick default or prompt selection | Inline validation, rate limit, capacity or network error; preserve draft in memory | Ornament added, updated count |
| Owner messages | Skeleton | No messages or locked explanation | Safe error + retry, expired session → access | Unread/read indicators and message dialog |

## Proposed limits
Name 40 chars, message 500 chars; trim whitespace, permit Unicode/Arabic, reject empty messages, control chars and invalid types. Treat text as plain text. Anonymous sender stored as null. Only predefined colors/types. Enforce server limits; client mirrors validation. No edit or attachments. See API.md and SECURITY.md for authoritative contracts.

## Search and sharing
The homepage is indexable in both languages with language-specific canonical and reciprocal alternates. Creation, access, recovery, owner and public street pages are `noindex` for launch; public street links remain shareable with generic localized previews. Do not include messages, sender names, credentials, tokens, or email in preview metadata or images. Revisit public-street indexing only after an explicit privacy decision.
