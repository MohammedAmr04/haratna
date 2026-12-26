# Haratna | حارتنا

**رمضان بيحلى بناسه.**

A mobile-first Ramadan social web experience: create a miniature Egyptian street, share it, and let friends hang decorations containing private messages. Drag the street left/right to discover ornaments.

The project includes the scene, product flows, server API and Prisma/PostgreSQL integration. Production UI runs at [haratna.vercel.app](https://haratna.vercel.app); `/api/*` is routed to the Haratna service on the Hostinger VPS, with PostgreSQL kept on localhost. Transactional email uses Gmail SMTP from server-only settings. The target is Ramadan 2027.

## Start with Codex

1. Extract this archive into your project repository root (merge carefully if files already exist).
2. Start the app with `npm run dev` and review the procedural scene at `/`.
3. Check sample and full-capacity ornament arrangements with the scene toggle.
4. Review drag, keyboard controls and message dialog on real phones before authorizing subsequent phases.
5. Use one numbered prompt per phase; do not request all phases simultaneously.
6. Update the authoritative document whenever an approved decision changes.

## Documentation map

| File | Responsibility |
|---|---|
| [AGENTS.md](AGENTS.md) | Agent instructions; selective reading and engineering rules |
| [PRODUCT.md](docs/PRODUCT.md) | Vision, audience, scope, product decisions |
| [REQUIREMENTS.md](docs/REQUIREMENTS.md) | User journeys, UI states and acceptance criteria |
| [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Visual identity, screen designs, accessibility |
| [3D_SCENE.md](docs/3D_SCENE.md) | Procedural scene, camera, ornament slots, performance |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Stack, boundaries, repository and deployment |
| [DATABASE.md](docs/DATABASE.md) | Data model and transactional invariants |
| [API.md](docs/API.md) | Routes, request and response contracts |
| [SECURITY.md](docs/SECURITY.md) | Authentication, authorization, privacy and abuse controls |
| [ANALYTICS.md](docs/ANALYTICS.md) | Events, funnels, success metrics |
| [ROADMAP.md](docs/ROADMAP.md) | Milestones, testing and launch gates |
| [RELEASE_RUNBOOK.md](docs/RELEASE_RUNBOOK.md) | Build steps, environment files, VPS release and rollback |

## Implementation prompts

- [01 — 3D proof of concept](prompts/01-scene-poc.md)
- [02 — UI and product flows](prompts/02-product-ui.md)
- [03 — Persistence and access](prompts/03-backend-auth.md)
- [04 — Decorations and integration](prompts/04-integration.md)
- [05 — Quality, security and analytics](prompts/05-quality.md)
- [06 — Release readiness](prompts/06-launch.md)

No external 3D assets or Blender are required. The baseline is intentionally small, not a game or virtual world. Proposed technical defaults are documented for review, not measured results or final commercial commitments.
