# Roadmap and release gates

Proposed 3 weeks for one developer assisted by Codex; estimate only, scene polish and security testing can extend it. First milestone validates concept before backend investment. Run prompts sequentially; review each output.

| Phase | Indicative days | Deliverable / acceptance gate |
|---|---|---|
| 01 Scene POC | 1–5 | Scaffold if needed; procedural houses, ropes, lanterns, six variants, orbit, clickable samples, mobile/fallback; visual review and real phone test |
| 02 Product UI | 6–9 | Arabic-first shell, all core screens with fixtures, responsive & accessible forms, loading/empty/error states; user-journey review |
| 03 Persistence & access | 10–13 | Prisma schema/migrations, street creation, cookie sessions, code access and verified email recovery, auth integration tests |
| 04 Decorations & integration | 14–16 | Public DTO, transactional slot allocation, owner unlock/read/delete, end-to-end create/share/send/access; no private leak |
| 05 Quality & analytics | 17–19 | Security review, browser and device tests, performance profiling and fallback, approved event instrumentation, regression fixes |
| 05a Bilingual SEO & sharing | After phase 05 review | Arabic/English route and flow parity, safe localized metadata, original social images, search exclusions, and responsive preview checks; review before release readiness |
| 05b Admin analytics | Approved product addition | Read-only aggregate dashboard, separate admin access, no private message or user-level detail, responsive Arabic/English UI, and final security review |
| 06 Release readiness | 20–21 | Staging smoke, backup/restore + migration plan, Ramadan unlock configuration, privacy/terms, monitoring and rollback; release only with approval |

## Test matrix
Unit: validation, code canonicalization, token rules, slot registry, date gate, public projection.
Integration: DB constraints, duplicate/retry, concurrent capacity, create/auth/recover/rotate/revoke, ownership, locked/unlocked, deletion; real disposable test DB.
E2E: owner creates and saves code, guest opens share link in separate browser context, submits ornament, owner logs in on second device, sees locked state, opens after server test clock unlock, deletes, logs out. Recovery replay/expired token; invalid route; failure/retry; no-WebGL fallback, reduced motion, keyboard navigation; test Arabic layout on 320/390px and desktop.
Manual: actual Android Chrome/iOS Safari and WhatsApp/Instagram in-app browser when available; low network/low-power, orientation, full capacity different angles, sharing copy fallback. Record untested devices explicitly.

## Release gate
P0 acceptance criteria pass; lint/typecheck/build and tests executed; no known critical/high authorization or data-leak defects; measured performance with device/browser/network recorded; fallback works; approved branding, domain, email sender, retention and privacy content, configured verified unlock date or pending state. Verify staging and production env separation, DB backup, rollback approach, abuse contact, monitoring and rate limiter. No production changes without approval.

## Decisions needing confirmation
- Final illustrated look and exact houses after POC.
- Actual capacity after visual prototype; proposed 36 initial + validated expansion to 72.
- Date confirmation/operator timezone; launch window and message unlock rule.
- DB provider, Vercel plan, email domain, retention/deletion support, analytics consent and budget.
- Whether to offer read-before-Ramadan or multi-theme later (out of MVP).
