import { Resend } from 'resend';
import { db } from './db';
import { emailSubscribers, listings, blogPosts } from '@shared/schema';
import { eq, isNull, desc } from 'drizzle-orm';

// Lazy Resend client. Constructing Resend at module-load throws hard when
// RESEND_API_KEY is missing, which crashes the entire server boot on any env
// blip even though deal-digest is a once-weekly background job. Defer to
// first use and no-op gracefully so the rest of the app stays up.
let _resend: Resend | null = null;
function getResend(): Resend | null {
  if (_resend) return _resend;
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  _resend = new Resend(key);
  return _resend;
}

const CLEANBI_TIPS = [
  "Traffic count data: A location with over 20,000 cars per day on the home-bound side of the street typically sees 15% higher walk-in revenue.",
  "Utility cost ratios: Healthy laundromats keep total utility costs (gas, water, electric) between 20-28% of gross revenue. Higher than 30% indicates equipment inefficiency.",
  "Vend price sweet spots: Increasing your vend price by just $0.25 on a 20lb washer can add $1,000-$5,000 to your annual bottom line.",
  "Equipment age risks: Machines older than 12 years have 3x higher maintenance costs and 40% lower utility efficiency than modern high-extract models.",
  "DSCR requirements: SBA lenders typically look for a Debt Service Coverage Ratio (DSCR) of 1.35x. Ensure your NOI comfortably covers your debt obligations.",
  "Colleges outperform: Locations within 1.5 miles of non-residential college housing often generate 40% of their revenue from Wash-Dry-Fold delivery services.",
  "Population thresholds: For a standard 3,000 sq ft store, you want at least 12,000 people living in a 1-mile radius in urban markets.",
  "Triple-net leases: Always verify CAM (Common Area Maintenance) costs. NNN leases can hide significant expenses that aren't reflected in the base rent.",
  "Revenue multiples: Most stable laundromats sell for 1.5x to 2x annual gross revenue, or 4x to 5x net profit (EBITDA).",
  "WDF delivery: Adding a dedicated delivery route for Wash-Dry-Fold can add $40,000-$120,000 in incremental high-margin revenue without increasing storefront footprint."
];

export async function sendWeeklyDealDigest() {
  try {
    // 1. Fetch top 3 featured active marketplace listings
    const topListings = await db.select()
      .from(listings)
      .where(eq(listings.status, 'active'))
      .orderBy(desc(listings.featured), desc(listings.createdAt))
      .limit(3);

    // 2. Fetch most recent published blog post
    const [latestPost] = await db.select()
      .from(blogPosts)
      .where(eq(blogPosts.published, true))
      .orderBy(desc(blogPosts.createdAt))
      .limit(1);

    // 3. Get rotating tip
    const weekNumber = Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000));
    const tip = CLEANBI_TIPS[weekNumber % CLEANBI_TIPS.length];

    // 4. Fetch all active email subscribers
    const subscribers = await db.select()
      .from(emailSubscribers)
      .where(isNull(emailSubscribers.unsubscribedAt))
      .limit(2000);

    if (subscribers.length === 0) {
      return { sent: 0, message: "No active subscribers found" };
    }

    const buildHtml = (listingItems: any[], post: any, weeklyTip: string) => `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: sans-serif; color: #333; margin: 0; padding: 0; }
          .container { max-width: 600px; mx-auto; }
          .header { background-color: #0A1628; color: #C8A661; padding: 40px 20px; text-align: center; border-bottom: 4px solid #C8A661; }
          .header h1 { margin: 0; font-size: 28px; text-transform: uppercase; letter-spacing: 2px; }
          .header p { margin: 10px 0 0; color: #fff; font-size: 14px; opacity: 0.8; }
          .section { padding: 30px 20px; }
          .section-title { font-size: 18px; font-weight: bold; color: #0A1628; margin-bottom: 20px; border-bottom: 1px solid #eee; padding-bottom: 10px; }
          .card { border: 1px solid #eee; border-radius: 8px; padding: 20px; margin-bottom: 20px; }
          .listing-title { font-size: 18px; font-weight: bold; color: #0A1628; margin: 0 0 5px; }
          .listing-meta { font-size: 14px; color: #666; margin-bottom: 10px; }
          .price { color: #22C55E; font-weight: bold; font-size: 18px; }
          .badge { display: inline-block; background: #C8A661; color: #0A1628; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; margin-left: 10px; }
          .blog-title { font-size: 20px; font-weight: bold; color: #0A1628; text-decoration: none; }
          .blog-excerpt { font-size: 14px; color: #666; line-height: 1.6; margin: 10px 0; }
          .tip-box { border-left: 4px solid #C8A661; background: #f9f9f9; padding: 20px; font-style: italic; }
          .cta-block { background: #0A1628; color: #fff; padding: 40px 20px; text-align: center; border-radius: 8px; margin-top: 30px; }
          .btn { background: #C8A661; color: #0A1628; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block; margin-top: 20px; }
          .footer { padding: 20px; text-align: center; font-size: 12px; color: #999; }
          .footer a { color: #C8A661; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>WashBizHub</h1>
            <p>WEEKLY INDUSTRY INTELLIGENCE</p>
          </div>
          
          <div class="section">
            <div class="section-title">THIS WEEK'S TOP DEALS</div>
            ${listingItems.map(item => `
              <div class="card">
                <div class="listing-title">${item.title}</div>
                <div class="listing-meta">${item.city}, ${item.region}</div>
                <div>
                  <span class="price">\$${Number(item.priceOriginal).toLocaleString()}</span>
                  ${item.cleanbiScore ? `<span class="badge">CLEANBI: ${item.cleanbiScore}</span>` : ''}
                </div>
              </div>
            `).join('')}
          </div>

          ${post ? `
            <div class="section">
              <div class="section-title">LATEST FROM THE BLOG</div>
              <a href="https://washbizhub.com/blog/${post.slug}" class="blog-title">${post.title}</a>
              <p class="blog-excerpt">${post.excerpt || ''}</p>
              <a href="https://washbizhub.com/blog/${post.slug}" style="color: #C8A661; font-weight: bold; text-decoration: none;">Read Full Article &rarr;</a>
            </div>
          ` : ''}

          <div class="section">
            <div class="section-title">CLEANBI TIP OF THE WEEK</div>
            <div class="tip-box">
              ${weeklyTip}
            </div>
          </div>

          <div class="cta-block">
            <h2 style="margin: 0;">Upgrade to WashBizHub Pro</h2>
            <p style="margin: 10px 0 0; opacity: 0.8;">Get unlimited CLEANBI reports, AI deal scoring, and more for just $149/mo.</p>
            <a href="https://washbizhub.com/pricing" class="btn">View Pricing Plans</a>
          </div>

          <div class="footer">
            &copy; ${new Date().getFullYear()} WashBizHub. All rights reserved.<br>
            <a href="https://washbizhub.com/unsubscribe">Unsubscribe</a> from these weekly updates.
          </div>
        </div>
      </body>
      </html>
    `;

    const htmlContent = buildHtml(topListings, latestPost, tip);
    let sentCount = 0;

    // Batching logic (50 per batch)
    for (let i = 0; i < subscribers.length; i += 50) {
      const batch = subscribers.slice(i, i + 50);
      const emails = batch.map(s => s.email);

      const resend = getResend();
      if (!resend) {
        console.warn('[Deal Digest] RESEND_API_KEY missing — skipping batch send.');
        break;
      }
      await resend.emails.send({
        from: 'WashBizHub Weekly <digest@washbizhub.com>',
        to: emails,
        subject: 'WashBizHub Weekly: Top Laundromat Deals + CLEANBI Tip',
        html: htmlContent,
      });

      sentCount += emails.length;
      if (i + 50 < subscribers.length) {
        await new Promise(resolve => setTimeout(resolve, 200));
      }
    }

    return { sent: sentCount };
  } catch (error: any) {
    console.error("Error sending weekly deal digest:", error);
    throw error;
  }
}
