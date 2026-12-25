# Codex prompt — 05: Quality, security and analytics

Read AGENTS.md, docs/SECURITY.md, docs/ANALYTICS.md, docs/3D_SCENE.md, docs/ROADMAP.md. Audit all P0 paths rather than add features. Test authorization and disclosure through public APIs, HTML/RSC, caching, logs, errors and tracking; test CSRF, tokens, replay, rate limits, spam, input bounds, concurrency. Fix findings minimally.

Profile mobile scene and core web vitals, verify click vs drag, full capacity, context-loss fallback, reduced motion, keyboard and RTL layouts. Optimize based on real measurements; document exact device/browser/network, do not fabricate FPS or vitals. Instrument privacy-approved allowlisted events; no replay/autocapture, no sensitive values or third-party scripts on recovery. Add regression tests and run lint, typecheck, unit/integration/E2E/build. List remaining blockers and stop.
