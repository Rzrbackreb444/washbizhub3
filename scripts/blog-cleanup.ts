
  // blog-cleanup.ts
  import { Pool, neonConfig } from '@neondatabase/serverless';
  import ws from 'ws';
  neonConfig.webSocketConstructor = ws;
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  async function cleanAllPosts() {
    const client = await pool.connect();
    try {
      const result = await client.query('SELECT id, slug, content FROM blog_posts WHERE content IS NOT NULL');
      console.log(`Processing ${result.rows.length} posts...`);
      
      let fixed = 0;
      for (const row of result.rows) {
        let content = row.content;
        const original = content;
        
        // ============================================
        // PATTERN 1: The massive broken AAdvantage CTA block
        // Starts with <div class="my-8 p-32 rounded-2xl...
        // Contains text-8xl, DOMINATE THE MARKET, inline-flex
        // Ends with Join 74K+...WashBizHub.com</p>\n</div>
        // ============================================
        
        // Remove the outer broken wrapper div
        content = content.replace(/<div class="my-8 p-32[^"]*">/g, '');
        content = content.replace(/<div class="my-20 p-20[^"]*">/g, '');
        
        // Remove the flex wrapper
        content = content.replace(/<div class="flex flex-col md:flex-row items-center justify-between gap-(?:32|16)">/g, '');
        content = content.replace(/<div class="flex-1(?: text-center md:text-left)?">/g, '');
        
        // Remove text-8xl headings and paragraphs
        content = content.replace(/<h3 class="text-(?:8xl|7xl)[^"]*">[^<]*<\/h3>/g, '');
        content = content.replace(/<p class="text-(?:8xl|4xl)[^"]*">[^<]*<\/p>/g, '');
        
        // Remove the broken span with inline-flex
        content = content.replace(/<span class="inline-flex items-center justify-center[^"]*">[^<]*<\/span>/g, '');
        
        // Remove DOMINATE THE MARKET with SVG
        content = content.replace(/DOMINATE THE MARKET\s*<svg[^>]*>.*?<\/svg>/g, '');
        
        // Remove Join 74K+ line
        content = content.replace(/<p[^>]*>Join 74K\+[^<]*<\/p>/g, '');
        
        // Fix p-32 rounded-[8rem] breadcrumbs
        content = content.replace(/p-32 rounded-\[8rem\]/g, 'p-4 rounded-lg');
        
        // Fix rounded-[5rem]
        content = content.replace(/rounded-\[5rem\]/g, 'rounded-xl');
        
        // Fix rounded-[8rem]
        content = content.replace(/rounded-\[8rem\]/g, 'rounded-full');
        
        // Fix shadow-[0_50px...] 
        content = content.replace(/shadow-\[0_50px[^\]]*\]/g, 'shadow-lg');
        
        // Fix border-[16px]
        content = content.replace(/border-\[16px\]/g, 'border-2');
        
        // Fix hover:scale-[1.02] and hover:scale-[1.05]
        content = content.replace(/hover:scale-\[1\.0[0-9]\]/g, '');
        
        // Fix text-7xl and text-8xl anywhere remaining
        content = content.replace(/text-8xl/g, 'text-2xl');
        content = content.replace(/text-7xl/g, 'text-xl');
        
        // Fix gap-32
        content = content.replace(/gap-32/g, 'gap-4');
        
        // Fix p-32 (but not p-3 or p-320)
        content = content.replace(/(?<=\s|")p-32(?=\s|")/g, 'p-6');
        
        // Clean orphaned </div> clusters (3+ in a row without content)
        content = content.replace(/(<\/div>){4,}/g, '</div></div>');
        
        // Clean empty <div></div> pairs
        content = content.replace(/<div[^>]*>\s*<\/div>/g, '');
        
        if (content !== original) {
          await client.query('UPDATE blog_posts SET content = $1 WHERE id = $2', [content, row.id]);
          fixed++;
          console.log(`  Fixed: ${row.slug}`);
        }
      }
      
      console.log(`\nDone. Fixed ${fixed} posts.`);
    } finally {
      client.release();
      await pool.end();
    }
  }

  cleanAllPosts().catch(console.error);
  