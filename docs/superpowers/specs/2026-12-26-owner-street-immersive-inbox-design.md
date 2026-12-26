# Owner street immersive hero and message inbox

## Intent
Keep the owner experience as one immersive screen. The street model stays visually dominant while the owner can share the street and reopen received decorations without scrolling through dashboard sections.

## Design
- Keep the owner page as one full-height hero, not a stack of dashboard sections.
- Give the street scene roughly two thirds of the hero width and use the remaining third for the owner name, brief copy, status/count, and actions. In Arabic RTL, keep the scene on the left and the details on the right to preserve the earlier requested scene placement.
- On phones, keep the scene full-bleed and place a compact translucent details panel over the lower portion of that same hero. The panel may scroll internally if needed; do not add a second page section below the scene.
- Add a `شارك حارتك` action that opens an accessible share dialog with the public link and copy/native-share actions. Never include the private access code.
- Add a messages action that opens a side drawer on desktop and a bottom sheet on phones. Once unlocked, list the received decorations by sender/anonymous label and opened state. Choosing an item closes the list and opens its private message in the existing message dialog.
- Before unlock, show only the existing locked explanation and decoration count. No sender identity or message content is requested from the API or rendered.
- Keep appearance customization available from the street scene and retain owner sign-out and recovery-email verification where they currently appear.
- Use the attached image as a layout reference only. Preserve Haratna's existing Egyptian Ramadan art direction and components.

## Approaches considered
- Stack the owner scene and dashboard vertically: rejected because the user clarified they want the full immersive-screen composition.
- Keep the street as the entire hero and leave share/messages elsewhere: rejected because the user wants those actions grouped with street details.
- Split the full-height hero into a dominant scene and a compact details rail, with share dialog and responsive inbox drawer: selected because it matches the requested proportions and the reference's persistent scene plus reopenable messages.

## Scope and constraints
Presentation, localized labels, and UI documentation only. Keep the existing owner message endpoints, server unlock enforcement, message mutation flows, and public-link generation. Do not add dependencies or copy the referenced site's branding/assets.

## Acceptance criteria
- Owner view stays one full-height immersive experience on desktop; it does not become vertically stacked dashboard sections.
- On desktop, scene width is about two thirds and details/actions about one third; on small screens, controls remain reachable without horizontal overflow and the inbox becomes a bottom sheet.
- Share dialog contains only the public link.
- Message drawer can be reopened; selecting a message opens its full content, and closing the message returns to the owner view.
- Locked state reveals no message sender or content. Arabic and English labels and keyboard focus/dismissal continue to work.
