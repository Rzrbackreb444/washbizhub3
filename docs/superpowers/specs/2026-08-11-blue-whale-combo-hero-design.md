---
name: Blue Whale combo hero card
description: Give the BST stack washer/dryer combo a dedicated tall hero frame so the original full cutout is never clipped.
---

# Blue Whale combo hero card

## Goal

The BST stack washer/dryer combo must display its complete original cutout in the Blue Whale USA hero carousel, including the top edge, while remaining clickable to the combo product section.

## Design

- Keep the existing carousel, click-through behavior, crossfade, and label strip.
- Treat the BST combo as a portrait product with a dedicated tall image zone rather than forcing it into the shared 320px image frame.
- Use the original `combo-bst-cut.png` asset with `object-contain`, centered alignment, and explicit interior padding.
- Give the combo image zone enough height for the asset's full aspect ratio and include a small visual clearance above and below the machine.
- Keep the other three product slides on the existing shared-height presentation.
- Ensure the card shell's measured height follows the tallest active slide so the dedicated combo frame is not clipped by the carousel's absolutely positioned slides.

## Interaction and accessibility

- The entire visible product card remains an anchor to `#section-combos`.
- Preserve the descriptive image alt text and keyboard focus ring.
- Preserve manual dot navigation and automatic rotation.

## Verification

- Render the BST slide in the app preview and confirm the top and bottom of the original cutout are visible.
- Rotate through the other three slides and confirm they retain their existing proportions and labels.
- Confirm the BST card still jumps to the combo information section when clicked.