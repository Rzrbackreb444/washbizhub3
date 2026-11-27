import { db } from "./db";
import { sql } from "drizzle-orm";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

export async function seedCityGuides() {
  try {
    const existing = await db.execute(sql`
      SELECT COUNT(*)::int as count FROM blog_posts WHERE category = 'city-guide'
    `);
    const existingCount = (existing.rows[0] as any)?.count || 0;
    
    if (existingCount >= 41) {
      console.log(`✅ City guides already seeded (${existingCount} found)`);
      return;
    }

    console.log(`🌆 Seeding city guides... (found ${existingCount}, need 41)`);
    
    const possiblePaths = [
      join(process.cwd(), 'server', 'data', 'city-guides-seed.json'),
      join(process.cwd(), 'dist', 'data', 'city-guides-seed.json'),
      join(process.cwd(), 'data', 'city-guides-seed.json'),
    ];
    
    let rawData: string | null = null;
    let loadedFrom = '';
    for (const p of possiblePaths) {
      if (existsSync(p)) {
        rawData = readFileSync(p, 'utf-8');
        loadedFrom = p;
        break;
      }
    }
    
    if (!rawData) {
      console.log("⚠️ City guides seed file not found, skipping");
      return;
    }

    console.log(`  📂 Loaded from: ${loadedFrom}`);
    
    const guides: any[] = JSON.parse(rawData);
    console.log(`  📄 Parsed ${guides.length} guides`);
    let seeded = 0;
    let skipped = 0;

    for (const guide of guides) {
      try {
        const exists = await db.execute(sql`
          SELECT id FROM blog_posts WHERE slug = ${guide.slug} LIMIT 1
        `);
        
        if (exists.rows.length > 0) {
          await db.execute(sql`
            UPDATE blog_posts SET 
              content = ${guide.content},
              geo_city = ${guide.geo_city},
              geo_state = ${guide.geo_state},
              geo_region = ${guide.geo_region},
              tags = ${JSON.stringify(guide.tags)}::jsonb,
              meta_title = ${guide.meta_title},
              meta_description = ${guide.meta_description},
              meta_keywords = ${guide.meta_keywords ? JSON.stringify(guide.meta_keywords) : null}::jsonb,
              target_keyword = ${guide.target_keyword},
              focus_keyphrases = ${guide.focus_keyphrases ? JSON.stringify(guide.focus_keyphrases) : null}::jsonb,
              schema_markup = ${guide.schema_markup ? JSON.stringify(guide.schema_markup) : null}::jsonb,
              internal_links = ${guide.internal_links ? JSON.stringify(guide.internal_links) : null}::jsonb,
              related_posts = ${guide.related_posts ? JSON.stringify(guide.related_posts) : null}::jsonb,
              readability_score = ${guide.readability_score || 85},
              og_title = ${guide.og_title},
              og_description = ${guide.og_description},
              og_image = ${guide.og_image},
              twitter_title = ${guide.twitter_title},
              twitter_description = ${guide.twitter_description},
              featured_image = ${guide.featured_image},
              featured_image_alt = ${guide.featured_image_alt},
              category = 'city-guide',
              featured = true,
              status = 'published',
              date_modified = NOW()
            WHERE slug = ${guide.slug}
          `);
          skipped++;
          continue;
        }

        await db.execute(sql`
          INSERT INTO blog_posts (
            title, slug, content, excerpt, category, subcategory, type, status, featured,
            featured_image, featured_image_alt, author_name, author_image,
            meta_title, meta_description, meta_keywords, target_keyword, focus_keyphrases,
            canonical_url, og_title, og_description, og_image, twitter_title, twitter_description,
            schema_markup, tags, geo_city, geo_state, geo_region,
            date_published, date_modified, readability_score, internal_links, related_posts
          ) VALUES (
            ${guide.title}, ${guide.slug}, ${guide.content}, ${guide.excerpt},
            'city-guide', ${guide.subcategory || null}, ${guide.type || 'article'}, 'published', true,
            ${guide.featured_image}, ${guide.featured_image_alt},
            ${guide.author_name || 'Nick Kremers'}, ${guide.author_image},
            ${guide.meta_title}, ${guide.meta_description},
            ${guide.meta_keywords ? JSON.stringify(guide.meta_keywords) : null}::jsonb,
            ${guide.target_keyword},
            ${guide.focus_keyphrases ? JSON.stringify(guide.focus_keyphrases) : null}::jsonb,
            ${guide.canonical_url}, ${guide.og_title}, ${guide.og_description}, ${guide.og_image},
            ${guide.twitter_title}, ${guide.twitter_description},
            ${guide.schema_markup ? JSON.stringify(guide.schema_markup) : null}::jsonb,
            ${JSON.stringify(guide.tags)}::jsonb,
            ${guide.geo_city}, ${guide.geo_state}, ${guide.geo_region},
            ${guide.date_published || new Date().toISOString()}, NOW(),
            ${guide.readability_score || 85},
            ${guide.internal_links ? JSON.stringify(guide.internal_links) : null}::jsonb,
            ${guide.related_posts ? JSON.stringify(guide.related_posts) : null}::jsonb
          )
        `);
        seeded++;
      } catch (guideErr: any) {
        console.error(`  ⚠️ Error seeding ${guide.geo_city}: ${guideErr.message?.slice(0, 100)}`);
      }
    }

    console.log(`✅ City guides seeded: ${seeded} new, ${skipped} updated`);
  } catch (error: any) {
    console.error("❌ City guide seeding error:", error.message);
  }
}
