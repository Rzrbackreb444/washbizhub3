import { db } from './db';
import { sql } from 'drizzle-orm';

interface PartnerLink {
  domain: string;
  canonical: string;
  searchPattern: string;
  description: string;
}

const PARTNER_LINKS: PartnerLink[] = [
  {
    domain: 'go.laundry.equipment',
    canonical: 'https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry',
    searchPattern: 'go.laundry.equipment',
    description: 'AAdvantage Laundry Systems',
  },
  {
    domain: 'atmdepot.com',
    canonical: 'https://atmdepot.com/laundromat',
    searchPattern: 'atmdepot.com',
    description: 'ATMDepot',
  },
  {
    domain: 'washbizhub.com/cleanbi',
    canonical: 'https://washbizhub.com/cleanbi-explorer',
    searchPattern: 'cleanbi-explorer',
    description: 'WashBizHub CLEANBI',
  },
  {
    domain: 'washbizhub.com/funding',
    canonical: 'https://washbizhub.com/funding-wizard',
    searchPattern: 'funding-wizard',
    description: 'WashBizHub Funding Wizard',
  },
];

interface LinkFix {
  broken: string;
  correct: string;
  description: string;
}

const LINK_FIXES: LinkFix[] = [
  { broken: 'go.laundry.equipment/laundromat-fb-group-aadvantage"', correct: 'go.laundry.equipment/laundromat-fb-group-aadvantage-laundry"', description: 'AAdvantage truncated (double quote)' },
  { broken: "go.laundry.equipment/laundromat-fb-group-aadvantage'", correct: "go.laundry.equipment/laundromat-fb-group-aadvantage-laundry'", description: 'AAdvantage truncated (single quote)' },
  { broken: 'go.laundry.equipment/laundromat-fb-group-aadvantage<', correct: 'go.laundry.equipment/laundromat-fb-group-aadvantage-laundry<', description: 'AAdvantage truncated (tag close)' },
  { broken: 'go.laundry.equipment/laundromat-fb-group-aadvantage ', correct: 'go.laundry.equipment/laundromat-fb-group-aadvantage-laundry ', description: 'AAdvantage truncated (space)' },
  { broken: 'go.laundry.equipment/laundromat-fb-group-aadvantage\\n', correct: 'go.laundry.equipment/laundromat-fb-group-aadvantage-laundry\\n', description: 'AAdvantage truncated (newline)' },
  { broken: 'atmdepot.com"', correct: 'atmdepot.com/laundromat"', description: 'ATMDepot missing /laundromat path (double quote)' },
  { broken: "atmdepot.com'", correct: "atmdepot.com/laundromat'", description: 'ATMDepot missing /laundromat path (single quote)' },
  { broken: 'atmdepot.com<', correct: 'atmdepot.com/laundromat<', description: 'ATMDepot missing /laundromat path (tag close)' },
  { broken: 'http://go.laundry.equipment', correct: 'https://go.laundry.equipment', description: 'AAdvantage using http instead of https' },
  { broken: 'http://atmdepot.com', correct: 'https://atmdepot.com', description: 'ATMDepot using http instead of https' },
];

export async function runLinkGuardian(): Promise<{ fixed: number; issues: string[] }> {
  const issues: string[] = [];
  let totalFixed = 0;

  try {
    for (const fix of LINK_FIXES) {
      const result = await db.execute(sql`
        UPDATE blog_posts 
        SET content = REPLACE(content, ${fix.broken}, ${fix.correct})
        WHERE content LIKE ${'%' + fix.broken + '%'}
      `);
      const count = (result as any)?.rowCount || 0;
      if (count > 0) {
        totalFixed += count;
        issues.push(`Fixed ${count} posts: ${fix.description}`);
        console.log(`[LinkGuardian] Fixed ${count} posts: ${fix.description}`);
      }
    }

    const warnings = await detectMalformedLinks();
    issues.push(...warnings);

    if (totalFixed === 0 && warnings.length === 0) {
      console.log('[LinkGuardian] All partner links verified correct');
    }

    return { fixed: totalFixed, issues };
  } catch (e) {
    console.error('[LinkGuardian] Error (non-fatal):', e);
    return { fixed: 0, issues: ['LinkGuardian encountered an error: ' + String(e)] };
  }
}

async function detectMalformedLinks(): Promise<string[]> {
  const warnings: string[] = [];

  const aadvCheck = await db.execute(sql`
    SELECT slug FROM blog_posts 
    WHERE content LIKE '%go.laundry.equipment%'
      AND content NOT LIKE '%go.laundry.equipment/laundromat-fb-group-aadvantage-laundry%'
      AND published = true
  `);
  for (const row of (aadvCheck as any)?.rows || []) {
    warnings.push(`WARNING: ${row.slug} has malformed AAdvantage link`);
    console.warn(`[LinkGuardian] WARNING: ${row.slug} has malformed AAdvantage link`);
  }

  const atmdCheck = await db.execute(sql`
    SELECT slug FROM blog_posts
    WHERE content LIKE '%atmdepot.com%'
      AND content NOT LIKE '%atmdepot.com/laundromat%'
      AND published = true
  `);
  for (const row of (atmdCheck as any)?.rows || []) {
    warnings.push(`WARNING: ${row.slug} has malformed ATMDepot link`);
    console.warn(`[LinkGuardian] WARNING: ${row.slug} has malformed ATMDepot link`);
  }

  const httpCheck = await db.execute(sql`
    SELECT slug FROM blog_posts
    WHERE (content LIKE '%http://go.laundry.equipment%' OR content LIKE '%http://atmdepot.com%')
      AND published = true
  `);
  for (const row of (httpCheck as any)?.rows || []) {
    warnings.push(`WARNING: ${row.slug} uses http:// instead of https:// for partner link`);
    console.warn(`[LinkGuardian] WARNING: ${row.slug} uses http:// for partner link`);
  }

  return warnings;
}

export async function getLinkHealthReport(): Promise<{
  total_published_posts: number;
  partner_links: {
    name: string;
    canonical_url: string;
    posts_with_link: number;
    posts_with_broken_link: number;
    broken_slugs: string[];
    status: 'healthy' | 'warning' | 'error';
  }[];
  overall_status: 'healthy' | 'warning' | 'error';
}> {
  try {
    const totalResult = await db.execute(sql`SELECT COUNT(*)::int as count FROM blog_posts WHERE published = true`);
    const total_published_posts = (totalResult as any)?.rows?.[0]?.count || 0;

    const partnerResults = [];

    const aadvTotal = await db.execute(sql`SELECT COUNT(*)::int as c FROM blog_posts WHERE content LIKE '%go.laundry.equipment%' AND published = true`);
    const aadvCorrect = await db.execute(sql`SELECT COUNT(*)::int as c FROM blog_posts WHERE content LIKE '%go.laundry.equipment/laundromat-fb-group-aadvantage-laundry%' AND published = true`);
    const aadvBroken = await db.execute(sql`SELECT slug FROM blog_posts WHERE content LIKE '%go.laundry.equipment%' AND content NOT LIKE '%go.laundry.equipment/laundromat-fb-group-aadvantage-laundry%' AND published = true`);
    const aadvBrokenSlugs = ((aadvBroken as any)?.rows || []).map((r: any) => r.slug);
    partnerResults.push({
      name: 'AAdvantage Laundry Systems',
      canonical_url: 'https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry',
      posts_with_link: (aadvTotal as any)?.rows?.[0]?.c || 0,
      posts_with_broken_link: aadvBrokenSlugs.length,
      broken_slugs: aadvBrokenSlugs,
      status: aadvBrokenSlugs.length > 0 ? 'error' as const : 'healthy' as const,
    });

    const atmdTotal = await db.execute(sql`SELECT COUNT(*)::int as c FROM blog_posts WHERE content LIKE '%atmdepot.com%' AND published = true`);
    const atmdCorrect = await db.execute(sql`SELECT COUNT(*)::int as c FROM blog_posts WHERE content LIKE '%atmdepot.com/laundromat%' AND published = true`);
    const atmdBroken = await db.execute(sql`SELECT slug FROM blog_posts WHERE content LIKE '%atmdepot.com%' AND content NOT LIKE '%atmdepot.com/laundromat%' AND published = true`);
    const atmdBrokenSlugs = ((atmdBroken as any)?.rows || []).map((r: any) => r.slug);
    partnerResults.push({
      name: 'ATMDepot',
      canonical_url: 'https://atmdepot.com/laundromat',
      posts_with_link: (atmdTotal as any)?.rows?.[0]?.c || 0,
      posts_with_broken_link: atmdBrokenSlugs.length,
      broken_slugs: atmdBrokenSlugs,
      status: atmdBrokenSlugs.length > 0 ? 'error' as const : 'healthy' as const,
    });

    const cleanbiTotal = await db.execute(sql`SELECT COUNT(*)::int as c FROM blog_posts WHERE content LIKE '%cleanbi-explorer%' AND published = true`);
    partnerResults.push({
      name: 'WashBizHub CLEANBI',
      canonical_url: 'https://washbizhub.com/cleanbi-explorer',
      posts_with_link: (cleanbiTotal as any)?.rows?.[0]?.c || 0,
      posts_with_broken_link: 0,
      broken_slugs: [],
      status: 'healthy' as const,
    });

    const fundingTotal = await db.execute(sql`SELECT COUNT(*)::int as c FROM blog_posts WHERE content LIKE '%funding-wizard%' AND published = true`);
    partnerResults.push({
      name: 'WashBizHub Funding Wizard',
      canonical_url: 'https://washbizhub.com/funding-wizard',
      posts_with_link: (fundingTotal as any)?.rows?.[0]?.c || 0,
      posts_with_broken_link: 0,
      broken_slugs: [],
      status: 'healthy' as const,
    });

    const hasError = partnerResults.some(p => p.status === 'error');
    const hasWarning = partnerResults.some(p => p.status === 'warning');

    return {
      total_published_posts,
      partner_links: partnerResults,
      overall_status: hasError ? 'error' : hasWarning ? 'warning' : 'healthy',
    };
  } catch (e) {
    console.error('[LinkGuardian] Health report error:', e);
    return {
      total_published_posts: 0,
      partner_links: [],
      overall_status: 'error',
    };
  }
}
