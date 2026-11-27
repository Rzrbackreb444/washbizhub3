const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const ATM_CTA = `<div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 8px; padding: 28px; margin: 32px 0; border: 1px solid #2D731D;">
  <p style="color: #2D731D; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 8px;">Revenue Booster</p>
  <h3 style="color: #ffffff; margin: 0 0 12px 0; font-size: 22px;">Add an ATM to Your Laundromat — Free Placement Available</h3>
  <p style="color: #cbd5e1; margin-bottom: 20px;">ATMDepot.com offers <strong style="color: #ffffff;">exclusive perks for our Facebook community members</strong>: discounted Genmega ATMs, free processing, free ATM placement options, and next-business-day ACH deposits. An ATM generates additional surcharge revenue from every customer visit.</p>
  <a href="https://atmdepot.com/laundromat" target="_blank" rel="noopener" style="display: inline-block; background: #FDC318; color: #000000; padding: 14px 32px; border-radius: 6px; font-weight: 700; text-decoration: none; font-size: 16px;">Get Your Free ATM Quote</a>
  <p style="color: #94a3b8; font-size: 13px; margin-top: 12px;">Exclusive to Laundromat Facebook Group members. Free placement or discounted purchase available.</p>
</div>`;

const FUNDING_CTA = `<div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 8px; padding: 28px; margin: 32px 0; border: 1px solid #339900;">
  <p style="color: #339900; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 8px;">Startup Funding</p>
  <h3 style="color: #ffffff; margin: 0 0 12px 0; font-size: 22px;">Need Funding? Get Pre-Qualified in Minutes</h3>
  <p style="color: #cbd5e1; margin-bottom: 20px;">The Laundromat Financial Group through Preferred Funding offers <strong style="color: #ffffff;">$50K-$500K+ in startup capital</strong> using personal credit, SBA loans, and creative financing strategies. Pre-qualify now — no obligation, no impact on your credit score.</p>
  <a href="https://preferredfundinggroup.wufoo.com/forms/z84eu6p0dp3x12/" target="_blank" rel="noopener" style="display: inline-block; background: #339900; color: #ffffff; padding: 14px 32px; border-radius: 6px; font-weight: 700; text-decoration: none; font-size: 16px;">Pre-Qualify for Funding Now</a>
  <p style="color: #94a3b8; font-size: 13px; margin-top: 12px;">Referred by Nick Kremers. $50K-$500K+ available. Multiple funding options.</p>
</div>`;

async function addCTAs() {
  const client = await pool.connect();
  try {
    const posts = await client.query("SELECT id, slug, content FROM blog_posts WHERE slug LIKE 'how-to-start-laundromat%2026'");
    let updated = 0;
    let skipped = 0;
    
    for (const post of posts.rows) {
      const hasATM = post.content.includes('atmdepot.com/laundromat');
      const hasFunding = post.content.includes('preferredfundinggroup');
      
      if (hasATM && hasFunding) {
        skipped++;
        continue;
      }
      
      let newContent = post.content;
      
      // Insert ATM CTA before the bottom CTA (which starts with "Ready to Get Started")
      if (!hasATM) {
        const bottomCtaIndex = newContent.lastIndexOf('Ready to Get Started');
        if (bottomCtaIndex > -1) {
          // Find the div start before "Ready to Get Started"
          const divStart = newContent.lastIndexOf('<div style="background: linear-gradient', bottomCtaIndex);
          if (divStart > -1) {
            newContent = newContent.slice(0, divStart) + ATM_CTA + '\n\n' + FUNDING_CTA + '\n\n' + newContent.slice(divStart);
          } else {
            // Fallback: add before cross-links
            const crossLinksIndex = newContent.lastIndexOf('<div style="background: linear-gradient(135deg, rgba(200,166,97');
            if (crossLinksIndex > -1) {
              newContent = newContent.slice(0, crossLinksIndex) + ATM_CTA + '\n\n' + FUNDING_CTA + '\n\n' + newContent.slice(crossLinksIndex);
            } else {
              newContent += '\n\n' + ATM_CTA + '\n\n' + FUNDING_CTA;
            }
          }
        } else {
          // No bottom CTA found, add before cross-links
          const crossLinksIndex = newContent.lastIndexOf('<div style="background: linear-gradient(135deg, rgba(200,166,97');
          if (crossLinksIndex > -1) {
            newContent = newContent.slice(0, crossLinksIndex) + ATM_CTA + '\n\n' + FUNDING_CTA + '\n\n' + newContent.slice(crossLinksIndex);
          } else {
            newContent += '\n\n' + ATM_CTA + '\n\n' + FUNDING_CTA;
          }
        }
      } else if (!hasFunding) {
        // Has ATM but not funding - add funding after ATM CTA
        const atmEnd = newContent.indexOf('</div>', newContent.indexOf('atmdepot.com/laundromat'));
        if (atmEnd > -1) {
          const insertPos = atmEnd + 6;
          newContent = newContent.slice(0, insertPos) + '\n\n' + FUNDING_CTA + newContent.slice(insertPos);
        } else {
          newContent += '\n\n' + FUNDING_CTA;
        }
      }
      
      await client.query('UPDATE blog_posts SET content = $1 WHERE id = $2', [newContent, post.id]);
      updated++;
      console.log(`Updated: ${post.slug}`);
    }
    
    console.log(`\nDone! Updated: ${updated}, Skipped (already had CTAs): ${skipped}`);
  } finally {
    client.release();
    await pool.end();
  }
}

addCTAs().catch(e => { console.error(e); process.exit(1); });
