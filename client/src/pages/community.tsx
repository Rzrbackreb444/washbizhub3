import { Link } from "wouter";
import { useEffect } from "react";
import { SEO } from "@/components/SEO";
import { EcosystemCTA } from "@/components/EcosystemCTA";
import heroBg from "@assets/AdobeStock_832897447_1765330812967.webp";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import {
  Briefcase, Camera, Tag, Users, Package, Building2,
  ArrowRight, Star, MapPin, TrendingUp, Wrench, DollarSign,
  ChevronRight, MessageSquare, Award, ExternalLink
} from "lucide-react";

const COMMUNITY_SECTIONS = [
  {
    icon: Briefcase,
    title: "Jobs Board",
    desc: "Find techs, attendants, route drivers & managers. Post or browse 80,000+ member opportunities.",
    href: "/jobs",
    badge: "Hiring Now",
    badgeColor: "bg-green-500",
    cta: "Browse Jobs",
  },
  {
    icon: Camera,
    title: "Store Showcase",
    desc: "Show off your laundromat. Get featured in front of 80,000+ industry pros and potential buyers.",
    href: "/showcase",
    badge: "Community Favorite",
    badgeColor: "bg-[#C8A661]",
    cta: "View Stores",
  },
  {
    icon: Package,
    title: "Equipment Exchange",
    desc: "Buy & sell used washers, dryers, card systems, parts & more. Peer-to-peer, nationwide.",
    href: "/equipment-marketplace",
    badge: "New Listings Daily",
    badgeColor: "bg-blue-500",
    cta: "Browse Equipment",
  },
  {
    icon: Building2,
    title: "Marketplace",
    desc: "Browse laundromats for sale nationwide. Turnkey, value-add, high-volume — every type.",
    href: "/laundromat-listings",
    badge: "Active Listings",
    badgeColor: "bg-[#184788]",
    cta: "View Listings",
  },
  {
    icon: Users,
    title: "Vendor Directory",
    desc: "Find vetted suppliers: soap, equipment parts, card systems, signage, uniforms & more.",
    href: "/vendors",
    badge: "Verified Vendors",
    badgeColor: "bg-teal-600",
    cta: "Find Vendors",
  },
];

const STATS = [
  { value: "80,000+", label: "Community Members" },
  { value: "50", label: "States Covered" },
  { value: "Free", label: "Always Free to Post" },
  { value: "Daily", label: "New Opportunities" },
];

const FAQS = [
  {
    q: "Is WashBizHub community free to use?",
    a: "Yes. Posting jobs, submitting your store showcase, and browsing all community sections is completely free. WashBizHub Pro ($149/mo) unlocks advanced tools like CLEANBI reports and AI consulting, but community features are free for everyone.",
  },
  {
    q: "How do I post a job on the Jobs Board?",
    a: "Click 'Post a Job' on the Jobs Board page and fill out the form with your position details, location, compensation, and contact info. Your listing goes live immediately and is visible to the entire 80,000+ community.",
  },
  {
    q: "How do I get my store featured in the Showcase?",
    a: "Submit your store through the Showcase submission form. Our team reviews within 24 hours and publishes approved stores. Include great photos and a compelling story for the best chance at a featured placement.",
  },
  {
    q: "What kind of equipment can I buy and sell in the Equipment Exchange?",
    a: "Any commercial laundry equipment: front-load washers, top-load washers, stack dryers, single dryers, card systems, coin mechanisms, water heaters, carts, folding tables, vending machines, and parts.",
  },
  {
    q: "Are the Group Deals available to everyone?",
    a: "The AAdvantage equipment deal is available to all WashBizHub members (free and Pro). Some vendor partner deals are enhanced for Pro members. All deals are exclusive to the WashBizHub community — not available through general channels.",
  },
];

export default function CommunityPage() {
  const { data: stats } = useQuery({
    queryKey: ["/api/community/stats"],
  });

  const { data: highlights = [] } = useQuery<{ id: number; postUrl: string; caption: string | null }[]>({
    queryKey: ["/api/community/highlights"],
  });

  useEffect(() => {
    if (document.getElementById("facebook-jssdk")) return;
    const script = document.createElement("script");
    script.id = "facebook-jssdk";
    script.src = "https://connect.facebook.net/en_US/sdk.js#xfbml=1&version=v19.0";
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);
    return () => {
      const existing = document.getElementById("facebook-jssdk");
      if (existing) existing.remove();
    };
  }, []);

  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": "WashBizHub Community Hub | Laundromat Pros Network",
    "description": "The laundromat industry's community hub. Jobs board, store showcase, equipment exchange, exclusive group deals and vendor directory for 80,000+ owners, operators, and pros.",
    "url": "https://washbizhub.com/community",
    "author": { "@type": "Person", "name": "Nicholas Kremers", "url": "https://washbizhub.com/about" },
    "publisher": { "@type": "Organization", "name": "WashBizHub", "url": "https://washbizhub.com" },
    "mainEntity": {
      "@type": "FAQPage",
      "mainEntity": FAQS.map(f => ({
        "@type": "Question",
        "name": f.q,
        "acceptedAnswer": { "@type": "Answer", "text": f.a }
      }))
    }
  });

  return (
    <>
      <SEO
        title="WashBizHub Community — 80,000+ Laundromat Professionals"
        description="Join the largest laundromat community online. owners, technicians, investors, and industry pros sharing knowledge, deals, and support."
        canonicalUrl="https://washbizhub.com/community"
        keywords={["laundromat community", "laundromat jobs board", "laundromat store showcase", "laundromat equipment exchange", "laundromat group deals"]}
        ogType="website"
        author={{ name: "Nick Kremers", expertise: "Founder & Laundromat Industry Expert", credentials: "Third-generation laundromat professional, WashBizHub founder, WashBizHub community leader" }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Community", url: "/community" }
        ]}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <div className="min-h-screen bg-[#09152B]">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-cover bg-center bg-no-repeat" style={{ backgroundImage: `url(${heroBg})` }} aria-hidden="true" />
          <div className="absolute inset-0 bg-gradient-to-br from-[#09152B]/95 via-[#09152B]/88 to-[#184788]/90" aria-hidden="true" />
          <div className="relative max-w-5xl mx-auto px-4 sm:px-6 py-20 sm:py-28 text-center">
            <nav className="flex justify-center mb-6 text-sm text-white/50" aria-label="Breadcrumb">
              <Link href="/"><span className="hover:text-white/80 cursor-pointer">Home</span></Link>
              <ChevronRight className="w-4 h-4 mx-2 mt-0.5" />
              <span className="text-white/80">Community</span>
            </nav>
            <Badge className="mb-4 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30 text-xs font-bold tracking-widest uppercase px-4 py-1.5 no-default-active-elevate">
              80,000+ Members Strong
            </Badge>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-white leading-tight tracking-tight mb-6">
              The Laundromat<br />
              <span className="text-[#C8A661]">Community Hub</span>
            </h1>
            <p className="text-xl sm:text-2xl text-white/75 max-w-3xl mx-auto leading-relaxed mb-10">
              Jobs, store showcases, equipment exchange, exclusive deals, and vendor connections — all built for the largest laundromat professional community in the country.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/jobs">
                <Button size="lg" className="bg-[#C8A661] text-[#09152B] font-bold text-base px-8" data-testid="button-community-jobs">
                  Browse Jobs <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link href="/showcase">
                <Button size="lg" variant="outline" className="border-white/30 text-white font-bold text-base px-8" data-testid="button-community-showcase">
                  Store Showcase
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Stats bar */}
        <section className="border-y border-white/10 bg-white/[0.03]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
              {STATS.map((stat) => (
                <div key={stat.label} className="text-center" data-testid={`stat-${stat.label.toLowerCase().replace(/\s+/g, '-')}`}>
                  <div className="text-2xl sm:text-3xl font-extrabold text-[#C8A661]">{typeof stats === 'object' && stats !== null ? (
                    stat.label === "Community Members" ? `${((stats as any).members ?? 77000).toLocaleString()}+` : stat.value
                  ) : stat.value}</div>
                  <div className="text-sm text-white/60 mt-1">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Community Sections Grid */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white text-center mb-4">Everything in One Place</h2>
          <p className="text-center text-white/60 text-lg mb-12 max-w-2xl mx-auto">
            From hiring your next tech to scoring a deal on a 60-lb washer — it's all here, built exclusively for laundromat professionals.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {COMMUNITY_SECTIONS.map((section) => {
              const Icon = section.icon;
              return (
                <Link key={section.href} href={section.href}>
                  <div
                    className="group bg-white/[0.04] border border-white/10 rounded-xl p-6 cursor-pointer hover-elevate transition-all h-full flex flex-col"
                    data-testid={`card-community-${section.title.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-11 h-11 rounded-lg bg-[#184788]/40 flex items-center justify-center">
                        <Icon className="w-5 h-5 text-[#C8A661]" />
                      </div>
                      <span className={`text-xs font-bold text-white px-2.5 py-1 rounded-full ${section.badgeColor}`}>
                        {section.badge}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-white mb-2">{section.title}</h3>
                    <p className="text-white/60 text-sm leading-relaxed flex-1 mb-4">{section.desc}</p>
                    <div className="flex items-center text-[#C8A661] text-sm font-semibold group-hover:gap-2 gap-1 transition-all">
                      {section.cta} <ArrowRight className="w-4 h-4" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Facebook Community Highlights */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-16">
          <div className="text-center mb-8">
            <Badge className="bg-[#1877F2]/20 text-[#1877F2] border-[#1877F2]/30 mb-3">
              <Users className="w-3 h-3 mr-1" /> 80,000+ Members
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-3">Community Highlights</h2>
            <p className="text-white/60 max-w-xl mx-auto">From the original Facebook group: WashBizHub — Laundromat Owners, Techs, Investors & Pros — the internet's largest laundromat community.</p>
          </div>

          {highlights.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8">
              {[
                { title: "Equipment Tips & Tricks", desc: "Daily posts from owners and techs sharing real-world fixes, upgrades, and operational insights.", tag: "Operations" },
                { title: "Deal Alerts & Group Buys", desc: "Members share price drops, surplus equipment finds, and exclusive group purchasing opportunities.", tag: "Deals" },
                { title: "Buy/Sell Negotiations", desc: "Active deal flow with real valuations, questions, and community due diligence on laundromat sales.", tag: "Acquisitions" },
                { title: "Q&A From New Buyers", desc: "80,000+ experts answer first-time buyer questions — lease negotiation, equipment specs, utility costs.", tag: "Education" },
              ].map((card, i) => (
                <div key={i} className="bg-white/[0.04] border border-white/10 rounded-xl p-5">
                  <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-0 text-xs mb-3 no-default-active-elevate">{card.tag}</Badge>
                  <h3 className="text-white font-bold mb-2">{card.title}</h3>
                  <p className="text-white/60 text-sm leading-relaxed">{card.desc}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8">
              {highlights.map((post) => (
                <div key={post.id} className="bg-white/[0.04] border border-white/10 rounded-xl p-5">
                  {post.caption && <p className="text-white/80 text-sm leading-relaxed mb-4">{post.caption}</p>}
                  <div className="fb-post" data-href={post.postUrl} data-width="100%" data-show-text="true" />
                  <a href={post.postUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[#1877F2] text-xs mt-3 hover:underline">
                    View on Facebook <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          )}

          <div className="text-center">
            <a href="https://www.facebook.com/groups/laundromats/" target="_blank" rel="noopener noreferrer">
              <Button className="bg-[#1877F2] hover:bg-[#1877F2] text-white font-bold px-8" data-testid="button-join-facebook-group">
                Join the Facebook Group — Free
                <ExternalLink className="w-4 h-4 ml-2" />
              </Button>
            </a>
            <p className="text-white/40 text-xs mt-2">laundromat owners, operators & technicians</p>
          </div>
        </section>

        {/* Nick's Note */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-16">
          <div className="bg-gradient-to-r from-[#184788]/30 to-[#C8A661]/10 border border-[#C8A661]/20 rounded-2xl p-8 sm:p-10">
            <div className="flex items-start gap-5">
              <div className="w-14 h-14 rounded-full bg-[#C8A661] flex items-center justify-center text-[#09152B] font-black text-xl shrink-0">
                NK
              </div>
              <div>
                <div className="flex items-center gap-3 mb-3 flex-wrap">
                  <span className="font-bold text-white text-lg">Nicholas Kremers</span>
                  <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30 text-xs no-default-active-elevate">Founder, WashBizHub</Badge>
                  <Badge className="bg-[#184788]/40 text-blue-300 border-blue-700/30 text-xs no-default-active-elevate">3rd-Gen Laundromat Pro</Badge>
                </div>
                <blockquote className="text-white/80 text-lg leading-relaxed italic">
                  "I built WashBizHub because our WashBizHub-member Facebook group deserved a real platform — not just a feed. 
                  Every tool here exists because someone in our community needed it. 
                  Post your jobs. Show off your stores. Help each other win. That's what this is for."
                </blockquote>
                <p className="text-white/50 text-sm mt-3">
                  Third-generation laundromat professional · Admin of the 80,000+ Facebook group: WashBizHub — Laundromat Owners, Techs, Investors & Pros · WashBizHub.com
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-20">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-8 text-center">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {FAQS.map((faq, i) => (
              <div key={i} className="bg-white/[0.04] border border-white/10 rounded-xl p-6" data-testid={`faq-${i}`}>
                <h3 className="font-bold text-white text-lg mb-2">{faq.q}</h3>
                <p className="text-white/70 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>

        <EcosystemCTA context="community" title="Power Up Your Business" subtitle="Location intelligence, equipment quotes, diagnostics, hiring — the full laundromat toolkit." />
      </div>
    </>
  );
}
