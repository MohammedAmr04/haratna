# 3D scene specification

## Goal and boundaries
Tiny orbitable diorama, not a virtual world. User drags left/right to discover hanging decorations. Use React Three Fiber + Three.js + Drei; procedural geometry only as baseline. No Blender/GLB, external assets, physics, walk controls or heavy effects required. Any future external asset must be approved, licensed and mobile-tested.

## Composition
- Circular base: layered cylinder, warm stone top, simple stylized pavement.
- Two or three low-poly houses with varied heights, terracotta/sand colors, cornice, small balconies, door arches, inset windows, mashrabiya-inspired patterns; lit faces on all visible sides.
- Gap between buildings across street; sagging ropes span it across multiple depths. Attach points remain visible from several angles.
- Built-in ambient ornaments (bunting, crescent, lanterns) are distinct from guest decorations. Warm emissive windows, restrained lighting.
- Camera target at scene center, modest elevated perspective, fit base inside viewport. Dark navy background and optional subtle stars. Shapes gently beveled where inexpensive.
- Portrait layouts scale the diorama slightly while keeping stable slot coordinates. Bounded zoom is enabled; horizontal orbit remains unrestricted and vertical orbit constrained.
- Clay appearance: mostly matte rough materials, low metalness except small lantern accents; subtle shadows and warm/cool lighting contrast.

## Component ownership
RamadanScene: canvas, loading/error boundary and fallback.
StreetPlatform, EgyptianHouse, Balcony, Window, RoofTrim: reusable geometry.
Bunting, Rope, Lantern, Crescent, Star, Heart, Drum: decorative geometry.
DecorationSlot / DecorationMesh: attach public ornament to position, selection callback.
CameraControls, SceneLighting: interaction and quality levels.
SlotRegistry: pure shared definitions usable by server allocator without importing Three.js.

## Geometry and interaction
Box/cylinder/cone/sphere; extruded 2D shapes for crescent/star; curves or lightweight tubes for ropes. Reuse geometry/material; no high-poly details. OrbitControls: horizontal 360°, damping, no pan, constrained vertical angle (proposed 55–80° polar), optional bounded zoom disabled initially on small screens, reset. Touch gesture claims canvas only; page scroll available outside. Tap vs drag threshold ~6–10px; avoid accidental opens; click callback never bypasses server authorization. Keyboard rotation/list and reset outside canvas.

## Slots and capacity (proposed implementation defaults)
Stable slot IDs and persisted immutable layout version. Example TypeScript *contract*, not implementation:
```ts
type DecorationType = 'lantern' | 'crescent' | 'star' | 'bunting' | 'heart' | 'drum';
type Slot = { id: string; position: [number, number, number];
  rotation: [number, number, number]; supportedTypes: DecorationType[] };
```
Keep the first 12 `v1-rope-a` positions unchanged for existing streets. Eight additional ropes supply 188 positions, giving 200 stable slots in total. Allocate deterministically from this versioned catalog; the server reserves a slot and creates the decoration in one transaction. Render the additional ornaments with shared instanced geometry so the scene remains practical at full capacity; show only the original sparse placeholders. At capacity, display a clear message and reject new submission without losing the draft. Reuse deleted slots. A layout version must never move existing ornaments unexpectedly. Public scene data uses type/color/slot ID only, not sender name or message.

## Rendering budget (targets, not measured)
- 30 FPS minimum representative midrange phone, aim for 60; test iOS Safari and Android Chrome plus in-app browsers.
- Start with DPR cap 1.5, low quality fallback 1.0, minimal shadows or baked/simple contact approximation. Reuse meshes/materials and instance repeated elements when profiling warrants it.
- Lazy load canvas client-side; poster and actions usable before load. Render only on demand wherever possible; if sway enabled, pause offscreen/hidden. Stop/release resources on unmount; avoid render-loop React setState.
- Test 0, typical, full capacity; context loss, resize, orientation changes. No expensive realtime point light per lantern: emissive material and shared lighting.
- Fallback: original static poster and HTML ornament list, same guest/owner workflows; if canvas context lost, offer retry then fallback. Reduced motion disables auto movement and decorative oscillation.
- Built-in lantern sway and preset character idle motion stop when reduced motion is requested or the page is hidden. Characters use original low-poly procedural geometry with preset-specific accessories and outfit color.

## POC gate
One responsive standalone route with sample data and 6 ornament variants, original visual scene, orbit, sample click dialog, fallback, keyboard controls. Review looks and actual mobile interaction before persistence work. Do not implement backend in phase 01.
