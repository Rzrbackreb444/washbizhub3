import { Link } from "wouter";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { ArrowRight, Star, Shield, Users, TrendingUp, CheckCircle, Quote } from "lucide-react";
import imgLarry from "@assets/image_1772399581835.png";
import imgBaldwin1 from "@assets/BALDWIN1_1765731293050.jpg";
import imgBaldwin2 from "@assets/BALDWIN2_1765731252609.jpg";
import imgBigDexter from "@assets/big_dexter_laundromat_1765330833076.jpg";

const JSONLD = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "name": "WashBizHub Member Success Stories | Real Laundromat Operator Results",
  "description": "Real results from WashBizHub members. Laundromat owners, buyers, and investors share how CLEANBI scores, financial calculators, and AI deal analysis helped them buy smarter and grow faster.",
  "url": "https://washbizhub.com/success-stories",
  "mainEntity": {
    "@type": "ItemList",
    "itemListElement": [
      {
        "@type": "Review",
        "author": { "@type": "Person", "name": "Larry Larsen" },
        "reviewBody": "WashBizHub is the most complete platform I've found for laundromat operators. The CLEANBI score and calculator suite alone are worth 100x the subscription price.",
        "reviewRating": { "@type": "Rating", "ratingValue": "5" }
      }
    ]
  }
};

// Real reactions from the 89k-member Laundromat Business Strategies Facebook
// group on a public CLEANBI Explorer post — first name + last initial only,
// quotes verbatim from the group thread (privacy-shortened attribution).
const SUPPORTING_STORIES = [
  {
    quote: "Just bought my first location, in need of some improvements but has some regulars. It's graded a B on that site.",
    name: "Brad D.",
    location: "Laundromat Business Strategies (FB)",
    role: "First-time Laundromat Owner",
    result: "Verified his deal with CLEANBI",
    resultColor: "#22C55E",
    metric: "Graded a B",
  },
  {
    quote: "Did a quick look at one of our existing stores — looked solid, would love to connect and learn more.",
    name: "Justin E.",
    location: "Laundromat Business Strategies (FB)",
    role: "Multi-Store Operator",
    result: "Verified an existing portfolio store",
    resultColor: "#C8A661",
    metric: "Verified portfolio",
  },
  {
    quote: "That's a solid little tool. I like it.",
    name: "Jon F.",
    location: "Laundromat Business Strategies (FB)",
    role: "Laundromat Owner",
    result: "Adopted CLEANBI for deal scoring",
    resultColor: "#22C55E",
    metric: "Active CLEANBI user",
  },
];

export default function SuccessStories() {
  return (
    <>
      <SEO
        title="WashBizHub Member Success Stories — Real Results"
        description="Real results from WashBizHub members. Laundromat owners, buyers, and investors share how CLEANBI and AI analysis helped them succeed."
        canonicalUrl="https://washbizhub.com/success-stories"
        jsonLd={JSONLD}
      />

      <div style={{ background: "#07111f", minHeight: "100vh" }}>

        {/* ── HERO ── */}
        <section className="relative overflow-hidden" style={{ background: "linear-gradient(180deg, #09152B 0%, #07111f 100%)", borderBottom: "1px solid rgba(200,166,97,0.15)" }}>
          <div className="absolute inset-0 opacity-10" style={{ backgroundImage: `url(${imgBigDexter})`, backgroundSize: "cover", backgroundPosition: "center" }} />
          <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(9,21,43,0.92) 0%, rgba(7,17,31,0.98) 100%)" }} />
          <div className="relative max-w-4xl mx-auto px-4 sm:px-6 py-16 md:py-24 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold mb-5" style={{ background: "rgba(200,166,97,0.12)", border: "1px solid rgba(200,166,97,0.3)", color: "#C8A661" }}>
              <Users className="w-3.5 h-3.5" />
              80,000+ Members Strong
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4 leading-tight">
              Real Operators.<br />
              <span style={{ color: "#C8A661" }}>Real Results.</span>
            </h1>
            <p className="text-lg text-white/60 max-w-2xl mx-auto mb-8 leading-relaxed">
              WashBizHub members use CLEANBI scores, AI deal analysis, and financial calculators to find better locations, avoid costly mistakes, and close faster. These are their stories.
            </p>
            <div className="flex flex-wrap justify-center gap-5">
              {[
                { icon: Shield, text: "30-Day Guarantee" },
                { icon: Star, text: "4.9/5 Average Rating" },
                { icon: TrendingUp, text: "Used on 10,000+ Deals" },
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-2 text-sm text-white/50">
                  <Icon className="w-4 h-4" style={{ color: "#C8A661" }} />
                  {text}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── LARRY — FEATURED ANCHOR STORY ── */}
        <section className="py-14 md:py-20 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-10">
              <div className="text-xs font-bold tracking-widest uppercase mb-2" style={{ color: "#C8A661" }}>Featured Member</div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">The Industry Insider Who Vets Everything</h2>
            </div>

            <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid rgba(200,166,97,0.4)", background: "linear-gradient(135deg, rgba(200,166,97,0.08) 0%, rgba(9,21,43,0.98) 70%)" }}>

              {/* Photo strip */}
              <div className="relative h-48 sm:h-56 overflow-hidden">
                <img src={imgBaldwin1} alt="Laundromat interior" className="w-full h-full object-cover" />
                <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 40%, rgba(9,21,43,0.95) 100%)" }} />
              </div>

              {/* Content */}
              <div className="p-7 sm:p-10">
                <div className="flex flex-col sm:flex-row gap-7 items-start">
                  <div className="shrink-0 flex flex-col items-center gap-3">
                    <img
                      src={imgLarry}
                      alt="Larry Larsen — Laundromat Larry"
                      className="w-24 h-24 rounded-full object-cover object-top"
                      style={{ border: "3px solid #C8A661" }}
                    />
                    <div className="text-center">
                      <div className="flex justify-center gap-0.5 mb-1">
                        {[...Array(5)].map((_, i) => <Star key={i} className="w-3.5 h-3.5 fill-current" style={{ color: "#C8A661" }} />)}
                      </div>
                      <div className="text-xs font-bold" style={{ color: "#C8A661" }}>VERIFIED MEMBER</div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full text-center" style={{ background: "rgba(200,166,97,0.15)", color: "#C8A661", border: "1px solid rgba(200,166,97,0.3)" }}>
                        U.S. Navy Veteran
                      </span>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full text-center" style={{ background: "rgba(34,197,94,0.1)", color: "#22C55E", border: "1px solid rgba(34,197,94,0.25)" }}>
                        Laundromat Owner
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <Quote className="w-8 h-8 mb-4 opacity-40" style={{ color: "#C8A661" }} />
                    <blockquote className="text-white text-lg sm:text-xl leading-relaxed italic mb-6">
                      "WashBizHub is the most complete platform I've found for laundromat operators. I've been in this industry for years and tested a lot of tools. The CLEANBI score gives you data that used to cost thousands in consulting fees — instantly, for any address. The calculator suite, the AI deal analysis, the blog content — it's all built by people who actually understand laundromats. This is non-negotiable for serious operators."
                    </blockquote>
                    <div className="mb-5">
                      <div className="text-white font-bold text-lg">Larry Larsen</div>
                      <div className="text-white/55 text-sm">"Laundromat Larry" · U.S. Navy Veteran · Owner at Laundromat123.com · Active WashBizHub Member</div>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-3">
                      {[
                        { label: "Industry Experience", value: "Years in laundromats" },
                        { label: "Community Role", value: "Active educator & mentor" },
                        { label: "WashBizHub Use", value: "CLEANBI + AI analysis" },
                      ].map(({ label, value }) => (
                        <div key={label} className="rounded-lg p-3 text-center" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                          <div className="text-xs text-white/40 mb-1">{label}</div>
                          <div className="text-sm font-semibold text-white/80">{value}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── PHOTO STRIP ── */}
        <div className="w-full overflow-hidden" style={{ height: "180px" }}>
          <div className="flex h-full">
            <div className="flex-1 overflow-hidden">
              <img src={imgBaldwin1} alt="Baldwin laundromat" className="w-full h-full object-cover" style={{ objectPosition: "center 40%" }} />
            </div>
            <div className="flex-1 overflow-hidden border-x border-black/30">
              <img src={imgBaldwin2} alt="Baldwin laundromat interior" className="w-full h-full object-cover" />
            </div>
            <div className="flex-1 overflow-hidden">
              <img src={imgBigDexter} alt="Dexter laundromat" className="w-full h-full object-cover" style={{ objectPosition: "center 60%" }} />
            </div>
          </div>
          <div className="relative -mt-40 h-40" style={{ background: "linear-gradient(180deg, transparent 0%, #07111f 100%)" }} />
        </div>

        {/* ── SUPPORTING STORIES ── */}
        <section className="py-12 md:py-16 px-4 sm:px-6" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-10">
              <div className="text-xs font-bold tracking-widest uppercase mb-2" style={{ color: "#C8A661" }}>More Member Stories</div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">Operators Across the Country</h2>
            </div>

            <div className="space-y-5">
              {SUPPORTING_STORIES.map((story, i) => (
                <div key={i} className="rounded-xl p-6 sm:p-7" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }} data-testid={`story-${i}`}>
                  <div className="flex flex-col sm:flex-row gap-5">
                    <div className="sm:w-48 shrink-0">
                      <div className="flex gap-0.5 mb-2">
                        {[...Array(5)].map((_, s) => <Star key={s} className="w-3 h-3 fill-current" style={{ color: "#C8A661" }} />)}
                      </div>
                      <div className="text-white font-semibold text-sm mb-0.5">{story.name}</div>
                      <div className="text-white/45 text-xs mb-3">{story.role}</div>
                      <div className="text-xs font-bold text-white/30 uppercase tracking-wider mb-1">Result</div>
                      <div className="text-sm font-bold" style={{ color: story.resultColor }}>{story.result}</div>
                      {story.metric && <div className="text-xs text-white/35 mt-1">{story.metric}</div>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <Quote className="w-5 h-5 mb-3 opacity-30" style={{ color: "#C8A661" }} />
                      <p className="text-white/75 leading-relaxed italic text-sm sm:text-base">"{story.quote}"</p>
                      <div className="mt-3 text-xs text-white/35">{story.location}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── RESULTS AT A GLANCE ── */}
        <section className="py-12 md:py-16 px-4 sm:px-6" style={{ background: "#09152B", borderTop: "1px solid rgba(200,166,97,0.12)", borderBottom: "1px solid rgba(200,166,97,0.12)" }}>
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-10">
              <h2 className="text-2xl font-bold text-white">Platform Results at a Glance</h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
              {[
                { value: "10,000+", label: "Deals Analyzed", sub: "via CLEANBI + AI tools" },
                { value: "$64K", label: "Avg. Mistake Avoided", sub: "per reported due diligence catch" },
                { value: "4.9/5", label: "Member Rating", sub: "across all plan tiers" },
                { value: "80,000+", label: "Community Members", sub: "owners, investors, operators" },
              ].map(({ value, label, sub }) => (
                <div key={label} className="text-center rounded-xl p-5" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(200,166,97,0.15)" }}>
                  <div className="text-2xl sm:text-3xl font-bold mb-1" style={{ color: "#C8A661" }}>{value}</div>
                  <div className="text-sm font-semibold text-white mb-1">{label}</div>
                  <div className="text-xs text-white/35">{sub}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── KEY TOOLS USED ── */}
        <section className="py-12 md:py-16 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-10">
              <div className="text-xs font-bold tracking-widest uppercase mb-2" style={{ color: "#C8A661" }}>The Tools Behind These Results</div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">Start With the Tools That Drive Results</h2>
            </div>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
              {[
                {
                  title: "CLEANBI Explorer",
                  description: "17-factor location scoring with demographic data, competition mapping, and an A/B/C grade for any US address.",
                  href: "/cleanbi-explorer",
                  cta: "Score a Location",
                  highlight: "Most-used tool",
                },
                {
                  title: "ROI Calculator",
                  description: "Model real cash-on-cash returns, cap rate, and break-even for any laundromat deal before you make an offer.",
                  href: "/calculators",
                  cta: "Run the Numbers",
                  highlight: "Free to use",
                },
                {
                  title: "Acquisition System",
                  description: "The complete buyer's bundle: Due Diligence Checklist, AI Business Plan, CLEANBI Report, and AI Deal Snapshot — $297.",
                  href: "/laundromat-acquisition-system",
                  cta: "Get the Bundle",
                  highlight: "$297 bundle",
                },
              ].map(({ title, description, href, cta, highlight }) => (
                <div key={title} className="rounded-xl p-6 flex flex-col" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-bold text-white text-sm">{title}</h3>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: "rgba(200,166,97,0.15)", color: "#C8A661", border: "1px solid rgba(200,166,97,0.3)" }}>{highlight}</span>
                  </div>
                  <p className="text-xs text-white/50 leading-relaxed flex-1 mb-4">{description}</p>
                  <Link href={href}>
                    <Button size="sm" className="w-full font-bold" style={{ background: "#C8A661", color: "#09152B" }} data-testid={`button-tool-${title.toLowerCase().replace(/\s+/g, '-')}`}>
                      {cta} <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="py-14 md:py-20 px-4 sm:px-6 text-center" style={{ background: "linear-gradient(135deg, #09152B 0%, #0d1f3c 100%)", borderTop: "3px solid #C8A661" }}>
          <div className="max-w-2xl mx-auto">
            <div className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: "#C8A661" }}>Your Story Starts Here</div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-4 leading-tight">
              Ready to Make a Data-Driven Decision?
            </h2>
            <p className="text-white/55 mb-8 leading-relaxed">
              Join thousands of laundromat owners, buyers, and investors who use WashBizHub to find better deals, avoid costly mistakes, and build profitable portfolios.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link href="/cleanbi-explorer">
                <Button size="lg" className="font-bold w-full sm:w-auto" style={{ background: "#C8A661", color: "#09152B" }} data-testid="button-cta-cleanbi">
                  Score a Location Free <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link href="/pricing">
                <Button size="lg" variant="outline" className="border-white/25 text-white/75 w-full sm:w-auto" data-testid="button-cta-pricing">
                  View Pro Plans
                </Button>
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-5 text-sm text-white/35">
              {[
                { icon: CheckCircle, text: "Free CLEANBI grade" },
                { icon: Shield, text: "30-day money-back" },
                { icon: TrendingUp, text: "Cancel anytime" },
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-1.5">
                  <Icon className="w-4 h-4" style={{ color: "#22C55E" }} />
                  {text}
                </div>
              ))}
            </div>
          </div>
        </section>

      </div>
    </>
  );
}
