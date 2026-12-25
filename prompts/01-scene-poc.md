# Codex prompt — 01: Procedural 3D proof of concept

Act as a creative frontend engineer. Read AGENTS.md, docs/3D_SCENE.md, docs/DESIGN_SYSTEM.md and the relevant stack section of docs/ARCHITECTURE.md. Inspect the repo first. Scaffold Next.js/TypeScript/Tailwind if absent, using compatible stable dependencies and lockfile.

Build one standalone interactive scene route with procedural geometry only: a small circular plinth, two/three traditional Egyptian houses, varied balconies and warm windows, ropes, bunting, lanterns and crescent. Clay-like matte low-poly style, midnight-blue background. Build reusable components and six guest ornament variants; sample slot registry and fixtures.

Support horizontal 360° drag with mouse/touch, damping, limited vertical rotation, no pan, reset/keyboard alternatives, clickable sample ornament (mock message dialog). Distinguish click from drag. Show loading poster, WebGL fallback and reduced motion. Test narrow mobile viewport, desktop and sample/full capacity visuals. Optimize geometry, lighting and DPR without adding unnecessary dependencies.

Deliver a working responsive POC, component map, screenshots if available, lint/typecheck/build results and actual performance/device results or limitations. Do not implement backend, auth, database, real messages or later UI. Stop for visual approval.
