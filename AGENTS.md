# Haratna engineering instructions

## Mission
Build a beautiful, lightweight, original Ramadan street experience. Users create a street, share its public link, receive decorations with private messages, and access messages via a private code or verified email recovery. Do not recreate the reference site's interface or assets.

## Read narrowly
Always read this file and the assigned prompt. Read only the relevant docs:
- Product decisions: docs/PRODUCT.md; behavior: docs/REQUIREMENTS.md.
- UI/RTL: docs/DESIGN_SYSTEM.md.
- 3D/interaction: docs/3D_SCENE.md.
- Services/stack: docs/ARCHITECTURE.md; persistence: docs/DATABASE.md.
- For every deployment, read and follow docs/RELEASE_RUNBOOK.md before running production commands; it covers build, release verification, and rollback.
- API: docs/API.md; all auth/data changes: docs/SECURITY.md.
- Tracking: docs/ANALYTICS.md; phase gates: docs/ROADMAP.md.
If documents conflict, stop and report the conflict rather than silently guessing. Approved user changes supersede old specs; update affected files together.

## Non-negotiables
- Next.js App Router, TypeScript, Tailwind, React Three Fiber/Drei, PostgreSQL/Prisma, Zod. Use compatible stable versions and lockfile; verify official docs before installing or version-specific changes.
- Keep 3D procedural, small and reusable. No Blender, external GLB requirement, physics, world navigation or elaborate post-processing. Orbit only; dynamic decorations use stable slots.
- Arabic-first RTL, mobile-first. Real labels, accessible touch targets, keyboard alternatives, localized strings, reduced motion, loading/empty/error/success states, WebGL fallback.
- Guests never register. Owner code is secret; email is optional and verified. Public responses never contain messages, sender identity or credentials. Unlock checks and ownership checks are server-side.
- Validate input on server; plain text only; avoid exposing secrets in logs, URLs, analytics or client bundles. Implement transactional placement, durable rate limits, secure cookies and recovery token lifecycle.
- No unnecessary dependencies or architecture changes. No production deploys, schema destruction, account changes or new paid services without approval.

## Workflow
1. Inspect repo, status and relevant docs. Preserve existing work.
2. State concise implementation plan and acceptance criteria. Work on the assigned phase only.
3. Build smallest vertical slice; add focused tests and error handling.
4. Run relevant lint, typecheck, tests and build; verify responsive behavior when applicable.
5. Report changed files, checks actually run and results, unresolved issues, assumptions and next step. Never claim unexecuted checks passed.
6. Stop at phase gate for review. Do not start next phase automatically.
