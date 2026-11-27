/**
 * Migrate generated blog images from attached_assets/generated_images/
 * to object storage public bucket, update DB URLs, then delete local copies.
 *
 * Run: npx tsx scripts/migrate-blog-images-to-object-storage.ts
 * Dry run: npx tsx scripts/migrate-blog-images-to-object-storage.ts --dry
 */

import fs from "fs";
import path from "path";
import { Storage } from "@google-cloud/storage";
import pg from "pg";
const { Client } = pg;

const DRY = process.argv.includes("--dry");

const SIDECAR = "http://127.0.0.1:1106";
const BUCKET_ID = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID ||
  "replit-objstore-f8ec9baf-e010-4f69-b9c5-6ffcf8052e8c";
const PUBLIC_PREFIX = "public/blog-images";

const storage = new Storage({
  credentials: {
    audience: "replit",
    subject_token_type: "access_token",
    token_url: `${SIDECAR}/token`,
    type: "external_account",
    credential_source: {
      url: `${SIDECAR}/credential`,
      format: { type: "json", subject_token_field_name: "access_token" },
    },
    universe_domain: "googleapis.com",
  },
  projectId: "",
});

const bucket = storage.bucket(BUCKET_ID);

function mimeForExt(ext: string): string {
  if (ext === ".png") return "image/png";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  return "application/octet-stream";
}

async function uploadFile(localPath: string, filename: string): Promise<string> {
  const objectName = `${PUBLIC_PREFIX}/${filename}`;
  const file = bucket.file(objectName);
  const ext = path.extname(filename).toLowerCase();
  await file.save(fs.readFileSync(localPath), {
    metadata: { contentType: mimeForExt(ext) },
    resumable: false,
  });
  return `/api/public-objects/blog-images/${filename}`;
}

async function main() {
  const dir = path.join(process.cwd(), "attached_assets", "generated_images");
  if (!fs.existsSync(dir)) {
    console.error("Directory not found:", dir);
    process.exit(1);
  }

  const files = fs.readdirSync(dir).filter(f => /\.(png|jpe?g|webp|gif)$/i.test(f));
  console.log(`Found ${files.length} image files in generated_images/`);

  if (DRY) {
    console.log("DRY RUN — would upload:");
    files.slice(0, 5).forEach(f => console.log(" ", f));
    console.log("  ...");
    process.exit(0);
  }

  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();

  // Build local→public URL map
  const urlMap: Record<string, string> = {};
  let uploaded = 0;
  let failed = 0;

  for (const filename of files) {
    const localPath = path.join(dir, filename);
    const localUrl = `/attached_assets/generated_images/${filename}`;
    try {
      process.stdout.write(`Uploading ${filename}... `);
      const publicUrl = await uploadFile(localPath, filename);
      urlMap[localUrl] = publicUrl;
      uploaded++;
      console.log("OK →", publicUrl);
    } catch (err: any) {
      console.error("FAILED:", err.message);
      failed++;
    }
  }

  console.log(`\nUploaded: ${uploaded}, Failed: ${failed}`);

  // Update blog_posts: featured_image and og_image
  console.log("\nUpdating blog_posts DB...");
  let updated = 0;
  for (const [oldUrl, newUrl] of Object.entries(urlMap)) {
    const res = await db.query(
      `UPDATE blog_posts
       SET
         featured_image = CASE WHEN featured_image = $1 THEN $2 ELSE featured_image END,
         og_image       = CASE WHEN og_image = $1       THEN $2 ELSE og_image END
       WHERE featured_image = $1 OR og_image = $1`,
      [oldUrl, newUrl]
    );
    updated += res.rowCount ?? 0;
  }
  console.log(`Updated ${updated} blog post rows.`);

  // Delete local files
  console.log("\nDeleting local files...");
  let deleted = 0;
  for (const filename of files) {
    fs.unlinkSync(path.join(dir, filename));
    deleted++;
  }
  // Remove the now-empty directory
  try { fs.rmdirSync(dir); } catch {}
  console.log(`Deleted ${deleted} local files.`);

  await db.end();
  console.log("\nDone. Redeploy to pick up the smaller container size.");
}

main().catch(err => { console.error(err); process.exit(1); });
