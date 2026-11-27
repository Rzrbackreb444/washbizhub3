export function extractHeadings(html: string): { id: string; text: string; level: number }[] {
  const headings: { id: string; text: string; level: number }[] = [];
  const regex = /<h([23])[^>]*>(.*?)<\/h[23]>/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    const text = match[2].replace(/<[^>]*>/g, '').trim();
    if (text.length > 3) {
      const id = text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      headings.push({ id, text, level: parseInt(match[1]) });
    }
  }
  return headings;
}

export function extractFaqFromContent(html: string): { question: string; answer: string }[] {
  const seen = new Set<string>();
  const faqs: { question: string; answer: string }[] = [];
  const addFaq = (q: string, a: string) => {
    const question = q.replace(/<[^>]*>/g, '').trim().replace(/\?*$/, '?');
    const answer = a.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().substring(0, 500);
    const key = question.toLowerCase();
    if (question.length > 10 && answer.length > 20 && !seen.has(key)) {
      seen.add(key);
      faqs.push({ question, answer });
    }
  };
  const qWords = "What|How|Why|When|Where|Who|Is|Can|Do|Does|Should|Will|Are|Which|Cost|Average";
  const headingPatterns = [
    new RegExp(`<h[23][^>]*>\\s*((?:${qWords})[^<]*\\??)\\s*</h[23]>\\s*(?:<p[^>]*>)([\\s\\S]*?)(?=<h[23]|$)`, 'gi'),
    new RegExp(`<strong>\\s*((?:${qWords})[^<]*\\??)\\s*</strong>\\s*([\\s\\S]*?)(?=<strong>|<h[23]|$)`, 'gi'),
    /<details[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>\s*([\s\S]*?)<\/details>/gi,
    new RegExp(`<dt[^>]*>\\s*((?:${qWords})[^<]*\\??)\\s*</dt>\\s*<dd[^>]*>([\\s\\S]*?)</dd>`, 'gi'),
    new RegExp(`<h[234][^>]*>\\s*(?:\\d+\\.?\\s*)?((?:${qWords})[^<]*\\??)\\s*</h[234]>\\s*<(?:p|div|ul|ol)[^>]*>([\\s\\S]*?)(?=<h[234]|$)`, 'gi'),
  ];
  for (const pattern of headingPatterns) {
    let match;
    while ((match = pattern.exec(html)) !== null) {
      addFaq(match[1], match[2]);
    }
  }
  return faqs.slice(0, 10);
}

export function injectHeadingIds(html: string): string {
  return html.replace(/<h([23])([^>]*)>(.*?)<\/h([23])>/gi, (match, level, attrs, text, closeLevel) => {
    const plainText = text.replace(/<[^>]*>/g, '').trim();
    const id = plainText.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (attrs.includes('id=')) return match;
    return `<h${level} id="${id}"${attrs}>${text}</h${closeLevel}>`;
  });
}

const INTERNAL_LINK_TERMS: { pattern: RegExp; href: string; label: string }[] = [
  { pattern: /\bCLEANBI\s+(?:score|analysis|report|grade|location\s+(?:score|intelligence|scoring))\b/i, href: "/cleanbi-explorer", label: "CLEANBI" },
  { pattern: /\blaundromat\s+valuation\b/i, href: "/calculators", label: "laundromat valuation" },
  { pattern: /\bequipment\s+financ(?:ing|e)\b/i, href: "/funding-wizard", label: "equipment financing" },
  { pattern: /\bSBA\s+loan(?:s)?\b/i, href: "/funding-wizard", label: "SBA loans" },
  { pattern: /\bfunding\s+wizard\b/i, href: "/funding-wizard", label: "Funding Wizard" },
  { pattern: /\bService\s+Guy\s+AI\b/i, href: "/service-guy-ai", label: "Service Guy AI" },
  { pattern: /\blaundromat\s+locator\b/i, href: "/cleanbi-map", label: "Laundromat Locator" },
  { pattern: /\bROI\s+calculator\b/i, href: "/calculators", label: "ROI calculator" },
  { pattern: /\bstartup\s+cost(?:s)?\s+calculator\b/i, href: "/calculators", label: "startup costs calculator" },
  { pattern: /\bdue\s+diligence\s+checklist\b/i, href: "/blog/laundromat-due-diligence-checklist-2026", label: "due diligence checklist" },
];

export function autoLinkTerms(html: string): string {
  let out = html;
  const linked = new Set<string>();

  for (const term of INTERNAL_LINK_TERMS) {
    if (linked.has(term.href)) continue;

    // Recompute protected ranges against the CURRENT string on every pass so
    // offsets can never drift after a prior injection. Previously these ranges
    // were computed once and shifted by hand; the math drifted, eventually
    // letting a term match INSIDE an existing <a>, which produced nested anchors
    // that the HTML parser mangles — silently truncating the rest of the article.
    const skipTagRanges: [number, number][] = [];
    const skipTagPattern = /<(a|h[1-6]|pre|code|blockquote)\b[^>]*>[\s\S]*?<\/\1>/gi;
    let skipMatch;
    while ((skipMatch = skipTagPattern.exec(out)) !== null) {
      skipTagRanges.push([skipMatch.index, skipMatch.index + skipMatch[0].length]);
    }

    const freshPattern = new RegExp(term.pattern.source, term.pattern.flags);
    const match = freshPattern.exec(out);
    if (!match) continue;
    const pos = match.index;
    const isInsideSkipTag = skipTagRanges.some(([s, e]) => pos >= s && pos < e);
    if (isInsideSkipTag) continue;

    const matched = match[0];
    const replacement = `<a href="${term.href}" class="internal-auto-link">${matched}</a>`;
    out = out.substring(0, pos) + replacement + out.substring(pos + matched.length);
    linked.add(term.href);
  }
  return out;
}

export function addLeadIntroClass(html: string): string {
  const firstPMatch = html.match(/(<p)((?:\s[^>]*)?>)([\s\S]*?)(<\/p>)/i);
  if (!firstPMatch) return html;
  const plainText = firstPMatch[3].replace(/<[^>]*>/g, '').trim();
  if (plainText.length >= 80) {
    const idx = html.indexOf(firstPMatch[0]);
    if (idx === -1) return html;
    return html.substring(0, idx) +
      `<p class="lead-intro"${firstPMatch[2]}${firstPMatch[3]}${firstPMatch[4]}` +
      html.substring(idx + firstPMatch[0].length);
  }
  return html;
}

export function cleanBlogContent(html: string, title: string): string {
  let out = html.trim();

  out = out.replace(/^(\s*<h1[^>]*>)([\s\S]*?)(<\/h1>)/i, (match, _open, inner, _close) => {
    const innerText = inner.replace(/<[^>]*>/g, '').trim().toLowerCase();
    const titleLower = title.toLowerCase().trim();
    const overlap = innerText.length > 0 && titleLower.length > 0 &&
      (innerText.includes(titleLower.substring(0, 25)) ||
       titleLower.includes(innerText.substring(0, 25)));
    return overlap ? '' : match;
  });

  out = out.replace(/^\s*<p[^>]*style="[^"]*(?:color:\s*#94a3b8|color:\s*rgb\(148)[^"]*"[^>]*>[\s\S]*?<\/p>/i, '');

  out = out.replace(/<(h[1-6])(\s+)style="[^"]*"([^>]*)>/gi, '<$1$2$3>');
  out = out.replace(/<(h[1-6])\s+>/gi, '<$1>');

  out = out.replace(/<p(\s+)style="([^"]*)"([^>]*)>/gi, (_m, sp, style, rest) => {
    const cleaned = style
      .replace(/font-size:[^;]+;?/gi, '')
      .replace(/line-height:[^;]+;?/gi, '')
      .replace(/margin[^:]*:[^;]+;?/gi, '')
      .trim()
      .replace(/;+$/, '');
    return cleaned ? `<p${sp}style="${cleaned}"${rest}>` : `<p${sp}${rest}>`.replace(/\s+>/, '>');
  });

  out = addLeadIntroClass(out);

  out = autoLinkTerms(out);

  out = out.replace(/<table([^>]*)>/gi, '<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;margin:2.5rem 0;border-radius:0.75rem;border:1px solid rgba(255,255,255,0.1)"><table$1 style="min-width:500px;width:100%;border-collapse:collapse">');
  out = out.replace(/<\/table>/gi, '</table></div>');

  return out;
}

/**
 * Splits an HTML string into chunks at the Nth </p> boundary for each
 * 1-based position in `positions`.  Returns both the content chunks and a
 * parallel `found` array that records whether each boundary was actually
 * present in the source.
 *
 * Callers MUST use `found[i]` (not chunk content) to decide whether to
 * render a CTA at that split point — an empty chunk can mean either
 * "nothing between two splits" or "boundary not found".
 *
 * e.g. splitContentAtParagraphs(html, [3, 7]):
 *   chunks[0]  = html up to and including </p> #3  (empty if N < 3)
 *   chunks[1]  = html from after </p> #3 up to </p> #7  (empty if N < 7)
 *   chunks[2]  = html remainder
 *   found[0]   = true iff paragraph 3 exists
 *   found[1]   = true iff paragraph 7 exists
 */
export function splitContentAtParagraphs(
  html: string,
  positions: number[],
): { chunks: string[]; found: boolean[] } {
  // Deduplicate + sort without Set-spread (avoids downlevel-iteration TS error).
  const sorted = Array.from(new Set(positions)).sort((a, b) => a - b);

  // Collect the character-offset immediately AFTER each </p> close tag.
  const closeEnds: number[] = [];
  const closeRe = /<\/p>/gi;
  let m: RegExpExecArray | null;
  while ((m = closeRe.exec(html)) !== null) {
    closeEnds.push(m.index + m[0].length);
  }

  const chunks: string[] = [];
  const found: boolean[] = [];
  let cursor = 0;

  for (const pos of sorted) {
    const splitAt = closeEnds[pos - 1]; // pos is 1-based → index pos-1
    if (splitAt === undefined || splitAt <= cursor) {
      // Paragraph boundary not present — emit empty chunk, mark not found.
      chunks.push("");
      found.push(false);
      continue;
    }
    chunks.push(html.substring(cursor, splitAt));
    found.push(true);
    cursor = splitAt;
  }
  // Remainder — always the full tail from cursor onward (may be empty string).
  chunks.push(html.substring(cursor));

  return { chunks, found };
}

export function calculateReadingTime(content: string): number {
  const text = content.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  const words = text.split(' ').filter(w => w.length > 0).length;
  return Math.max(1, Math.ceil(words / 225));
}

export function countWords(content: string): number {
  const text = content.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  return text.split(' ').filter(w => w.length > 0).length;
}
