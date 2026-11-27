---
name: attached_assets dedup danger
description: Deduplicating attached_assets by mtime breaks Vite build — some timestamped files are hard-imported in client code via @assets/ static imports.
---

# attached_assets deduplication breaks Vite builds

## The rule
Before deleting any file from `attached_assets/`, scan all `client/src/**/*.ts{x}` files for `@assets/` imports and cross-reference. Files that are statically imported at build time CANNOT be deleted — Vite resolves them at build, not runtime.

**Why:** `attached_assets/` accumulates duplicate timestamped files (same base image, many `_<epoch>.ext` variants). A naive "keep newest mtime, delete rest" sweep will break the build if any deleted filename is hard-coded in a `@assets/` import in client code. The import refers to a specific filename including its timestamp suffix.

**How to apply:**
1. Before any dedup sweep, generate the import allowlist:
   ```bash
   grep -rn "@assets/" client/src/ --include="*.tsx" --include="*.ts" | grep -oP '(?<=@assets/)[^"'"'"']+' | sort -u > /tmp/imported_assets.txt
   ```
2. Exclude every file in that list from deletion.
3. For files in `generated_images/` that are imported via `@assets/generated_images/filename`, the fix is to convert the static import to a runtime URL string pointing to object storage:
   ```ts
   // Before (requires local file at build time)
   import retoolImg from "@assets/generated_images/laundromat_retool_guide_hero.png";
   // After (runtime URL, no local file needed)
   const retoolImg = "/api/public-objects/blog-images/laundromat_retool_guide_hero.png";
   ```
4. Non-generated duplicates that ARE in the import allowlist: restore them by copying the kept twin — same content, different timestamp filename. The build only cares that the file exists at the exact imported path.
