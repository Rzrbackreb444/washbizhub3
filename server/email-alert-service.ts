// Superstore alert sender — Amazon-equipment price drops, back-in-stock,
// new product, deal alerts, and browse-abandonment. All wrapped in the
// branded navy/gold layout (server/email/_layout.ts) so every send carries
// consistent header/footer, AAdvantage CTA, unsubscribe, and copyright.
//
// Project policy: no emoji in subjects or body — copy is direct, branded.

import { Resend } from 'resend';
import { wrapEmail } from './email/_layout';

// Lazy Resend client — see server/deal-digest.ts for rationale. Top-level
// `new Resend(undefined)` throws and takes down the whole server on env blips
// even though alert sending is a background/cron concern.
let _resend: Resend | null = null;
function getResend(): Resend | null {
  if (_resend) return _resend;
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  _resend = new Resend(key);
  return _resend;
}
const resend: Resend = new Proxy({} as Resend, {
  get(_t, prop) {
    const client = getResend();
    if (!client) {
      throw new Error('RESEND_API_KEY missing — email alert skipped.');
    }
    return (client as any)[prop];
  },
});
const FROM_EMAIL = 'WashBizHub Alerts <alerts@washbizhub.com>';
const ADMIN_EMAIL = 'info@washbizhub.com';
const SUPERSTORE_PREFS = 'https://washbizhub.com/superstore/preferences';

interface PriceDropAlert {
  email: string;
  productTitle: string;
  productASIN: string;
  oldPrice: number;
  newPrice: number;
  savings: number;
  savingsPercent: number;
  productUrl: string;
}

interface BackInStockAlert {
  email: string;
  productTitle: string;
  productASIN: string;
  productUrl: string;
}

interface NewProductAlert {
  email: string;
  category: string;
  products: Array<{
    title: string;
    asin: string;
    price: number;
    url: string;
  }>;
}

interface DealAlert {
  email: string;
  deals: Array<{
    title: string;
    asin: string;
    originalPrice: number;
    salePrice: number;
    discount: number;
    url: string;
  }>;
}

interface BrowseAbandonmentReminder {
  email: string;
  products: Array<{
    title: string;
    asin: string;
    price: number;
    url: string;
  }>;
}

function escHtml(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Send price drop alert
export async function sendPriceDropAlert(data: PriceDropAlert) {
  try {
    const inner = `
      <div style="padding:32px;">
        <p style="color:#C8A661; margin:0 0 6px; font-size:11px; letter-spacing:0.16em; font-weight:700; text-transform:uppercase;">Price Drop Alert</p>
        <h1 style="color:#ffffff; margin:0 0 18px; font-size:22px;">${escHtml(data.productTitle)}</h1>

        <div style="background:rgba(200,166,97,0.08); border:1px solid rgba(200,166,97,0.25); border-radius:8px; padding:18px; margin:0 0 22px;">
          <p style="font-size:13px; color:#94a3b8; margin:0;">Was: <span style="text-decoration:line-through;">$${data.oldPrice.toFixed(2)}</span></p>
          <p style="font-size:30px; color:#C8A661; font-weight:700; margin:8px 0;">Now: $${data.newPrice.toFixed(2)}</p>
          <p style="font-size:15px; color:#22c55e; font-weight:700; margin:0;">You save ${data.savingsPercent.toFixed(0)}% ($${data.savings.toFixed(2)})</p>
        </div>

        <div style="text-align:center; margin:22px 0;">
          <a href="${escHtml(data.productUrl)}" style="display:inline-block; background:#C8A661; color:#09152B; padding:14px 30px; text-decoration:none; border-radius:6px; font-weight:700; font-size:14px; letter-spacing:0.04em;">VIEW PRODUCT →</a>
        </div>

        <p style="font-size:12px; color:#ffffff66; margin:18px 0 0;">
          Price checked ${new Date().toLocaleDateString()}. Live pricing may change at the retailer.
        </p>
      </div>`;

    await resend.emails.send({
      from: FROM_EMAIL,
      to: data.email,
      subject: `Price drop on ${data.productTitle.slice(0, 80)} — save $${data.savings.toFixed(2)}`,
      html: wrapEmail(inner, {
        preheader: `Save $${data.savings.toFixed(2)} (${data.savingsPercent.toFixed(0)}% off)`,
        unsubscribeUrl: SUPERSTORE_PREFS,
      }),
    });

    console.log(`[email] Price drop sent → ${data.email} (${data.productASIN})`);
  } catch (error) {
    console.error('[email] Price drop FAILED:', error);
    throw error;
  }
}

// Send back-in-stock alert
export async function sendBackInStockAlert(data: BackInStockAlert) {
  try {
    const inner = `
      <div style="padding:32px;">
        <p style="color:#C8A661; margin:0 0 6px; font-size:11px; letter-spacing:0.16em; font-weight:700; text-transform:uppercase;">Back In Stock</p>
        <h1 style="color:#ffffff; margin:0 0 14px; font-size:22px;">${escHtml(data.productTitle)}</h1>
        <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 22px;">It's back. Inventory tends to move fast on this one — grab it while it's available.</p>
        <div style="text-align:center; margin:22px 0;">
          <a href="${escHtml(data.productUrl)}" style="display:inline-block; background:#C8A661; color:#09152B; padding:14px 30px; text-decoration:none; border-radius:6px; font-weight:700; font-size:14px; letter-spacing:0.04em;">VIEW PRODUCT →</a>
        </div>
      </div>`;

    await resend.emails.send({
      from: FROM_EMAIL,
      to: data.email,
      subject: `Back in stock: ${data.productTitle.slice(0, 100)}`,
      html: wrapEmail(inner, {
        preheader: `${data.productTitle} is available again`,
        unsubscribeUrl: SUPERSTORE_PREFS,
      }),
    });

    console.log(`[email] Back-in-stock sent → ${data.email} (${data.productASIN})`);
  } catch (error) {
    console.error('[email] Back-in-stock FAILED:', error);
    throw error;
  }
}

// Send new product alert
export async function sendNewProductAlert(data: NewProductAlert) {
  try {
    const productList = data.products.map(p => `
      <div style="background:rgba(200,166,97,0.06); border:1px solid rgba(200,166,97,0.2); border-radius:8px; padding:14px; margin:0 0 10px;">
        <h3 style="margin:0 0 8px; color:#ffffff; font-size:15px; font-weight:700;">${escHtml(p.title)}</h3>
        <p style="font-size:18px; color:#C8A661; font-weight:700; margin:8px 0;">$${p.price.toFixed(2)}</p>
        <a href="${escHtml(p.url)}" style="color:#C8A661; text-decoration:none; font-size:13px; font-weight:600;">View details →</a>
      </div>
    `).join('');

    const inner = `
      <div style="padding:32px;">
        <p style="color:#C8A661; margin:0 0 6px; font-size:11px; letter-spacing:0.16em; font-weight:700; text-transform:uppercase;">New In Catalog</p>
        <h1 style="color:#ffffff; margin:0 0 18px; font-size:22px;">New ${escHtml(data.category)} just added</h1>
        <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 18px;">Latest additions to our ${escHtml(data.category)} lineup:</p>

        ${productList}

        <div style="text-align:center; margin:22px 0 0;">
          <a href="https://washbizhub.com/superstore?category=${encodeURIComponent(data.category)}" style="display:inline-block; background:#C8A661; color:#09152B; padding:14px 30px; text-decoration:none; border-radius:6px; font-weight:700; font-size:14px; letter-spacing:0.04em;">BROWSE ALL ${escHtml(data.category.toUpperCase())} →</a>
        </div>
      </div>`;

    await resend.emails.send({
      from: FROM_EMAIL,
      to: data.email,
      subject: `New ${data.category} added to the WashBizHub Superstore`,
      html: wrapEmail(inner, {
        preheader: `${data.products.length} new ${data.category} item${data.products.length === 1 ? '' : 's'} just added`,
        unsubscribeUrl: SUPERSTORE_PREFS,
      }),
    });

    console.log(`[email] New product alert sent → ${data.email} category=${data.category}`);
  } catch (error) {
    console.error('[email] New product alert FAILED:', error);
    throw error;
  }
}

// Send deal alert
export async function sendDealAlert(data: DealAlert) {
  try {
    const dealsList = data.deals.map(d => `
      <div style="background:rgba(200,166,97,0.06); border:1px solid rgba(200,166,97,0.2); border-radius:8px; padding:14px; margin:0 0 10px;">
        <h3 style="margin:0 0 8px; color:#ffffff; font-size:15px; font-weight:700;">${escHtml(d.title)}</h3>
        <p style="font-size:13px; color:#94a3b8; margin:0;">Was: <span style="text-decoration:line-through;">$${d.originalPrice.toFixed(2)}</span></p>
        <p style="font-size:22px; color:#22c55e; font-weight:700; margin:6px 0;">Now: $${d.salePrice.toFixed(2)}</p>
        <p style="color:#ef4444; font-weight:700; font-size:13px; margin:0 0 10px;">${d.discount.toFixed(0)}% off</p>
        <a href="${escHtml(d.url)}" style="color:#C8A661; text-decoration:none; font-size:13px; font-weight:600;">Grab this deal →</a>
      </div>
    `).join('');

    const inner = `
      <div style="padding:32px;">
        <p style="color:#C8A661; margin:0 0 6px; font-size:11px; letter-spacing:0.16em; font-weight:700; text-transform:uppercase;">Equipment Deals</p>
        <h1 style="color:#ffffff; margin:0 0 18px; font-size:22px;">Limited-time deals matching your watch list</h1>

        ${dealsList}

        <p style="font-size:12px; color:#ffffff66; margin:22px 0 0;">
          Sale prices are time-limited and can change without notice at the retailer.
        </p>
      </div>`;

    await resend.emails.send({
      from: FROM_EMAIL,
      to: data.email,
      subject: `${data.deals.length} equipment deal${data.deals.length === 1 ? '' : 's'} matched your watch list`,
      html: wrapEmail(inner, {
        preheader: `${data.deals.length} discounted item${data.deals.length === 1 ? '' : 's'} for you`,
        unsubscribeUrl: SUPERSTORE_PREFS,
      }),
    });

    console.log(`[email] Deal alert sent → ${data.email}`);
  } catch (error) {
    console.error('[email] Deal alert FAILED:', error);
    throw error;
  }
}

// Send browse abandonment reminder
export async function sendBrowseAbandonmentReminder(data: BrowseAbandonmentReminder) {
  try {
    const productList = data.products.map(p => `
      <div style="background:rgba(200,166,97,0.06); border:1px solid rgba(200,166,97,0.2); border-radius:8px; padding:14px; margin:0 0 10px;">
        <h3 style="margin:0 0 8px; color:#ffffff; font-size:15px; font-weight:700;">${escHtml(p.title)}</h3>
        <p style="font-size:18px; color:#C8A661; font-weight:700; margin:8px 0;">$${p.price.toFixed(2)}</p>
        <a href="${escHtml(p.url)}" style="color:#C8A661; text-decoration:none; font-size:13px; font-weight:600;">Continue shopping →</a>
      </div>
    `).join('');

    const inner = `
      <div style="padding:32px;">
        <p style="color:#C8A661; margin:0 0 6px; font-size:11px; letter-spacing:0.16em; font-weight:700; text-transform:uppercase;">Pick Up Where You Left Off</p>
        <h1 style="color:#ffffff; margin:0 0 18px; font-size:22px;">Still interested in these?</h1>
        <p style="color:#ffffffcc; font-size:15px; line-height:1.6; margin:0 0 18px;">You were checking these out earlier — they're still available.</p>

        ${productList}

        <p style="color:#ffffffcc; font-size:14px; line-height:1.6; margin:22px 0 14px;">
          Questions? Our equipment experts will help you size the right machine for your room.
        </p>
        <div style="text-align:center; margin:18px 0 0;">
          <a href="https://washbizhub.com/consultation" style="display:inline-block; background:#C8A661; color:#09152B; padding:14px 30px; text-decoration:none; border-radius:6px; font-weight:700; font-size:14px; letter-spacing:0.04em;">GET EXPERT ADVICE →</a>
        </div>
      </div>`;

    await resend.emails.send({
      from: FROM_EMAIL,
      to: data.email,
      subject: `Don't forget — products you were looking at`,
      html: wrapEmail(inner, {
        preheader: `${data.products.length} item${data.products.length === 1 ? '' : 's'} still in your browse history`,
        unsubscribeUrl: SUPERSTORE_PREFS,
      }),
    });

    console.log(`[email] Browse abandonment sent → ${data.email}`);
  } catch (error) {
    console.error('[email] Browse abandonment FAILED:', error);
    throw error;
  }
}

// Notify admin of new alert subscription — internal ops ping, plain HTML.
export async function notifyAdminNewAlert(type: string, email: string, details: string) {
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: ADMIN_EMAIL,
      subject: `[ops] New ${type} alert subscription`,
      html: `
        <div style="font-family:Arial,sans-serif;">
          <h2>New Alert Subscription</h2>
          <p><strong>Type:</strong> ${escHtml(type)}</p>
          <p><strong>Email:</strong> ${escHtml(email)}</p>
          <p><strong>Details:</strong> ${escHtml(details)}</p>
          <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
        </div>
      `,
    });
  } catch (error) {
    console.error('[email] notifyAdminNewAlert FAILED:', error);
  }
}
