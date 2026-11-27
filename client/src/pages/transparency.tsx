import { SEO } from "@/components/SEO";
import { Link } from "wouter";
import { Heart, DollarSign, Shield, Users, CheckCircle, ExternalLink, Lock, Scale, Eye } from "lucide-react";

export default function TransparencyPage() {
  return (
    <>
      <SEO
        title="How WashBizHub Makes Money — Full Transparency"
        description="Exactly how WashBizHub earns revenue, how we keep CLEANBI scores independent, and the three rules we won't break — even when revenue is at stake."
        canonical="https://washbizhub.com/transparency"
      />

      <div className="min-h-screen bg-[#F8FAFC]">
        {/* Hero */}
        <div style={{ background: "#0A1628" }} className="py-16 px-4">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-5 text-sm font-semibold" style={{ background: "rgba(200,166,97,0.15)", color: "#C8A661" }}>
              <Shield className="w-4 h-4" />
              Full Transparency
            </div>
            <h1 className="text-4xl md:text-5xl font-black text-white mb-4" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.05em" }}>
              How WashBizHub Makes Money
            </h1>
            <p className="text-white/65 text-lg leading-relaxed">
              We sell software. We also sell equipment, service, and financing. Here's exactly how we keep CLEANBI scores independent — even when a "don't buy this" recommendation costs us downstream revenue.
            </p>
          </div>
        </div>

        <div className="max-w-3xl mx-auto px-4 py-14 space-y-12">

          {/* The Disclosure Statement */}
          <section>
            <h2 className="text-2xl font-bold text-[#0A1628] mb-5">The Disclosure</h2>
            <div className="bg-white rounded-xl border border-[#E2E8F0] p-8 space-y-4">
              <p className="text-[#0A1628]/80 leading-relaxed">
                <strong className="text-[#0A1628]">WashBizHub operates four related businesses:</strong>
              </p>
              <ul className="space-y-3 ml-1">
                <li className="flex gap-3"><span className="text-[#C8A661] font-bold mt-0.5">1.</span><span className="text-[#0A1628]/75 leading-relaxed"><strong>Data &amp; software</strong> — CLEANBI, Acquisition Memos, SBA Lender Pack, Pro dashboards, calculators.</span></li>
                <li className="flex gap-3"><span className="text-[#C8A661] font-bold mt-0.5">2.</span><span className="text-[#0A1628]/75 leading-relaxed"><strong>WashBizHub Equipment</strong> — new equipment distribution and used machine sales (operates through AAdvantage Laundry Systems / Kremers Laundry Equipment).</span></li>
                <li className="flex gap-3"><span className="text-[#C8A661] font-bold mt-0.5">3.</span><span className="text-[#0A1628]/75 leading-relaxed"><strong>WashBizHub Service</strong> — installation, reconditioning, preventive maintenance.</span></li>
                <li className="flex gap-3"><span className="text-[#C8A661] font-bold mt-0.5">4.</span><span className="text-[#0A1628]/75 leading-relaxed"><strong>WashBizHub Capital</strong> — acquisition financing referrals and origination (through licensed partners).</span></li>
              </ul>
              <div className="border-l-4 border-[#C8A661] bg-[#C8A661]/5 p-4 rounded-r-lg mt-5">
                <p className="text-[#0A1628]/85 leading-relaxed font-medium">
                  The data layer is independent. CLEANBI scores, Acquisition Memos, valuations, and Hood Reports are produced by the same 17-factor methodology regardless of whether you ever buy equipment, service, or financing from us. We will recommend competitor equipment when it's the right fit. We will tell you not to buy a location even when buying it would generate fees for us downstream.
                </p>
              </div>
              <p className="text-[#0A1628]/75 leading-relaxed">
                When we earn from your purchase, we say so. If a recommendation in your Memo or dashboard could result in revenue for one of our other entities, that line is tagged. Independent third-party alternatives are listed alongside.
              </p>
              <p className="text-[#0A1628]/75 leading-relaxed">
                Your data stays yours. Information you provide for a CLEANBI scan, Memo, or dashboard is never shared with our equipment, service, or capital arms unless you explicitly opt in (e.g., requesting an Equipment Audit).
              </p>
            </div>
          </section>

          {/* The Three Inviolable Rules */}
          <section>
            <h2 className="text-2xl font-bold text-[#0A1628] mb-2">The Three Inviolable Rules</h2>
            <p className="text-[#0A1628]/60 text-sm mb-5">These cannot be broken — even when revenue is at stake. They are codified in code and in every employee's training.</p>
            <div className="space-y-4">

              <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 flex gap-4">
                <div className="shrink-0 w-10 h-10 rounded-full bg-[#C8A661]/10 flex items-center justify-center">
                  <Lock className="w-5 h-5 text-[#C8A661]" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#0A1628] mb-1">Rule 1 — Editorial Firewall</h3>
                  <p className="text-[#0A1628]/65 text-sm leading-relaxed">
                    The CLEANBI scoring algorithm and Memo generation logic are versioned in code. Any change requires documented rationale that does not reference a specific commercial deal, plus a public changelog entry on the methodology page within 30 days.
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 flex gap-4">
                <div className="shrink-0 w-10 h-10 rounded-full bg-[#C8A661]/10 flex items-center justify-center">
                  <Scale className="w-5 h-5 text-[#C8A661]" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#0A1628] mb-1">Rule 2 — Steelman the Alternative</h3>
                  <p className="text-[#0A1628]/65 text-sm leading-relaxed">
                    Every Memo and every Equipment Audit recommendation must include a credible alternative path the buyer could take — even when that path means we earn nothing. If we recommend a Dexter T-80, the alternatives (Continental Girbau M-Series, Speed Queen, etc.) are listed alongside.
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 flex gap-4">
                <div className="shrink-0 w-10 h-10 rounded-full bg-[#C8A661]/10 flex items-center justify-center">
                  <Eye className="w-5 h-5 text-[#C8A661]" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#0A1628] mb-1">Rule 3 — Walk-Away Recommendations Are Mandatory</h3>
                  <p className="text-[#0A1628]/65 text-sm leading-relaxed">
                    If a CLEANBI score, Memo, or analysis indicates the buyer should walk away from a deal, the recommendation must say so in plain language on the first page — even though it kills downstream equipment, financing, and service revenue from that customer. We track walk-away rate as a quality metric.
                  </p>
                </div>
              </div>

            </div>
          </section>

          {/* How We Make Money */}
          <section>
            <h2 className="text-2xl font-bold text-[#0A1628] mb-5">Exactly How WashBizHub Earns Revenue</h2>
            <div className="space-y-4">

              <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 flex gap-4">
                <div className="shrink-0 w-10 h-10 rounded-full bg-[#C8A661]/10 flex items-center justify-center">
                  <Users className="w-5 h-5 text-[#C8A661]" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#0A1628] mb-1">Pro &amp; Broker Subscriptions</h3>
                  <p className="text-[#0A1628]/65 text-sm leading-relaxed">
                    Pro ($149/mo) and Broker/Elite ($399/mo) plans unlock full CLEANBI reports, the My Laundromat dashboard, deal alerts, and unlimited tools. Both include a 30-day money-back guarantee. You always get one free CLEANBI grade as a teaser.
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 flex gap-4">
                <div className="shrink-0 w-10 h-10 rounded-full bg-[#C8A661]/10 flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-[#C8A661]" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#0A1628] mb-1">One-Time Reports</h3>
                  <p className="text-[#0A1628]/65 text-sm leading-relaxed">
                    Acquisition Memo ($129), SBA Lender Pack ($179), Buyer Bundle ($249, both deliverables), Doctrine Academy ($499 with 1 year of Pro included), and OPL/commercial plant valuations ($499–$5,000). All one-time, no recurring charge.
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 flex gap-4">
                <div className="shrink-0 w-10 h-10 rounded-full bg-[#C8A661]/10 flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-[#C8A661]" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#0A1628] mb-1">Equipment, Service &amp; Financing (Disclosed)</h3>
                  <p className="text-[#0A1628]/65 text-sm leading-relaxed">
                    When you contact AAdvantage Laundry Systems through us for equipment, financing, parts, or service, we earn a referral commission. Your equipment pricing is identical whether you come through WashBizHub or directly. Funding rates are set by the lender, not by us.
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 flex gap-4">
                <div className="shrink-0 w-10 h-10 rounded-full bg-[#C8A661]/10 flex items-center justify-center">
                  <ExternalLink className="w-5 h-5 text-[#C8A661]" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#0A1628] mb-1">Affiliate Links (Amazon)</h3>
                  <p className="text-[#0A1628]/65 text-sm leading-relaxed">
                    Some product links in our guides and Service Guy AI recommendations are Amazon affiliate links. We earn a small commission on qualifying purchases at no cost to you. Recommendations are based on what we actually use, not commission rates.
                  </p>
                </div>
              </div>

            </div>
          </section>

          {/* The walk-away promise */}
          <section>
            <h2 className="text-2xl font-bold text-[#0A1628] mb-5">The Walk-Away Promise</h2>
            <div className="bg-gradient-to-br from-emerald-50 to-white rounded-xl border-2 border-emerald-200 p-8">
              <div className="flex items-start gap-4">
                <div className="shrink-0 w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center">
                  <Shield className="w-6 h-6 text-emerald-700" />
                </div>
                <div>
                  <p className="text-[#0A1628] leading-relaxed mb-3 font-semibold">
                    If a CLEANBI score, Memo, or analysis says you should walk away from a deal, we say it on the first page — even when it costs us the equipment sale, the SBA loan referral, and the future service contract.
                  </p>
                  <p className="text-[#0A1628]/70 text-sm leading-relaxed">
                    The math is straightforward: a buyer who trusts the recommendation comes back for the next deal, and the next, and refers the FB group. A buyer who got pushed into a money pit because we wanted the equipment commission tells 89,000 people. We chose the long game.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Current Partners */}
          <section>
            <h2 className="text-2xl font-bold text-[#0A1628] mb-5">Disclosed Partners &amp; Material Relationships</h2>
            <div className="bg-white rounded-xl border border-[#E2E8F0] p-6">
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <ExternalLink className="w-4 h-4 text-[#C8A661] shrink-0 mt-1" />
                  <div>
                    <p className="font-semibold text-[#0A1628] text-sm">AAdvantage Laundry Systems / Kremers Laundry Equipment</p>
                    <p className="text-[#0A1628]/55 text-xs leading-relaxed mt-0.5">Nation's largest Dexter authorized dealer. We earn commission on equipment, parts, service, and SBA-friendly financing referred through WashBizHub. Nick Kremers (founder) is affiliated with this dealership. This is the operating arm behind WashBizHub Equipment, Service, and Capital references in your Memo.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <ExternalLink className="w-4 h-4 text-[#C8A661] shrink-0 mt-1" />
                  <div>
                    <p className="font-semibold text-[#0A1628] text-sm">Dexter Financial &amp; SBA Lender Network</p>
                    <p className="text-[#0A1628]/55 text-xs leading-relaxed mt-0.5">When the Funding Wizard or SBA Lender Pack matches you with a partner lender and a deal closes, WashBizHub Capital may earn a referral fee. Rates are set by the lender — we do not mark them up.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <ExternalLink className="w-4 h-4 text-[#C8A661] shrink-0 mt-1" />
                  <div>
                    <p className="font-semibold text-[#0A1628] text-sm">Amazon Associates Program</p>
                    <p className="text-[#0A1628]/55 text-xs leading-relaxed mt-0.5">Some product links in guides and Service Guy AI recommendations are Amazon affiliate links. We earn a small commission on qualifying purchases at no cost to you.</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Quarterly audit */}
          <section>
            <h2 className="text-2xl font-bold text-[#0A1628] mb-5">Quarterly Conflict-of-Interest Audit</h2>
            <div className="bg-white rounded-xl border border-[#E2E8F0] p-6">
              <p className="text-[#0A1628]/70 text-sm leading-relaxed mb-4">Every quarter the founder reviews:</p>
              <ul className="space-y-2.5 text-sm">
                {[
                  "Did any CLEANBI score, Memo, or dashboard recommendation get adjusted because of a commercial relationship? (Should always be no.)",
                  "How many Memos this quarter recommended walking away? (Target 5–15% — if 0%, the methodology is broken.)",
                  "How many Equipment Audits recommended a competitor product? (Target 10–20% — if 0%, sales is biasing recommendations.)",
                  "Customer-reported bias complaints? (Tracked and responded to publicly when warranted.)",
                ].map((point, i) => (
                  <li key={i} className="flex gap-3">
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span className="text-[#0A1628]/70 leading-relaxed">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Nick's note */}
          <section>
            <h2 className="text-2xl font-bold text-[#0A1628] mb-5">Why This Matters to Me</h2>
            <div className="bg-white rounded-xl border border-[#E2E8F0] p-8 space-y-4">
              <p className="text-[#0A1628]/75 leading-relaxed">
                Seven years ago, a stroke left me in a wheelchair for 2.5 years. Two years ago I was on food stamps, rebuilding from zero. What kept me going was the laundromat community — now <strong className="text-[#0A1628]">89,000+ members strong</strong> in the WashBizHub Facebook group.
              </p>
              <p className="text-[#0A1628]/75 leading-relaxed">
                I built this platform because I watched too many first-time buyers get talked into bad deals by people who only made money if the deal closed. WashBizHub makes money whether you buy or walk away — that's the entire point.
              </p>
              <p className="text-[#0A1628]/75 leading-relaxed">
                If you ever feel a recommendation is biased, email me directly: <a href="mailto:nick@washbizhub.com" className="text-[#C8A661] underline font-medium">nick@washbizhub.com</a>. I read every one.
              </p>
              <p className="text-[#C8A661] font-semibold">— Nick Kremers, Founder</p>
            </div>
          </section>

          {/* CTA */}
          <div className="text-center py-6">
            <p className="text-[#0A1628]/50 text-sm mb-4">Questions about how this works?</p>
            <Link href="/contact">
              <span className="inline-flex items-center gap-2 px-6 py-3 rounded-lg font-semibold text-sm text-white cursor-pointer" style={{ background: "#0A1628" }}>
                <Heart className="w-4 h-4 text-[#C8A661]" />
                Get in Touch
              </span>
            </Link>
          </div>

        </div>
      </div>
    </>
  );
}
