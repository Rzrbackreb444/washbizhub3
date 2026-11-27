/**
 * Shared upsert helper for pillar blog seeds. Introspects the live
 * blog_posts column set so each seed script works against any schema variant.
 */
const { Pool } = require("pg");

async function upsertPillar(post) {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  try {
    const cols = await client.query(`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'blog_posts'
    `);
    const colSet = new Set(cols.rows.map((r) => r.column_name));

    const fields = [];
    const values = [];
    const placeholders = [];
    let i = 1;
    function add(col, val) {
      if (!colSet.has(col)) return;
      fields.push(col);
      values.push(val);
      placeholders.push(`$${i++}`);
    }

    add("title", post.title);
    add("slug", post.slug);
    add("content", post.content);
    add("excerpt", post.excerpt);
    add("category", post.category);
    add("subcategory", post.subcategory);
    add("published", true);
    add("type", "pillar");
    add("meta_title", post.meta_title);
    add("meta_description", post.meta_description);
    add("meta_keywords", JSON.stringify(post.meta_keywords));
    add("focus_keyphrases", JSON.stringify(post.focus_keyphrases));
    add("tags", JSON.stringify(post.tags));
    add("schema_markup", JSON.stringify(post.schema_markup));
    add("og_title", post.meta_title);
    add("og_description", post.meta_description);
    add("og_image", post.featured_image);
    add("og_type", "article");
    add("twitter_title", post.meta_title);
    add("twitter_image", post.featured_image);
    add("featured_image", post.featured_image);
    add("featured_image_alt", post.featured_image_alt);
    add("seo_score", 100);
    add("read_time_minutes", post.read_time_minutes ?? 16);
    add("link_to_cleanbi", post.link_to_cleanbi ?? true);
    add("cleanbi_anchor_text", post.cleanbi_anchor_text ?? "score a location with CLEANBI");

    const sql = `
      INSERT INTO blog_posts (${fields.join(", ")})
      VALUES (${placeholders.join(", ")})
      ON CONFLICT (slug) DO UPDATE SET
        title = EXCLUDED.title,
        content = EXCLUDED.content,
        excerpt = EXCLUDED.excerpt,
        ${colSet.has("meta_title") ? "meta_title = EXCLUDED.meta_title," : ""}
        ${colSet.has("meta_description") ? "meta_description = EXCLUDED.meta_description," : ""}
        ${colSet.has("meta_keywords") ? "meta_keywords = EXCLUDED.meta_keywords," : ""}
        ${colSet.has("focus_keyphrases") ? "focus_keyphrases = EXCLUDED.focus_keyphrases," : ""}
        ${colSet.has("schema_markup") ? "schema_markup = EXCLUDED.schema_markup," : ""}
        ${colSet.has("seo_score") ? "seo_score = EXCLUDED.seo_score," : ""}
        ${colSet.has("featured_image") ? "featured_image = EXCLUDED.featured_image," : ""}
        ${colSet.has("featured_image_alt") ? "featured_image_alt = EXCLUDED.featured_image_alt," : ""}
        ${colSet.has("og_image") ? "og_image = EXCLUDED.og_image," : ""}
        ${colSet.has("twitter_image") ? "twitter_image = EXCLUDED.twitter_image," : ""}
        published = true
      RETURNING id, slug
    `;

    const result = await client.query(sql, values);
    console.log(`✅ ${result.rows[0].slug}`);
    console.log(`   → https://washbizhub.com/blog/${result.rows[0].slug}`);
    return result.rows[0];
  } finally {
    client.release();
    await pool.end();
  }
}

module.exports = { upsertPillar };
