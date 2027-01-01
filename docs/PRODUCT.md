# Product — Haratna | حارتنا

## Vision
Ramadan is more beautiful with people. Haratna creates a small digital Egyptian street that grows brighter as friends decorate it and leave personal greetings, memories, or wishes. It is a seasonal social experience, not a game, chat network or full virtual world.

## Audience and job
Egypt-first, Arabic-speaking friends, students, families, Egyptians abroad and social-media users; later MENA. Help people send meaningful greetings without installing an app or creating visitor accounts, and keep a personal Ramadan memory.

## Agreed direction
- A shared, original miniature Egyptian street (two or three houses, balconies, strings of decorations, warm lanterns).
- Drag left/right to rotate it and discover decorations: one small orbitable scene, not walking around a world.
- Procedural 3D built with code. No Blender or external 3D assets required for MVP.
- Shareable public link. Guests choose a decoration, write a message and hang it.
- Owner gets a private access code and may add an email (including Gmail) for recovery. No password or mandatory Google account.
- New streets use a 12-character public slug and an eight-character owner code shown as two groups; owners enter both to sign in. Legacy 24-character slugs and 26-character codes remain supported.
- Private message text is accessible only to the owner after the seasonal reveal. The owner may see sender names on ornaments before reveal; guests never see sender identities. The reveal is configured by operator.
- Decorations sent before the Ramadan opening reveal on that date. Decorations sent during Ramadan are held for a separately configured Eid reveal. After Eid opens, the owner can open any decoration from the scene or review Eid messages one by one in oldest-to-newest order.
- Arabic mobile-first, warm nostalgic Egyptian identity, simple interaction.

## Core loop
Preview and create street → save private code → share public link or street image → friend opens it → chooses ornament and leaves message → street gains visible ornament → owner sees ornaments and sender names → owner reads message text after unlock → visitor creates own street.

## Scope
| Priority | Features |
|---|---|
| P0 | Create/share street, code access, optional verified email recovery, public scene, drag orbit, decoration picker, guest message submission, private reveal/list, owner deletion, accessible mobile fallback |
| P1 | Countdown, privacy-conscious analytics, improved sharing preview, quality improvements, private read-only admin growth dashboard using aggregate database counts only |
| P2 | More appearance presets and optional original/licensed ambience |
| P3 | Voice messages, avatars, family streets, annual archives |

No public message feed, chat, followers, payments, mandatory auth for guests, multi-world navigation, complex 3D assets, or realtime infrastructure for MVP.

## Proposed defaults to approve
- First version has one street per creation, no account linking across streets; recovery can return access to each eligible street without revealing account existence publicly.
- 6 ornament types and 200 stable decoration slots; reject new submissions at capacity while preserving the draft (3D_SCENE.md).
- Ramadan and Eid message unlock dates are scheduled by the authenticated admin dashboard at midnight Africa/Cairo time. Eid must follow the Ramadan opening. The server stores UTC and rejects edits after each opening. Never hard-code predicted lunar dates.
- Email optional; users without a verified email cannot recover a lost code automatically.
- Arabic Egyptian UI is the default at existing URLs; complete English UI is available at matching `/en` URLs. The language switch preserves the page and public slug. This bilingual release direction was approved on 2026-12-26.
- Ramadan 2027 target; launch date and retention policy need owner approval.

## Success
Prioritize successful creation, share, guest submission, second visit, and owner reading. Visual delight must not reduce mobile usability. Metrics in ANALYTICS.md are measurement proposals, not live results.
