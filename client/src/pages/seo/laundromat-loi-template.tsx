import { Link } from "wouter";
import { SEO } from "@/components/SEO";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { FileSignature, ArrowRight, Star, CheckCircle, Shield, DollarSign, Clock, AlertTriangle, FileText, Download } from "lucide-react";

const SECTIONS = [
  { title: "Purchase Price & Terms", desc: "How to structure price, payment method, earnest money, and acceptable price ranges — plus language for negotiating off asking price." },
  { title: "Due Diligence Period", desc: "Standard 30–60 day due diligence clause with specific rights: access to financials, equipment, employees, and the ability to walk away." },
  { title: "Contingency Clauses", desc: "5 contingency options: financing, lease assignment approval, equipment inspection, environmental review, and licensor approval." },
  { title: "Asset vs. Entity Sale Structure", desc: "Language variations for buying the business assets vs. the LLC/corporation — with different liability implications for each approach." },
  { title: "Inventory & Equipment List", desc: "How to reference and handle equipment inventory, coin in machines at closing, working capital, and included/excluded assets." },
  { title: "Training & Transition Period", desc: "Seller training obligation (typically 2–4 weeks) and non-compete clause language for the local market area." },
  { title: "Exclusivity Period", desc: "Lock-out clause preventing the seller from showing the business or accepting other offers during your due diligence period." },
  { title: "Lease Assignment Requirement", desc: "Condition that the deal closes only if the landlord approves lease assignment to the buyer on acceptable terms." },
];

const FAQS = [
  { q: "What is a Letter of Intent (LOI) for a laundromat purchase?", a: "An LOI is a non-binding document that outlines the key terms of a laundromat acquisition before a formal Purchase Agreement is drafted. It establishes price, deal structure (asset vs. entity), due diligence period, contingencies, and exclusivity. While non-binding, a well-drafted LOI frames the negotiation and is difficult for sellers to walk back once signed. It's typically 4–8 pages and precedes the full Purchase Agreement by 30–90 days." },
  { q: "Should a laundromat LOI be binding or non-binding?", a: "The body of the LOI should be non-binding — it's a framework, not a contract. However, two provisions within the LOI are typically made binding: the exclusivity (no-shop) clause and confidentiality agreement. These ensure the seller can't continue marketing the business to other buyers and can't share your identity or offer details during your due diligence period. Make sure your LOI explicitly states which sections are binding." },
  { q: "What contingencies should I include in a laundromat LOI?", a: "At minimum: (1) financing contingency — deal dies if you can't secure approved financing at acceptable terms; (2) due diligence contingency — right to cancel for any reason during the DD period; (3) lease assignment contingency — landlord must approve assignment of the existing lease; (4) equipment inspection contingency — right to walk away if inspection reveals issues. Optional: environmental review, franchise/license transfer approval, key employee retention." },
  { q: "How long should the due diligence period be in a laundromat LOI?", a: "30–60 days is standard for a laundromat acquisition. You need time to: review 3 years of tax returns and P&L statements, compare utility bills against revenue claims, have a technician inspect all equipment, review the lease and get landlord confirmation of assignment, check local competition, and secure financing commitments. Complex deals with multiple locations or older equipment may warrant 60–90 days. Never accept less than 30 days — and never start the clock until you have all documents." },
  { q: "What's the difference between an asset sale and an entity sale for a laundromat?", a: "In an asset sale, you buy the business assets (equipment, customer lists, goodwill, lease assignment) but not the legal entity. You start a new LLC. This protects you from pre-existing liabilities. In an entity sale, you buy the LLC or corporation itself — inheriting all liabilities, contracts, and obligations. Most laundromat buyers prefer asset sales for liability protection. Sellers sometimes prefer entity sales for tax reasons (asset sales can trigger higher taxes on equipment depreciation recapture). The LOI should specify which structure both parties intend." },
  { q: "What price should I offer in a laundromat LOI?", a: "Most laundromats sell for 2.5–4.5× SDE (Seller's Discretionary Earnings) or at a 12–20% cap rate based on NOI. Before submitting an LOI, request 3 years of tax returns, utility bills, and a current P&L. Your offer should reflect verified revenue — not the seller's claimed numbers. It's common to offer 10–15% below asking price in the LOI and negotiate from there. The LOI template includes a price negotiation guide with ranges by store type and market." },
  { q: "How quickly should I submit an LOI after finding a good laundromat?", a: "As fast as possible for desirable deals. Good laundromats in strong markets get multiple offers. Once you've done basic financial screening (reviewed the listing summary and had a preliminary call with the seller or broker), submit your LOI to establish exclusivity. You don't need to verify everything before submitting — that's what the due diligence period is for. The LOI's due diligence contingency protects you if the numbers don't check out." },
];

export default function LaundromatLOITemplateSEO() {
  return (
    <>
      <SEO
        title="Laundromat Letter of Intent Template (LOI) 2026: Attorney-Reviewed — WashBizHub"
        description="Professional laundromat Letter of Intent template with 5 contingency clause options, attorney-reviewed language, asset vs entity sale structure, due diligence period, and exclusivity clause. $29 one-time purchase. Instant download."
        canonicalUrl="/laundromat-loi-template"
        ogType="website"
        keywords={["laundromat letter of intent template", "laundromat LOI template", "laundromat purchase letter of intent", "LOI laundromat acquisition", "letter of intent buying laundromat", "laundromat purchase agreement", "laundromat acquisition template", "coin laundry LOI"]}
        breadcrumbs={[{ name: "Home", url: "/" }, { name: "Templates", url: "/template-vault" }, { name: "LOI Template", url: "/laundromat-loi-template" }]}
        faqs={FAQS.map(f => ({ question: f.q, answer: f.a }))}
      />
      <div className="min-h-screen" style={{ background: "linear-gradient(180deg, #09152B 0%, #0a1a0a 100%)" }}>

        {/* HERO */}
        <section className="border-b border-white/10 py-16 md:py-24" style={{ background: "linear-gradient(135deg, #09152B 0%, #0d2a0d 50%, #0f1f3d 100%)" }}>
          <div className="container mx-auto px-4 max-w-4xl text-center">
            <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm px-4 py-1.5 rounded-full mb-6">
              <FileSignature className="w-4 h-4" /> Attorney-Reviewed · 8 Sections · $29 One-Time
            </div>
            <h1 className="text-5xl md:text-6xl font-black text-white mb-5 leading-tight">
              Laundromat LOI Template<br /><span style={{ color: "#10B981" }}>That Protects You From Day One</span>
            </h1>
            <p className="text-xl text-white/70 mb-8 max-w-2xl mx-auto leading-relaxed">
              A Letter of Intent frames the entire deal. Get the contingencies wrong and you lose your deposit. Get the exclusivity wrong and the seller keeps shopping while you do due diligence. This attorney-reviewed template closes both gaps.
            </p>
            <div className="flex flex-wrap justify-center gap-3 mb-10">
              <Link href="/vault/loi-template">
                <Button size="lg" className="bg-emerald-500 text-white font-black text-lg px-10 hover:bg-emerald-600 gap-2">
                  Get the LOI Template — $29 <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-2xl mx-auto">
              {[["8", "Key Sections"], ["5", "Contingency Options"], ["$29", "One-Time Price"], ["Attorney", "Reviewed"]].map(([v, l]) => (
                <div key={l} className="bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-center">
                  <div className="text-2xl font-black text-white">{v}</div>
                  <div className="text-xs text-white/50 mt-0.5">{l}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* WHAT'S INSIDE */}
        <section className="py-16 border-b border-white/10">
          <div className="container mx-auto px-4 max-w-4xl">
            <h2 className="text-3xl font-black text-white text-center mb-3">What's Inside the LOI Template</h2>
            <p className="text-white/60 text-center mb-10">Every section of the template with specific guidance on what to include and why</p>
            <div className="grid md:grid-cols-2 gap-4">
              {SECTIONS.map((s, i) => (
                <div key={i} className="rounded-xl bg-[#0d1b35] border border-white/10 p-5 flex gap-3">
                  <div className="w-7 h-7 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-emerald-400 font-black text-xs">{i + 1}</span>
                  </div>
                  <div>
                    <div className="text-white font-bold mb-1">{s.title}</div>
                    <div className="text-white/60 text-sm leading-relaxed">{s.desc}</div>
                  </div>
                </div>
              ))}
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-5 flex gap-3 md:col-span-2">
                <Download className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="text-emerald-400 font-bold mb-1">Editable Word Document + PDF</div>
                  <div className="text-white/60 text-sm">Download in Word format for full editing. Fill in your specific deal details, remove inapplicable contingencies, and submit. Includes a price negotiation guide with SDE multiples and cap rate benchmarks by store type.</div>
                </div>
              </div>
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
                <blockquote className="text-white/80 italic border-l-2 border-emerald-500/50 pl-4 leading-relaxed">
                  "A weak LOI is the most expensive mistake in a laundromat acquisition — not because it kills the deal, but because it lets bad deal terms become the baseline for everything that follows. A strong LOI shapes the Purchase Agreement, the lease negotiation, and the closing terms."
                </blockquote>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16 border-b border-white/10">
          <div className="container mx-auto px-4 max-w-3xl">
            <h2 className="text-3xl font-black text-white text-center mb-10">LOI Questions Answered</h2>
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
            <h2 className="text-2xl font-black text-white text-center mb-8">Complete Your Acquisition Package</h2>
            <div className="grid md:grid-cols-3 gap-4">
              {[
                { href: "/laundromat-business-plan", title: "Business Plan Generator", desc: "SBA-ready 7-section plan", price: "$99" },
                { href: "/laundromat-lease-checklist", title: "Lease Red Flag Checklist", desc: "54 trap alerts before you sign", price: "$49" },
                { href: "/laundromat-due-diligence", title: "Due Diligence Verifier", desc: "AI analysis of seller documents", price: "$199" },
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
            <h2 className="text-4xl font-black text-white mb-4">Get the LOI Template</h2>
            <p className="text-white/60 mb-8">$29 one-time. Editable Word + PDF. Attorney-reviewed language for laundromat acquisitions.</p>
            <Link href="/vault/loi-template">
              <Button size="lg" className="bg-emerald-500 text-white font-black text-xl px-14 py-6 hover:bg-emerald-600 gap-3">
                Purchase LOI Template — $29 <ArrowRight className="w-6 h-6" />
              </Button>
            </Link>
            <p className="text-white/30 text-sm mt-4">30-day money-back guarantee · Instant download</p>
          </div>
        </section>
      </div>
    </>
  );
}
