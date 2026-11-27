---
name: Product cutouts from brochure PDFs
description: How to extract clean transparent product images from the vendor brochure PDF; which rembg model to use when, and the failure modes that silently destroy the subject.
---

# Extracting product cutouts from a brochure PDF

The vendor mail-out PDF is the source of truth for Blue Whale equipment art. Its
first four pages are full studio brochure pages, one per SKU family (hard-mount
washer, stacked washer/dryer combo, single tumble dryer, stack dryer), each with
a clean product shot on the left and spec tables on the right. Later pages hold
real in-store install photos, a price list, and parts pricing with photos.

**Why:** hand-made cutouts of this equipment drifted into a bad state — machines
clipped by the frame edge, background bleed, and a white rectangle punched into
one corner by a botched erase. Re-cutting from the brochure pages fixes all of
it at higher resolution and *smaller* file size.

## Choose the method per image, not per batch

No single background remover handled all four. Verify each one individually.

- **Flat, front-facing rectangular machine** — do not use a matting model at all.
  The silhouette *is* a rectangle, so a tight crop to the cabinet edges is a
  perfect cutout with zero artifacts. Both models catastrophically failed here:
  a white cabinet on a white studio backdrop was read as background and erased,
  leaving only the round door floating.
- **Angled/3-D shots** — matting is required (the silhouette is a hexagon with
  real background in the corners). Model choice varies: one model kept the dark
  angled side panel but shredded the light body; the other cleaned the body but
  deleted the side panel entirely.
- **When each model drops a different part, union the two alpha masks**
  (`maximum` of the two), then binary-close, fill holes, and keep the largest
  connected component. This recovered a full machine that neither model produced
  alone. Both masks must be generated at the *same* source dimensions — bbox-crop
  each output only *after* the union, or the arrays won't align.

## Failure modes that look like success

- **Never judge a cutout previewed on a black background.** Transparent pixels
  render black, so a machine with its body erased still looks vaguely
  machine-shaped. Always composite onto white (the real card colour) before
  deciding, and confirm numerically by probing the alpha at a few interior
  points — an erased body reads alpha 0 while a detail edge legitimately reads
  ~140-190.
- **Do not hard-threshold the alpha to force an opaque interior.** Light front
  panels sit below the threshold and get punched out as holes, which is visibly
  worse than the soft mask. A low-threshold largest-component pass is safe; a
  high one is not.
- Alpha matting on multi-megapixel crops is pathologically slow here (minutes
  per image, and it blew the shell timeout). The mask-only path does all four in
  about 90 seconds and the edge quality is fine with a ~0.8px feather.

## Verification

Scan every asset for the two defect classes rather than eyeballing: count
connected components above a threshold (detached blobs = erase artifacts) and
test whether opaque content touches the frame edge (= clipped subject). One
caveat: a correctly cropped flat-front rectangle touches all four edges by
construction, so that flag is only a defect for shapes that should have
transparent margins.

## Environment

- `pip` needs both `--user` and `--break-system-packages` here (PEP 668); with
  only one of the two it fails. `pymupdf`, `rembg`, `scipy`, `sharp` and
  ImageMagick are all usable once installed.
- `attached_assets/` is **gitignored**, so overwriting an asset in place is not
  revertible through git — only through a platform checkpoint. Confirm the
  replacement is good before overwriting, or copy the original aside first.
- The remove.bg key present in the environment is rejected as invalid; don't
  plan around that API.
