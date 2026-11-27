---
name: blog image serving topology
description: where blog hero images actually serve from in dev vs prod, why /attached_assets refs silently break, and the boot-backfill repair pattern
---

# Blog hero image serving + repair

**The three storage mechanisms** a `blog_posts.featured_image` can point at, and where each is served:
- `/blog-images/*` and `/images/*` — live in `client/public/`, copied to `dist/public/` by the Vite build, served by `express.static` in `serveStatic()` (vite-wrapper). Most reliable; ALWAYS deploys.
- `/attached_assets/*` — served by a dedicated `app.use('/attached_assets', express.static(process.cwd()+'/attached_assets'))` mount in server/index.ts (dev AND prod). The folder is at repo root, NOT copied into dist.
- `/api/public-objects/blog/*` — object storage; individual files can be missing → 500/503 even though the route works.

**Why "blogs without images" happens:** broken *references*, not broken serving. Two traps:
1. `/attached_assets/generated_images/*.png` — AI-generated images referenced in DB but the files were never committed (folder ships with only a handful). All such refs 404.
2. Stale-timestamp `/attached_assets/<name>_<ts>.jpg` — DB has an old timestamp suffix; the real file on disk has a different one.

**Repair pattern (prod DB is read-only to tooling):** ship a boot seeder (`server/backfill-blog-images.ts`, wired into the index.ts seeder block) that detects broken refs and UPDATEs only those rows to a committed `/blog-images/cat-*.png` category image. Two correctness rules learned from review:
- **Existence check must probe MULTIPLE roots** (`dist/public` AND `client/public`, repo-root `attached_assets`) and be *conservative*: if NO root resolves on disk, treat the image as NOT broken — otherwise a deploy layout that omits the source tree would misclassify all ~464 working `/blog-images` posts as broken and clobber them.
- **Known-broken object-storage slugs must be gated on the URL still being an object-storage URL** (`startsWith('/api/public-objects/')`), not slug-only — otherwise every boot re-overwrites a post even after it's been repaired/manually re-assigned.

Idempotent by construction: once a row points at `/blog-images/...` it no longer matches any broken rule, so reruns repair 0.

**Deploy requirement:** prod only picks up the backfill + new static images on RE-PUBLISH (boot seeders run at server start).
