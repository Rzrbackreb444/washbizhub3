import { Link } from "wouter";
import { SEO } from "@/components/SEO";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { AlertTriangle, ArrowRight, Star, Shield, CheckCircle, Lock, DollarSign, Zap, Clock, FileSignature, Droplets, Flame, Building2, FileText } from "lucide-react";

const RED_FLAGS = [
  { icon: DollarSign, color: "#EF4444", cat: "Rent & CAM", title: "Uncapped CAM escalation", risk: "Can add $10K–$40K/yr with no warning" },
  { icon: Shield, color: "#EF4444", cat: "Personal Guarantee", title: "Unlimited personal guarantee", risk: "Puts home and savings at risk" },
  { icon: Shield, color: "#8B5CF6", cat: "Exclusivity", title: "No exclusive use clause", risk: "Competitor can open next door legally" },
  { icon: FileSignature, color: "#10B981", cat: "Assignment Rights", title: "Landlord can block your business sale", risk: "Locks you in — kills exit value" },
  { icon: FileText, color: "#F59E0B", cat: "Improvements", title: "Landlord claims your equipment", risk: "$200K+ in assets at lease end" },
  { icon: Clock, color: "#EF4444", cat: "Renewal", title: "Fair market value renewal clause", risk: "Rent can double at renewal" },
  { icon: Droplets, color: "#06B6D4", cat: "Plumbing", title: "Inadequate drain capacity", risk: "$10K–$75K upgrade before operating" },
  { icon: Zap, color: "#EAB308", cat: "Electrical", title: "Insufficient electrical capacity", risk: "$15K–$60K upgrade — often at your expense" },
  { icon: Flame, color: "#F97316", cat: "Environmental", title: "No hazardous materials indemnification", risk: "Six-figure cleanup liability risk" },
  { icon: Building2, color: "#EF4444", cat: "Lease Structure", title: "Demolition/redevelopment clause", risk: "Lose profitable location with 180 days notice" },
  { icon: Lock, color: "#6366F1", cat: "Lease Structure", title: "Confession of judgment clause", risk: "Landlord can freeze your bank account" },
  { icon: DollarSign, color: "#EF4444", cat: "Rent & CAM", title: "Real estate tax passthrough — no cap", risk: "Unpredictable $5K–$20K annual increases" },
];

const FAQS = [
  { q: "What is the most common lease mistake laundromat buyers make?", a: "Signing without an exclusive use clause. Without this, your landlord can legally lease the space next door to a WDF (wash-dry-fold) competitor, a fluff-and-fold service, or even another laundromat. I've seen this destroy profitable laundromats within 18 months of purchase. The exclusivity clause needs to be specific — it should cover 'self-service laundry, wash-dry-fold, and laundry drop-off services' to close the loopholes landlords exploit." },
  { q: "How much can bad lease clauses actually cost a laundromat operator?", a: "More than most buyers expect. An uncapped CAM clause can add $10,000–$40,000 per year. Insufficient drain capacity can require a $10,000–$75,000 plumbing upgrade. A landlord claiming ownership of your equipment at lease end can cost $200,000+ in assets. A demolition clause can force you to vacate a profitable $600,000 business with 180 days notice and minimal compensation. The Lease Red Flag Checklist covers 54 specific clauses with dollar-range impact for each." },
  { q: "What's the difference between a triple-net and modified gross lease for a laundromat?", a: "In a triple-net (NNN) lease, you pay base rent plus property taxes, building insurance, and maintenance costs (CAM). In a modified gross lease, the landlord covers some of those expenses (often taxes and insurance), and you pay base rent plus a defined CAM amount. For laundromats, NNN leases are common in retail strip centers. The risk is uncapped tax and CAM increases. Always negotiate a cap on controllable CAM increases (3–5% annually) and exclude capital expenditures from the CAM definition." },
  { q: "How do I negotiate assignment rights when the landlord won't budge?", a: "Frame it as a tenant-quality argument: 'If I can assign to a qualified buyer, you get a vetted replacement tenant — not a vacancy.' Most landlords are more afraid of vacancy than of a qualified new tenant. Negotiate: assignment cannot be unreasonably withheld, decision within 30 days, approval based solely on financial qualification (not personal preference), and fee capped at $1,500. If they insist on full approval rights, push for a defined 'reasonable' standard in the lease body." },
  { q: "Should I have an attorney review my laundromat lease?", a: "Yes — always. But not just any attorney. You want a commercial real estate attorney familiar with retail leases in your state, ideally one who has represented tenants (not just landlords). The Lease Red Flag Checklist is designed to work alongside attorney review — it gives you a laundromat-specific lens that most generalist attorneys miss. Bring the checklist to your attorney review and ask them to specifically address each item flagged as Critical." },
  { q: "What lease term length should I negotiate for a laundromat?", a: "Minimum 10 years (or 5 years with two 5-year options) is the standard for a laundromat purchase. You need a long enough term to amortize your equipment investment and reach full profitability. Short terms (3–5 years) with no guaranteed renewal expose you to losing the location after building the business. Always have at least one renewal option at a defined rate — not 'fair market value.'" },
  { q: "Can a landlord prevent me from selling my laundromat?", a: "If your lease requires landlord consent to transfer (assign) the lease to a buyer, and the landlord can withhold consent arbitrarily, yes — they can effectively prevent a sale or extract concessions to approve it. This is one of the most expensive lease mistakes operators make, because it doesn't become obvious until you're trying to sell. Always negotiate assignment rights that cannot be unreasonably withheld, with a defined timeline and capped fees." },
];

export default function LaundromatLeaseChecklistSEO() {
  return (
    <>
      <SEO
        title="Laundromat Lease Red Flags: 54 Trap Alerts Every Buyer Must Know (2026) — WashBizHub"
        description="54 specific laundromat lease trap alerts with negotiation tips. Covers CAM clauses, exclusivity, assignment rights, plumbing capacity, electrical, environmental liability, demolition clauses, and more. From 50 years of laundromat lease experience. $49 one-time."
        canonicalUrl="/laundromat-lease-checklist"
        ogType="website"
        keywords={["laundromat lease checklist", "laundromat lease red flags", "laundromat lease negotiation", "commercial laundromat lease", "laundromat lease trap alerts", "what to look for laundromat lease", "laundromat lease exclusive use clause", "CAM charges laundromat lease"]}
        breadcrumbs={[{ name: "Home", url: "/" }, { name: "Templates", url: "/template-vault" }, { name: "Lease Red Flag Checklist", url: "/laundromat-lease-checklist" }]}
        faqs={FAQS.map(f => ({ question: f.q, answer: f.a }))}
      />
      <div className="min-h-screen" style={{ background: "linear-gradient(180deg, #09152B 0%, #1a0a0a 100%)" }}>

        {/* HERO */}
        <section className="border-b border-white/10 py-16 md:py-24" style={{ background: "linear-gradient(135deg, #09152B 0%, #2d1515 50%, #0f1f3d 100%)" }}>
          <div className="container mx-auto px-4 max-w-4xl text-center">
            <div className="inline-flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-300 text-sm px-4 py-1.5 rounded-full mb-6">
              <AlertTriangle className="w-4 h-4" /> 54 Trap Alerts · 18 Categories · $49 One-Time
            </div>
            <h1 className="text-5xl md:text-6xl font-black text-white mb-5 leading-tight">
              Laundromat Lease Red Flags:<br /><span style={{ color: "#EF4444" }}>54 Traps That Can Cost You Everything</span>
            </h1>
            <p className="text-xl text-white/70 mb-8 max-w-2xl mx-auto leading-relaxed">
              More laundromat businesses have been destroyed by bad lease clauses than by bad locations. Every trap alert in this checklist comes from a real deal gone wrong — with exact dollar-range impact and negotiation scripts to fight back.
            </p>
            <div className="flex flex-wrap justify-center gap-3 mb-10">
              <Link href="/vault/lease-checklist">
                <Button size="lg" className="bg-red-500 text-white font-black text-lg px-10 hover:bg-red-600 gap-2">
                  Get the Full Checklist — $49 <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
              <Link href="/vault/lease-checklist">
                <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10 gap-2">
                  View 7 Free Alerts
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-2xl mx-auto">
              {[["54", "Trap Alerts"], ["18", "Lease Categories"], ["$49", "One-Time Price"], ["4,521", "Checklists Used"]].map(([v, l]) => (
                <div key={l} className="bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-center">
                  <div className="text-2xl font-black text-white">{v}</div>
                  <div className="text-xs text-white/50 mt-0.5">{l}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* RED FLAGS PREVIEW */}
        <section className="py-16 border-b border-white/10">
          <div className="container mx-auto px-4 max-w-4xl">
            <h2 className="text-3xl font-black text-white text-center mb-3">12 of 54 Trap Alerts</h2>
            <p className="text-white/60 text-center mb-10">Each of the 54 alerts includes a specific description, dollar-range impact, and negotiation script</p>
            <div className="grid md:grid-cols-2 gap-3 mb-8">
              {RED_FLAGS.map((flag, i) => (
                <div key={i} className="rounded-xl bg-[#0d1b35] border border-white/10 p-4 flex gap-3 items-start">
                  <div className="p-2 rounded-lg flex-shrink-0" style={{ backgroundColor: flag.color + "22" }}>
                    <flag.icon className="w-4 h-4" style={{ color: flag.color }} />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                      <span className="text-white font-bold text-sm">{flag.title}</span>
                      <span className="text-xs text-white/40 bg-white/5 px-1.5 py-0.5 rounded">{flag.cat}</span>
                    </div>
                    <div className="text-red-400 text-xs">{flag.risk}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-[#C8A661]/30 bg-[#C8A661]/5 p-6 text-center">
              <Lock className="w-8 h-8 text-[#C8A661] mx-auto mb-3" />
              <div className="text-white font-bold mb-1">42 More Alerts Included in Full Purchase</div>
              <div className="text-white/50 text-sm mb-4">Including: Plumbing & drainage, Electrical capacity, Environmental liability, Demolition clauses, Co-tenancy, Force majeure, Confession of judgment, Parking, ATM rights, and more</div>
              <Link href="/vault/lease-checklist">
                <Button className="bg-[#C8A661] text-[#09152B] font-black hover:bg-[#C8A661]/90 gap-2">
                  Get All 54 Alerts — $49 <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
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
                <blockquote className="text-white/80 italic border-l-2 border-red-500/50 pl-4 leading-relaxed">
                  "I've reviewed hundreds of laundromat leases. The traps that kill deals aren't usually obvious — they're buried in definitions sections and rider exhibits that most buyers glance at and ignore. The CAM clause that seemed reasonable in Year 1 becomes the clause that adds $3,000/month to your occupancy cost by Year 5."
                </blockquote>
              </div>
            </div>
          </div>
        </section>

        {/* WHAT'S INCLUDED */}
        <section className="py-16 border-b border-white/10">
          <div className="container mx-auto px-4 max-w-3xl">
            <h2 className="text-3xl font-black text-white text-center mb-10">What the Full Checklist Includes</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {[
                ["54 specific trap alerts", "Not vague warnings — each alert names the exact clause with the exact risk"],
                ["Dollar-range impact for each", "Know the financial exposure before you negotiate"],
                ["Negotiation script for every alert", "Word-for-word counter-language to propose to your landlord"],
                ["Severity ratings (Critical/High/Medium)", "Prioritize your energy — fight the Critical items hardest"],
                ["18 lease categories covered", "From Rent & CAM to Environmental to Legal to Operating Hours"],
                ["Interactive progress tracker", "Check off each item as you review — saves your progress locally"],
                ["Export to clipboard", "Copy the full checklist into Word or Google Docs for attorney review"],
                ["Print-ready format", "Bring a printed copy to your attorney and lease negotiation meetings"],
              ].map(([title, desc]) => (
                <div key={title} className="flex gap-3 items-start p-4 rounded-xl bg-[#0d1b35] border border-white/10">
                  <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="text-white font-bold text-sm mb-0.5">{title}</div>
                    <div className="text-white/60 text-xs">{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* TESTIMONIALS */}
        <section className="py-16 border-b border-white/10">
          <div className="container mx-auto px-4 max-w-4xl">
            <h2 className="text-3xl font-black text-white text-center mb-10">From Operators Who Used It</h2>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                ["The CAM section alone saved me $8,000/year. My landlord tried to include roof repairs in CAM — I had the exact clause language to fight it.", "James R.", "Owner, 3 locations"],
                ["Found a demolition clause in my lease buried in a rider. The landlord wanted to 'redevelop the center' — with 6 months notice. Renegotiated before signing.", "Sandra M.", "New Owner, Atlanta GA"],
                ["I sent the checklist to my attorney before signing. She said it covered things she would have missed — specifically the electrical capacity and drain requirements.", "Tom L.", "Buyer, Seattle WA"],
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
            <h2 className="text-3xl font-black text-white text-center mb-10">Lease Negotiation Questions Answered</h2>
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
            <h2 className="text-2xl font-black text-white text-center mb-8">Complete Your Buyer's Package</h2>
            <div className="grid md:grid-cols-3 gap-4">
              {[
                { href: "/laundromat-business-plan", title: "Business Plan Generator", desc: "SBA-ready 7-section plan", price: "$99" },
                { href: "/laundromat-due-diligence", title: "Due Diligence Verifier", desc: "AI analysis of seller documents", price: "$199" },
                { href: "/laundromat-loi-template", title: "Letter of Intent Template", desc: "Attorney-reviewed LOI", price: "$29" },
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
            <h2 className="text-4xl font-black text-white mb-4">Don't Sign a Lease Without It</h2>
            <p className="text-white/60 mb-8">$49 one-time. 7 critical alerts available free. Full 54-alert checklist with negotiation scripts on purchase.</p>
            <Link href="/vault/lease-checklist">
              <Button size="lg" className="bg-red-500 text-white font-black text-xl px-14 py-6 hover:bg-red-600 gap-3">
                Get the Full Checklist — $49 <ArrowRight className="w-6 h-6" />
              </Button>
            </Link>
            <p className="text-white/30 text-sm mt-4">30-day money-back guarantee · Instant access · Interactive + printable</p>
          </div>
        </section>
      </div>
    </>
  );
}
