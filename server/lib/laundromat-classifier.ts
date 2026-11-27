/**
 * Laundromat Place Classifier (shared)
 *
 * Single source of truth for deciding whether a Google Places result is a
 * real laundromat (vs. dry cleaner, carpet cleaner, restoration service,
 * facility services, car wash, etc.).
 *
 * Why this exists:
 *   Google's Places API `type=laundry` search returns laundromats AND many
 *   adjacent businesses (dry cleaners, carpet cleaners, "facility solutions",
 *   air-duct cleaning, restoration services). Counting those toward Market
 *   Saturation in a CLEANBI report directly inflates competition counts and
 *   misleads paying customers.
 *
 * Strategy:
 *   1. HARD reject keywords (carpet, upholstery, dry clean, tailor, facility
 *      services, etc.) win first — even if the name happens to contain a
 *      laundromat token like "wash".
 *   2. STRONG laundromat keyword in the name → KEEP. These are unambiguous
 *      laundromat industry terms (laundromat, laundry, washeria, coin
 *      laundry, suds, sudz, wash & fold, etc.). They override soft rejects.
 *   3. SOFT reject keywords (cleaning, restoration, duct, car wash, pet
 *      wash, salon, etc.) → REJECT. Run BEFORE weak positive keywords so
 *      that "City Car Wash" can't sneak through on the "wash" token.
 *   4. WEAK laundromat keyword (wash, washing, soap, bubble, fluff,
 *      tumble, spinner) → KEEP. Catches creative names ("Wash N Go",
 *      "Bubbles", "Spin City") only after soft rejects have run.
 *   5. Generic "cleaner"/"cleaners" → REJECT.
 *   6. Google explicit `dry_cleaner` type without `laundry` type → REJECT.
 *   7. FALLBACK: passed all filters and Google tagged it `laundry` → KEEP.
 *      Catches very-unique laundromat names (e.g. "Tide", "Quickies").
 */

// Tokens specific enough to laundromats that they win over soft rejects.
export const STRONG_LAUNDROMAT_KEYWORDS = [
  "laundromat", "laundry", "laundro", "launder", "launderette",
  "launderland", "launderama", "laudromat",
  "lavandería", "lavanderia", "lavandera",
  "washeria", "washeteria", "washery",
  "coin laundry", "coin op", "coin-op", "coinop", "coin-o-matic",
  "wash & fold", "wash and fold",
  "wash house", "washhouse", "wash center", "wash club", "wash zone",
  "self-service laundry", "self service laundry", "self-serve laundry",
  "suds", "sudz", "sudsy",
  "duds & suds", "duds and suds",
  "fluff & fold", "fluff and fold",
  "spin cycle",
];

// Generic tokens that might be in a laundromat name OR in adjacent
// businesses. Only accepted AFTER soft rejects have filtered out
// car washes, pet washes, salons, etc.
export const WEAK_LAUNDROMAT_KEYWORDS = [
  "wash", "washing",
  "soap", "soaps", "soapy",
  "bubbles", "bubble",
  "tumble", "tumbler",
  "spinner",
  "fluff",
];

// Hard rejects: businesses we're certain are NOT laundromats. Win over
// every positive signal.
export const HARD_REJECT_NAME_KEYWORDS = [
  "dry clean", "dryclean", "dry-clean",
  "carpet", "upholstery", "rug",
  "alteration", "tailor", "pressing", "garment care",
  "suits", "formal wear", "wedding dress", "bridal", "tuxedo",
  "leather clean", "shoe repair", "shoe shine",
  "facility", "janitorial", "maid service", "house keeping", "housekeeping",
  "embroidery", "monogram",
];

// Soft rejects: words signaling non-laundromat services that Google
// sometimes mis-tags as `laundry`. Run before weak positives so the
// generic "wash" token can't accept a "Car Wash" or "Pet Wash".
export const SOFT_REJECT_KEYWORDS = [
  "cleaning", "restoration", "remediation",
  "duct", "air duct", "vent cleaning",
  "window cleaning", "house cleaning", "office cleaning",
  "pressure wash", "power wash", "pressure-wash", "power-wash",
  "car wash", "auto wash", "truck wash", "boat wash",
  "pet wash", "dog wash",
  "hair wash", "salon", "barber",
];

/**
 * Decide whether a Google Places result represents a real laundromat.
 *
 * @param name  The business display name (case-insensitive).
 * @param types Google Places `types` array for the place.
 */
export function classifyLaundromatPlace(name: string, types: string[] = []): boolean {
  const n = (name || "").toLowerCase();
  const t = Array.isArray(types) ? types : [];

  const hasStrong = STRONG_LAUNDROMAT_KEYWORDS.some(kw => n.includes(kw));
  const hasHardReject = HARD_REJECT_NAME_KEYWORDS.some(kw => n.includes(kw));

  // 1. Hard rejects always win.
  if (hasHardReject) return false;

  // 2. Strong laundromat keyword → KEEP. Wins over soft rejects so combo
  //    names like "Sunshine Cleaning Laundromat" are kept.
  if (hasStrong) return true;

  // 3. Soft rejects run BEFORE weak positives so generic "wash" can't
  //    accept "City Car Wash", "Happy Pet Wash", "Glamour Salon", etc.
  if (SOFT_REJECT_KEYWORDS.some(kw => n.includes(kw))) return false;

  // 4. Weak laundromat keyword → KEEP. Catches creative names like
  //    "Wash N Go", "Bubbles", "Spin City", "Tumble Time".
  if (WEAK_LAUNDROMAT_KEYWORDS.some(kw => n.includes(kw))) return true;

  // 5. Generic "cleaner"/"cleaners" without any positive signal is
  //    almost always a dry cleaner.
  if (n.includes("cleaner")) return false;

  // 6. Google explicit dry_cleaner type → REJECT.
  if (t.includes("dry_cleaner") && !t.includes("laundry")) return false;

  // 7. FALLBACK: trust Google's `laundry` type tag for unique-named
  //    laundromats that survived all rejection filters.
  if (t.includes("laundry")) return true;

  return false;
}
