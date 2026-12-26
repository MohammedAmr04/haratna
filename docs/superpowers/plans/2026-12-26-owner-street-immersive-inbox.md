# Owner Street Immersive Inbox Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Keep the owner page immersive, with a two-thirds street scene and a one-third details rail, plus a share dialog and reopenable message inbox.

**Architecture:** Reuse the existing `SceneExperience` and `OwnerDashboard` rather than adding another page shell. Keep the desktop scene and detail rail beside each other; use a compact lower overlay on phones. Reuse `ResponsiveDialog` and the existing owner message fetch/open/delete handlers.

**Tech Stack:** Next.js App Router, React, TypeScript, CSS, `next-intl`.

**Spec:** `docs/superpowers/specs/2026-12-26-owner-street-immersive-inbox-design.md`

## Global Constraints

- Keep the owner view one full-height immersive screen; do not stack separate dashboard sections below it.
- Allocate approximately two thirds of desktop hero width to the street and one third to details/actions.
- Keep the model on the left and information rail on the right in Arabic RTL.
- On phones, use a compact lower overlay within the full-screen scene; do not stack an owner dashboard below it.
- Never render private sender or message data while locked.
- Share only the public URL, never the access code.
- Keep current auth, API and database behavior; do not add dependencies.
- Preserve Arabic/English, RTL/LTR, keyboard operation, touch targets and reduced-motion behavior.

## Review Focus

- Locked view must keep its API behavior and render no private message details.
- Opening a message from the drawer closes the drawer and displays the full message; deletion still removes it.
- Share link is the canonical public URL and excludes the private access code.
- At 320px the details/actions and bottom sheet fit without horizontal scrolling.
- Desktop page remains one hero with scene and rail; no independent vertical dashboard scrolling is introduced.

---

### Task 1: Implement the immersive owner hero and share action

**Files:**
- Modify: `src/components/product/OwnerDashboard.tsx`
- Modify: `src/components/product/ResponsiveDialog.tsx`
- Modify: `src/app/globals.css`
- Modify: `messages/ar-EG.json`
- Modify: `messages/en.json`

**Interfaces:**
- `OwnerDashboard` owns the share and inbox dialog state; `publicUrl` remains the only URL supplied to sharing actions.

- [ ] Replace independent scrolling columns with a full-height owner hero whose scene is about 2/3 width and whose detail rail is about 1/3; keep the model left in Arabic RTL and place a compact detail overlay over the scene on phones.
- [ ] Put the owner street name/copy, status/count, `شارك حارتك`, and messages action in the rail; keep sign-out and email verification accessible there and keep customization attached to the scene.
- [ ] Move the owner public-link input and copy/native share controls into a `ResponsiveDialog` opened by `شارك حارتك`.
- [ ] Add a message inbox dialog with desktop side-drawer styling and phone bottom-sheet styling. Show the existing locked state without private data before unlock, and the existing message list after unlock.
- [ ] When a message row is selected, close the inbox and open its full message through the existing `openMessage` flow; preserve mark-read and deletion behavior.
- [ ] Add localized Arabic and English copy for any new action labels, dialog descriptions, status labels and accessible names.
- [ ] Run `npm run lint` and `npm run typecheck`; validate both translation JSON files parse.
- [ ] Review the owner screen at desktop and 320px widths, including share/inbox open and close, keyboard focus return and scene drag/scroll behavior.

### Task 2: Update owner UI documentation

**Files:**
- Modify: `docs/DESIGN_SYSTEM.md`
- Modify: `docs/REQUIREMENTS.md`

- [ ] Replace the full-page left-scene/right-scroll-dashboard rule with the one-screen 2/3 scene and 1/3 details rail behavior.
- [ ] Document the share dialog, responsive inbox drawer, message selection flow and locked privacy rule in the owner screen and FR-09.
- [ ] Run `git diff --check` and `APP_ORIGIN=https://haratna.vercel.app npm run build`.
