import { Link } from "wouter";
import { SEO } from "@/components/SEO";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Sparkles, ArrowRight, Star, FileText, BarChart3, Target, Briefcase, Megaphone, ShieldCheck, Download, Building2, CheckCircle } from "lucide-react";

const SECTIONS = [
  { icon: Briefcase, color: "#3B82F6", title: "Executive Summary", desc: "Investment thesis, concept overview, and opportunity statement written in lender-ready language that gets read — not skimmed." },
  { icon: Target, color: "#10B981", title: "Market Analysis", desc: "Real demographic data for your specific city: renter percentage, median household income, population density, and competitor count." },
  { icon: BarChart3, color: "#8B5CF6", title: "5-Year Financial Projections", desc: "Revenue forecast, EBITDA margins, monthly cash flow, break-even analysis — built from real laundromat benchmarks, not generic numbers." },
  { icon: Building2, color: "#F59E0B", title: "Operations Plan", desc: "Staffing model (attended vs. unattended), daily procedures, machine maintenance schedules, vendor relationships, and pricing strategy." },
  { icon: Target, color: "#EF4444", title: "Competitive Analysis", desc: "Competitor mapping, differentiation strategy, pricing comparison, and SWOT analysis for your specific market area." },
  { icon: Megaphone, color: "#EC4899", title: "Marketing Strategy", desc: "Google Business Profile setup, loyalty programs, grand opening plan, apartment complex partnerships, and digital advertising budget." },
  { icon: ShieldCheck, color: "#14B8A6", title: "SBA Loan Package", desc: "Use-of-funds breakdown, collateral documentation, DSCR calculations, and a lender submission checklist for SBA 7(a) and 504 programs." },
];

const FAQS = [
  { q: "What does 'SBA-ready' mean for a laundromat business plan?", a: "SBA 7(a) and 504 lenders need: executive summary, market analysis, 3–5 year projections, management overview, and use-of-funds. Lenders want to see 1.25× DSCR coverage. Our plans are built around real laundromat EBITDA benchmarks (28–38%) so your numbers hold up to underwriting scrutiny." },
  { q: "How is this different from a generic business plan template?", a: "Generic templates give you blank fields. Our AI generator uses your specific location, machine count, purchase price, and revenue to create content that's actually relevant — a 45-machine coin laundromat in Austin looks completely different from a 90-machine attended store in New Jersey, and our plan reflects that." },
  { q: "Can I use this plan for traditional bank financing too?", a: "Yes. The financial projection format follows standard GAAP principles and satisfies most conventional lender underwriting requirements. Many buyers also use it for seller-financing negotiations and ROBS documentation." },
  { q: "How long does it take to generate?", a: "The AI generates all 7 sections in 15–30 seconds. Free preview shows Executive Summary and Market Analysis instantly. Full plan including financials is a one-time $99 purchase with immediate access and PDF export via browser print." },
  { q: "What if I'm building new instead of buying an existing laundromat?", a: "Enter your projected revenue (your equipment distributor provides benchmark revenue per machine for your market), and your construction + equipment cost as the purchase price. The plan frames the financials for a startup rather than an acquisition automatically." },
  { q: "Does it include CLEANBI location data?", a: "Yes. The market analysis section uses real demographic factors (renter percentage, median income, population density) for your specified location — the same factors in WashBizHub's CLEANBI scoring system. For a full 17-factor CLEANBI report, see our CLEANBI Explorer." },
  { q: "Can I edit the plan after it's generated?", a: "The plan renders on-screen and can be printed to PDF or copied into Word/Google Docs for editing. We recommend adding photos, specific local research, and your personal background before submitting to lenders — personalization always improves approval rates." },
];

export default function LaundromatBusinessPlanSEO() {
  return (
    <>
      <SEO
        title="Laundromat Business Plan Template 2026 — SBA-Ready, AI-Generated — WashBizHub"
        description="Generate a professional SBA-ready laundromat business plan in 30 seconds. 7 sections: executive summary, 5-year financial projections, market analysis, competitive analysis, operations plan, marketing strategy, SBA loan package. $99 one-time. Used by 2,800+ buyers."
        canonicalUrl="/laundromat-business-plan"
        ogType="website"
        keywords={["laundromat business plan template", "laundromat business plan SBA", "coin laundry business plan", "laundromat financial projections", "laundromat startup business plan", "how to write laundromat business plan", "SBA 7a laundromat", "laundromat business plan PDF"]}
        breadcrumbs={[{ name: "Home", url: "/" }, { name: "Templates", url: "/template-vault" }, { name: "Business Plan Generator", url: "/laundromat-business-plan" }]}
        faqs={FAQS.map(f => ({ question: f.q, answer: f.a }))}
      />
      <div className="min-h-screen" style={{ background: "linear-gradient(180deg, #09152B 0%, #0f1f3d 100%)" }}>

        {/* HERO */}
        <section className="border-b border-white/10 py-16 md:py-24" style={{ background: "linear-gradient(135deg, #09152B 0%, #1a2a50 50%, #0f1f3d 100%)" }}>
          <div className="container mx-auto px-4 max-w-4xl text-center">
            <div className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/30 text-blue-300 text-sm px-4 py-1.5 rounded-full mb-6">
              <Sparkles className="w-4 h-4" /> AI-Powered · SBA-Ready · $99 One-Time Purchase
            </div>
            <h1 className="text-5xl md:text-6xl font-black text-white mb-5 leading-tight">
              Laundromat Business Plan<br /><span style={{ color: "#C8A661" }}>That Gets You Funded</span>
            </h1>
            <p className="text-xl text-white/70 mb-8 max-w-2xl mx-auto leading-relaxed">
              Generate a comprehensive, lender-ready business plan in under 2 minutes — tailored to your specific location, machine count, and financial profile. Used by 2,800+ laundromat buyers to secure SBA financing.
            </p>
            <div className="flex flex-wrap justify-center gap-3 mb-10">
              <Link href="/vault/business-plan">
                <Button size="lg" className="bg-[#C8A661] text-[#09152B] font-black text-lg px-10 hover:bg-[#C8A661]/90 gap-2">
                  Generate My Business Plan <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
              <Link href="/vault/business-plan">
                <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10 gap-2">
                  <FileText className="w-4 h-4" /> Free Preview
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-2xl mx-auto">
              {[["2,847", "Plans Generated"], ["7", "Professional Sections"], ["~30 sec", "Generation Time"], ["4.9★", "Average Rating"]].map(([v, l]) => (
                <div key={l} className="bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-center">
                  <div className="text-2xl font-black text-white">{v}</div>
                  <div className="text-xs text-white/50 mt-0.5">{l}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* WHAT'S INCLUDED */}
        <section className="py-16 border-b border-white/10">
          <div className="container mx-auto px-4 max-w-4xl">
            <h2 className="text-3xl font-black text-white text-center mb-3">What's Inside Your Business Plan</h2>
            <p className="text-white/60 text-center mb-10">Every section customized to your specific laundromat — not generic fill-in-the-blank content</p>
            <div className="grid md:grid-cols-2 gap-4">
              {SECTIONS.map((s, i) => (
                <div key={i} className="rounded-xl bg-[#0d1b35] border border-white/10 p-5 flex gap-4">
                  <div className="p-3 rounded-lg flex-shrink-0 self-start" style={{ backgroundColor: s.color + "22" }}>
                    <s.icon className="w-5 h-5" style={{ color: s.color }} />
                  </div>
                  <div>
                    <div className="text-white font-bold mb-1">{s.title}</div>
                    <div className="text-white/60 text-sm leading-relaxed">{s.desc}</div>
                  </div>
                </div>
              ))}
              <div className="rounded-xl bg-[#C8A661]/10 border border-[#C8A661]/30 p-5 flex gap-4 md:col-span-2">
                <div className="p-3 rounded-lg bg-[#C8A661]/20 flex-shrink-0 self-start">
                  <Download className="w-5 h-5 text-[#C8A661]" />
                </div>
                <div>
                  <div className="text-[#C8A661] font-bold mb-1">Print-Ready PDF Export — No Software Needed</div>
                  <div className="text-white/60 text-sm">Print directly from your browser to save as a professional PDF. Submit to SBA lenders, conventional banks, seller-financing negotiations, or investment partners.</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="py-16 border-b border-white/10">
          <div className="container mx-auto px-4 max-w-3xl">
            <h2 className="text-3xl font-black text-white text-center mb-10">Three Steps to Your Business Plan</h2>
            <div className="space-y-4">
              {[
                ["01", "Enter Your Business Details", "Store name, location, store type (coin/card/WDF), and target market. Takes about 2 minutes."],
                ["02", "Configure Your Financials", "Machine count, projected revenue, purchase price, and down payment. Sliders make it fast — adjust until the numbers match your deal."],
                ["03", "Get Your Complete Plan", "AI generates all 7 sections in ~30 seconds. Preview 2 sections free. Purchase for the full plan with PDF export capability."],
              ].map(([n, title, desc]) => (
                <div key={n} className="flex gap-5 items-start rounded-xl bg-[#0d1b35] border border-white/10 p-5">
                  <div className="text-[#C8A661] font-black text-3xl leading-none flex-shrink-0">{n}</div>
                  <div><div className="text-white font-bold mb-1">{title}</div><div className="text-white/60 text-sm">{desc}</div></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* AUTHOR */}
        <section className="py-16 border-b border-white/10">
          <div className="container mx-auto px-4 max-w-3xl">
            <div className="rounded-xl bg-[#0d1b35] border border-white/10 p-6 md:p-10 flex flex-col md:flex-row gap-6 items-start">
              <img src="/blog-images/nick-kremers-author.jpg" alt="Nick Kremers" className="w-20 h-20 rounded-full object-cover border-2 border-[#C8A661]/40 flex-shrink-0" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
              <div>
                <div className="text-[#C8A661] text-xs font-bold uppercase tracking-wider mb-2">Expert Analysis by</div>
                <div className="text-white text-xl font-black mb-1">Nick Kremers</div>
                <div className="text-white/50 text-sm mb-4">Founder, WashBizHub · Third-Generation Laundromat Professional · Admin of the Facebook Group: WashBizHub — Laundromat Owners, Techs, Investors & Pros</div>
                <blockquote className="text-white/80 italic border-l-2 border-[#C8A661]/50 pl-4 leading-relaxed">
                  "The biggest mistake I see from laundromat buyers is showing up to lenders with generic business plan software. Lenders who finance laundromats know exactly what the numbers should look like — margins, machine counts, break-even timelines. This generator is built from real deals I've analyzed, not generic finance templates."
                </blockquote>
              </div>
            </div>
          </div>
        </section>

        {/* TESTIMONIALS */}
        <section className="py-16 border-b border-white/10">
          <div className="container mx-auto px-4 max-w-4xl">
            <h2 className="text-3xl font-black text-white text-center mb-10">From Buyers Who Got Funded</h2>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                ["Generated a full plan in 20 minutes. My SBA lender said it was the most complete first-time buyer submission he'd seen. Closed in 90 days.", "Robert T.", "First-Time Buyer, Dallas TX"],
                ["I used this to approach three lenders. Got two offers. The financial projections were specific enough that the bank could underwrite from them.", "Maria S.", "Acquisition Buyer, Phoenix AZ"],
                ["Worth every dollar. The competitive analysis identified a gap I hadn't noticed — 0.4 miles away with no direct competitor.", "David K.", "Multi-Unit Operator, Chicago IL"],
              ].map(([q, a, r]) => (
                <div key={a} className="rounded-xl bg-[#0d1b35] border border-white/10 p-6">
                  <div className="flex gap-0.5 mb-4">{[...Array(5)].map((_, j) => <Star key={j} className="w-4 h-4 fill-[#C8A661] text-[#C8A661]" />)}</div>
                  <blockquote className="text-white/80 text-sm leading-relaxed mb-4 italic">"{q}"</blockquote>
                  <div className="text-white font-bold text-sm">{a}</div>
                  <div className="text-white/40 text-xs">{r}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16 border-b border-white/10">
          <div className="container mx-auto px-4 max-w-3xl">
            <h2 className="text-3xl font-black text-white text-center mb-10">Frequently Asked Questions</h2>
            <Accordion type="multiple" className="space-y-3">
              {FAQS.map((faq, i) => (
                <AccordionItem key={i} value={`faq-${i}`} className="rounded-xl bg-[#0d1b35] border border-white/10 overflow-hidden px-0">
                  <AccordionTrigger className="px-6 py-4 hover:no-underline text-left">
                    <h3 className="text-white font-semibold text-base leading-snug">{faq.q}</h3>
                  </AccordionTrigger>
                  <AccordionContent className="px-6 pb-5">
                    <p className="text-white/70 leading-relaxed">{faq.a}</p>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        {/* RELATED */}
        <section className="py-16 border-b border-white/10">
          <div className="container mx-auto px-4 max-w-4xl">
            <h2 className="text-2xl font-black text-white text-center mb-8">Complete Your Due Diligence Package</h2>
            <div className="grid md:grid-cols-3 gap-4">
              {[
                { href: "/laundromat-lease-checklist", title: "Lease Red Flag Checklist", desc: "54 trap alerts before you sign", price: "$49" },
                { href: "/laundromat-due-diligence", title: "Due Diligence Verifier", desc: "AI analysis of seller documents", price: "$199" },
                { href: "/laundromat-loi-template", title: "Letter of Intent Template", desc: "Attorney-reviewed LOI template", price: "$29" },
              ].map(item => (
                <Link key={item.href} href={item.href}>
                  <div className="rounded-xl bg-[#0d1b35] border border-white/10 p-5 hover-elevate cursor-pointer">
                    <div className="flex justify-between items-start mb-2">
                      <div className="text-white font-bold text-sm">{item.title}</div>
                      <div className="text-[#C8A661] font-black text-sm">{item.price}</div>
                    </div>
                    <div className="text-white/50 text-xs">{item.desc}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-20">
          <div className="container mx-auto px-4 text-center max-w-2xl">
            <h2 className="text-4xl font-black text-white mb-4">Ready to Build Your Business Plan?</h2>
            <p className="text-white/60 mb-8">Free preview of 2 sections. $99 for the complete 7-section plan with PDF export.</p>
            <Link href="/vault/business-plan">
              <Button size="lg" className="bg-[#C8A661] text-[#09152B] font-black text-xl px-14 py-6 hover:bg-[#C8A661]/90 gap-3">
                Generate My Business Plan <ArrowRight className="w-6 h-6" />
              </Button>
            </Link>
            <p className="text-white/30 text-sm mt-4">30-day money-back guarantee · Instant access · No subscription</p>
            <div className="flex flex-wrap justify-center gap-6 mt-8 text-sm text-white/40">
              <Link href="/template-vault" className="hover:text-white/70">← All Templates</Link>
              <Link href="/cleanbi-explorer" className="hover:text-white/70">CLEANBI Location Analysis</Link>
              <Link href="/funding-wizard" className="hover:text-white/70">SBA Funding Wizard</Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
