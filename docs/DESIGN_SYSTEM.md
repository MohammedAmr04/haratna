# Design system

## Art direction
Egyptian nostalgia × clay-style low-poly miniature × warm Ramadan lights. A small diorama on a circular plinth with two/three Egyptian houses, balconies, mashrabiya-inspired window patterns and colored fabric bunting. Original design with recognizable local architecture, not an imitation of a specific site. Midnight-blue backdrop and subtle stars; large scene, minimal chrome. No game HUD.

### Immersive street shell
- The public, owner, and first-visit scene uses the full viewport as its canvas; do not enclose the diorama in a bordered card or centered dashboard column.
- Keep brand, language, sound, street name/count, orbit controls, and decoration choices as small floating controls with translucent dark surfaces only where contrast needs them.
- Place the scene name and primary action near the lower side of the scene. Keep the scene legible behind overlays and leave the 3D canvas as the dominant surface.
- Use safe-area insets on mobile. Keep the decoration picker reachable without covering the street, and keep the page scrollable outside the canvas.
- Respect reduced motion for entrance transitions and all future ambient scene motion.

## Tokens
| Role | Value |
|---|---|
| Background midnight | #10182B |
| Raised surface | #19263B (proposed) |
| Primary lantern gold | #E9B65B |
| Main text warm cream | #F5E5C8 |
| Accent terracotta | #AC5941 |
| Emerald/teal | #397D77 |
| Muted text | #C8B99E (proposed) |
| Error | #FF9D99 (proposed) |

Gold CTA on navy; navy text on gold. Verify actual contrast for every state; do not use accent colors for small text when contrast fails.
Typography: Aref Ruqaa for occasional Arabic headings; Alexandria for Arabic UI; Inter for Latin; load optimized fonts with fallback. Provisional fonts, verify licenses and rendering.
Spacing: 4, 8, 16, 24, 32, 48px. Radius: 8, 16, 24px/full. Motion: 150ms fast, 300ms normal, 600ms reveal. Touch targets ≥44px. Use CSS logical properties for RTL. No unnecessary decorative badges or copy.

### Haratna mark
Use a compact original SVG: a simple arched street doorway with a small lantern detail inside a warm gold circle. Keep “حارتنا” as readable text beside it. Reuse the same mark in the site header and favicon; hide decorative SVG shapes from screen readers.

## Screens
### Landing
Simple wordmark, headline “رمضان بيحلى بناسه”, 1-sentence explanation, hero diorama, CTA “اعمل حارتك”, secondary “عندك حارة؟ ادخل بكودك”. No long marketing funnel.

### Create & success
Single column with a live, original street preview, name, optional email, three appearance choices and concise email recovery explanation. The creation request saves those choices. Success shows the private code first and asks the owner to confirm saving it before revealing public sharing actions. The public link can be copied/shared, and an original street image can be downloaded without private data. Explicit warning “احتفظ بالكود، متشاركوش مع حد”. Allow confirmation email retry without blocking core creation.

### Public street
Owner name + ornament count, large orbitable miniature, hint “اسحب يمين وشمال”, primary sticky action “علّق زينة” (avoid obscuring scene), secondary share and create-own links.
Ornament picker as accessible bottom sheet on phone, dialog on desktop; visual preview for type/color, message and sender name, anonymous toggle, submit progress. Confirmation after send; no account wall.

### Owner street
Keep one full-height immersive hero. On desktop, the street scene takes about two thirds of the width on the left and a compact owner details rail takes the right third. On phones, keep the scene full-bleed and place the compact details panel over the lower part of the same hero; do not stack a dashboard below the scene. The rail shows street name/copy, lock state/count, “شارك حارتك”, a decoration-message button, optional recovery-email verification and sign out. Sharing opens a dialog with the public URL, copy, native share and street image actions. The message button opens a side drawer on desktop and bottom sheet on phones; after unlock, selecting a decoration opens its warm cream private message card with sender (or “شخص مجهول”), message and close/delete actions. While locked, show the count and an owner-only sender list without message text. Hovering or tapping an ornament shows its sender name only to the authenticated owner. Keep “تعديل شكل الحارة” on the scene below the “لفّ في حارتك” hint.

### Access & recovery
Accept the public slug (or a pasted street link) and private access code. Keep the two fields compact, support paste, explain that the code is private, and offer email recovery. Neutral recovery confirmation; no email enumeration.
The shared link recognizes a valid session for its own street and opens the owner experience. A small bilingual help dialog explains sharing, sender visibility, reveal timing, return access and verified-email recovery.

### Admin analytics
Private, read-only dashboard with four summary cards and two daily activity charts. It shows total streets, total decorations, recovery-email verification as aggregate counts/rate, and the message unlock status/date. Provide 7-, 30- and 90-day filters. Never show messages or individual user data. Use the same Arabic-first layout and provide English parity.

Admin sign-in uses the configured `ADMIN_EMAIL`, with a first-activation and password-reset OTP flow. Gmail SMTP sender credentials are configured separately. Keep the code and password fields keyboard accessible, localize loading/error/success states, and never display the full recovery email address.

## Behavior & accessibility
- Arabic uses `ar-EG` and RTL; English uses `en` and LTR. Translate every visible state and accessible label. Preserve entered names/messages with automatic text direction. The header language switch keeps the current page and public street; warn before discarding an unsent draft or one-time code.
- Mobile 320–430px first; tablet/desktop use larger canvas and centered constrained panels. Keep scene aspect/height reserved, avoid layout shifts.
- All functions keyboard-operable; focus restore after dialog, escape to dismiss, visible focus, labels and status announcements. Canvas not sole interface: equivalent list.
- Drag must not open a message; separate click/tap by movement threshold. Provide reset and labeled rotate controls.
- Decorative sway/glow and reveal subtle; reduced-motion sets static ornament motion, no auto-orbit; user-controlled rotation remains available.
- Ramadan audio is a looping background track that continues across pages. Try to start the saved choice on load; if the browser blocks audible autoplay, retry on the first user interaction. Keep a speaker control in the header with three tracks and a fourth sound-off choice; persist the selection locally and never send it to analytics. Loading uses poster; error and empty states retain actions.

## Immersive street personalization
The owner scene offers a floating “خصص حارتك” action. Its responsive side panel becomes a bottom sheet on phones and previews palette, facade, atmosphere, and optional character changes in the live scene. Cancel restores saved settings; reset previews defaults; save writes only the owner street appearance. Public links receive the same allowlisted appearance values. Preset characters are original procedural figures, with optional outfit color and gentle reduced-motion-aware idle movement.
