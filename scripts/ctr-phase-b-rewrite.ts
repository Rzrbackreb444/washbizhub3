import OpenAI from "openai";
import fs from "fs";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

const SYSTEM = `You are Nick Kremers, 3rd-generation laundromat operator and founder of WashBizHub. You rewrite SEO copy so it ACTUALLY EARNS THE CLICK on Google — even when Google's AI Overview is sitting at the top of the SERP eating clicks.

Voice doctrine (do not violate):
- Plain everyday language. Talk directly to the buyer/owner. No corporate-speak.
- 3rd-gen operator credibility. Specifics over adjectives. Real dollar amounts, real percentages, real timeframes.
- NO emojis. NO em-dashes used as stylistic flourishes.
- NO "ultimate guide" / "complete guide" / "everything you need to know" framing — those are AI-content tells.
- NO hype words: "revolutionary", "game-changing", "must-read".
- Trust-first: earn the click by being more useful than the AI summary, not by being louder.

Output rules:
- meta_title: ≤60 characters HARD LIMIT. Lead with the specific dollar amount, percent, or number the searcher wants. Include "2025-2026" if year-relevant. Match the top GSC query wording closely.
- meta_description: 140-155 characters. Open with the specific answer. Then ONE concrete proof point. End with the action (free tool/calculator/PDF).
- h1: matches the title's promise. ≤90 chars. Not verbatim same as meta_title.
- lead_paragraph: 50-80 words. FIRST sentence directly answers the #1 query intent with a specific number — this is what AI Overview cites. Second sentence: credibility hook ("3rd-gen operator", real comp). Third sentence: what's in the rest of the article.

Return ONLY a JSON object: {"meta_title":"","meta_description":"","h1":"","lead_paragraph":""}. No prose, no markdown fences.`;

function extractH1(html: string) {
  const m = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  return m ? m[1].replace(/<[^>]+>/g, "").trim() : "";
}
function extractFirstP(html: string) {
  const idx = html.search(/<h1[^>]*>[\s\S]*?<\/h1>/i);
  const after = idx >= 0 ? html.slice(idx) : html;
  const m = after.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  return m ? m[1].replace(/<[^>]+>/g, "").trim() : "";
}

async function rewrite(t: any) {
  const userPrompt = `Page slug: ${t.slug}

TOP GSC QUERIES (90d, by impressions):
${t.queries.slice(0,5).map((q: any) => `  - "${q.query}" — pos ${q.position.toFixed(1)}, ${q.impressions} imp, ${q.clicks} clk`).join("\n")}

CURRENT meta_title: ${t.post.metaTitle || t.post.title}
CURRENT meta_description: ${t.post.metaDescription || ""}
CURRENT h1: ${extractH1(t.post.content)}
CURRENT lead_paragraph: ${extractFirstP(t.post.content)}

Rewrite all four to win the click from the #1 query above. Return JSON only.`;
  try {
    const resp = await openai.chat.completions.create({
      model: "gpt-4o",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: userPrompt },
      ],
    });
    const text = resp.choices[0]?.message?.content || "";
    const obj = JSON.parse(text);
    if (!obj.meta_title || !obj.meta_description || !obj.h1 || !obj.lead_paragraph) return null;
    return obj;
  } catch (e) {
    console.error(`  ✗ ${t.slug}:`, (e as Error).message);
    return null;
  }
}

(async () => {
  const tasks = JSON.parse(fs.readFileSync("/tmp/ctr-phase-a.json", "utf-8"));
  console.log(`Phase B: rewriting ${tasks.length} pages via Claude…`);

  const out: any[] = [];
  const conc = 5;
  for (let i = 0; i < tasks.length; i += conc) {
    const batch = tasks.slice(i, i + conc);
    const r = await Promise.all(batch.map(async (t: any) => ({ task: t, rewrite: await rewrite(t) })));
    out.push(...r);
    console.log(`  batch ${i/conc + 1}/${Math.ceil(tasks.length/conc)} done`);
  }
  fs.writeFileSync("/tmp/ctr-phase-b.json", JSON.stringify(out, null, 2));
  const ok = out.filter(x => x.rewrite).length;
  console.log(`Done: ${ok}/${tasks.length} rewrites generated`);
  process.exit(0);
})();
