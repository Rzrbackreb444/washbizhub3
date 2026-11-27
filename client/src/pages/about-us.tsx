import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Link } from 'wouter';
import {
  Award,
  BookOpen,
  ExternalLink,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { SEO } from '@/components/SEO';
import { FAQSection } from '@/components/SuperSEOWrapper';
import { motion } from 'framer-motion';
import neonSignImage from '@assets/AdobeStock_111864759_1765330581864.webp';
import larryLarsenPhoto from '@assets/image_1765341641648.png';
import sasquatchBanner from '@assets/IMG_2374_1780689732285.png';

const nickKremersPhoto = '/blog-images/nick-kremers-author.jpg';

const NAVY = '#0A1628';
const GOLD = '#C8A661';

export default function AboutUs() {
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://washbizhub.com';

  const aboutKeywords = [
    'who created WashBizHub',
    'WashBizHub founders',
    'Nick Kremers WashBizHub',
    'Larry Larsen Laundromat Larry',
    'laundromat consulting partnership',
    'three generation laundromat family',
    'laundromat industry experts',
    'Laundromat Doctrine',
    'CLEANBI methodology',
    'laundromat business intelligence',
  ];

  const aboutFaqs = [
    {
      question: 'Who is behind WashBizHub?',
      answer:
        "WashBizHub is built by Nick Kremers — a third-generation laundromat professional from Fort Smith, Arkansas — in partnership with Larry 'Laundromat Larry' Larsen, the 50+ year industry veteran behind Laundromat123.com and author of Secrets of Buying & Selling a Laundromat. Nick runs the platform and the 89,000-member Facebook community. Larry co-authors The Laundromat Doctrine and consults directly with operators on real deals.",
    },
    {
      question: 'Who is Larry Larsen?',
      answer:
        "Larry 'Laundromat Larry' Larsen has spent more than five decades inside the laundromat industry — building 135+ stores, brokering 300+ deals, and writing the books most operators learned from. He's the author of Secrets of Buying & Selling a Laundromat, founder of Laundromat123.com, co-author of The Laundromat Doctrine with Nick Kremers, and a partner in WashBizHub. You can reach him directly at larry@washbizhub.com.",
    },
    {
      question: 'What is The Laundromat Doctrine?',
      answer:
        'The Laundromat Doctrine is a 70+ chapter playbook co-authored by Nick Kremers and Larry Larsen — combining a three-generation operator family lineage with 50+ years of brokerage and due diligence experience. It powers every CLEANBI score, every Acquisition Memo, every SBA Lender Pack, and every Service Guy AI diagnosis on the platform.',
    },
    {
      question: 'How is WashBizHub different from other laundromat tools?',
      answer:
        'Most tools are built by software people guessing at the industry. WashBizHub is built by an operator family with a 50+ year industry mentor sitting at the same table. Every CLEANBI factor, every memo section, every diagnostic path comes from the Doctrine — not from a generic SaaS template. Zero mock data. Free first scan. Operator-built, not VC-built.',
    },
    {
      question: 'How big is the WashBizHub community?',
      answer:
        "We run the largest laundromat-focused Facebook community in the world — 89,000+ members across owners, operators, buyers, brokers, technicians, vendors, and SBA lenders. The community is free; the platform's tools (CLEANBI, Memo, SBA Pack, Service Guy AI, Doctrine Academy) are how we keep the lights on.",
    },
    {
      question: 'What does the platform actually cover?',
      answer:
        'CLEANBI 17-factor location scoring, full investment-grade Acquisition Memos, SBA-ready loan packets, equipment appraisal, 2,388 diagnostic codes across 74 manufacturers (Service Guy AI), the Doctrine Academy, valuation calculators, and the operator community. One platform, one bill, end-to-end.',
    },
  ];

  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'WashBizHub',
    alternateName: ['The Laundromat Doctrine', 'CLEANBI'],
    url: baseUrl,
    logo: `${baseUrl}/washbizhub-logo.png`,
    description:
      "The intelligence platform for the laundromat industry — built by a third-generation operator family in partnership with Larry 'Laundromat Larry' Larsen.",
    foundingDate: '2024',
    foundingLocation: { '@type': 'Place', name: 'Fort Smith, Arkansas' },
    slogan: 'Score before you wire.',
    knowsAbout: [
      'laundromat valuation',
      'laundromat due diligence',
      'CLEANBI 17-factor scoring',
      'SBA 7(a) lending for laundromats',
      'commercial laundry equipment diagnostics',
      'lease assignment and lease analysis',
      'three-generation laundromat operations',
    ],
    sameAs: [
      'https://www.facebook.com/groups/thelaundromat',
      'https://www.linkedin.com/company/washbizhub',
      'https://laundromat123.com',
    ],
  };

  const personNick = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Nick Kremers',
    jobTitle: 'Founder',
    description:
      'Third-generation laundromat professional. Founder of WashBizHub. Co-author of The Laundromat Doctrine.',
    url: `${baseUrl}/about`,
    image: `${baseUrl}/blog-images/nick-kremers-author.jpg`,
    worksFor: { '@type': 'Organization', name: 'WashBizHub', url: baseUrl },
  };

  const personLarry = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Larry Larsen',
    alternateName: 'Laundromat Larry',
    jobTitle: 'Partner & Industry Advisor',
    description:
      "50+ year laundromat industry veteran. Author of Secrets of Buying & Selling a Laundromat. Founder of Laundromat123.com. Partner at WashBizHub. Co-author of The Laundromat Doctrine.",
    url: `${baseUrl}/larry-larsen`,
    sameAs: ['https://laundromat123.com'],
    worksFor: { '@type': 'Organization', name: 'WashBizHub', url: baseUrl },
    email: 'larry@washbizhub.com',
  };

  const principles = [
    {
      icon: ShieldCheck,
      title: 'Zero mock data.',
      body: 'Every score, every memo, every diagnostic path is real or it doesn\'t ship. If a number is missing, we say so.',
    },
    {
      icon: Users,
      title: 'Operator-built, not VC-built.',
      body: 'No outside investors. No exit pressure. Built by a family that has actually run, sold, and walked away from real stores.',
    },
    {
      icon: Sparkles,
      title: 'Free first scan.',
      body: 'You shouldn\'t have to pay to find out a deal is bad. CLEANBI is free on any address. The deep work is what costs.',
    },
    {
      icon: BookOpen,
      title: 'Doctrine over hype.',
      body: 'If a tool isn\'t in the Doctrine — co-written with Larry Larsen — it doesn\'t make it onto the platform.',
    },
  ];

  return (
    <>
      <SEO
        title="About WashBizHub — Built by an Operator Family, Partnered with Laundromat Larry"
        description="Nick Kremers (3rd-generation laundromat) and Larry 'Laundromat Larry' Larsen (50+ years, 135+ stores, 300+ deals) built WashBizHub. The Doctrine, the 89K community, and the tools the industry runs on."
        canonicalUrl="/about"
        ogType="website"
        keywords={aboutKeywords}
        structuredData={[organizationSchema, personNick, personLarry]}
        author={{
          name: 'Nick Kremers',
          expertise: 'Founder, WashBizHub',
          credentials: 'Third-generation laundromat professional · Co-author of The Laundromat Doctrine',
        }}
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'About Us', url: '/about' },
        ]}
      />

      <div className="min-h-screen bg-background">
        {/* ──────────────────────────── HERO ──────────────────────────── */}
        <section className="relative w-full min-h-[64vh] flex items-center justify-center overflow-hidden">
          <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${neonSignImage})` }} />
          <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, ${NAVY}E6 0%, ${NAVY}F2 60%, ${NAVY}FA 100%)` }} />
          <div className="absolute inset-0 shadow-[inset_0_0_180px_rgba(0,0,0,0.85)]" />

          <div className="relative z-10 max-w-5xl mx-auto px-6 py-20 text-center">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
              <Badge className="mb-6 bg-[#C8A661]/15 text-[#C8A661] border border-[#C8A661]/40 px-4 py-1.5">
                <Award className="w-3.5 h-3.5 mr-1.5" />
                Three generations of operators · One industry legend at the table
              </Badge>
            </motion.div>

            <motion.h1
              className="text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-6 leading-[1.05]"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              data-testid="text-about-headline"
            >
              We're not a SaaS guess.
              <br />
              We're <span className="text-[#C8A661]">the family</span> behind the doctrine.
            </motion.h1>

            <motion.p
              className="text-lg md:text-xl text-white/80 max-w-3xl mx-auto mb-12 leading-relaxed"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
            >
              WashBizHub is built by Nick Kremers — third-generation laundromat — in partnership with Larry "Laundromat Larry" Larsen, the 50+ year veteran the industry quietly calls when a deal gets complicated. We score addresses. We walk operators away from bad deals. We write the playbook.
            </motion.p>

            <motion.div
              className="flex flex-wrap justify-center gap-3 md:gap-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3 }}
            >
              {[
                { v: '89,000+', l: 'Community' },
                { v: '3 Gens', l: 'Operator Family' },
                { v: '50+ yrs', l: 'with Larry Larsen' },
                { v: '2,388', l: 'Diagnostic Codes' },
              ].map((s) => (
                <div
                  key={s.l}
                  className="bg-white/[0.06] backdrop-blur-sm border border-white/15 rounded-lg px-5 py-3 text-center min-w-[140px]"
                  data-testid={`stat-${s.l.toLowerCase().replace(/\s/g, '-')}`}
                >
                  <div className="text-2xl md:text-3xl font-bold text-[#C8A661] leading-none">{s.v}</div>
                  <div className="text-xs text-white/70 mt-1.5 uppercase tracking-wide">{s.l}</div>
                </div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* ──────────────────────────── LINEAGE ──────────────────────────── */}
        <section className="py-20 bg-background">
          <div className="max-w-6xl mx-auto px-6">
            <div className="text-center mb-14">
              <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
                <Sparkles className="w-3 h-3 mr-1.5" />
                The Lineage
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
                Three generations of operators. One industry legend.
              </h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                This isn't a software company that learned the industry. It's the industry that built the software.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-5 mb-6">
              {[
                {
                  era: '1960s–1990s',
                  name: 'Jerry Kremers',
                  role: 'Speed Queen routes, Arkansas',
                  body: 'Nick\'s grandfather. Ran Speed Queen routes through Arkansas back when "the route" meant your truck, your wrench, and your word.',
                },
                {
                  era: '1980s–2020s',
                  name: 'Guy Kremers',
                  role: 'Kremers Laundry Equipment Co.',
                  body: 'Nick\'s father. Built the family equipment business. Sold, installed, and serviced commercial laundry across the region for 40+ years.',
                },
                {
                  era: '2024–',
                  name: 'Nick Kremers',
                  role: 'WashBizHub · The Doctrine',
                  body: 'Third generation. Took the family knowledge, paired it with Larry Larsen\'s 50+ years, and built it into a platform every operator can actually use.',
                },
              ].map((g, i) => (
                <Card key={g.name} className="border-[#C8A661]/15">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-9 h-9 rounded-full bg-[#C8A661] text-[#0A1628] font-bold flex items-center justify-center text-sm">
                        {i + 1}
                      </div>
                      <span className="text-xs uppercase tracking-wider text-[#C8A661] font-semibold">{g.era}</span>
                    </div>
                    <div className="text-xl font-bold text-foreground">{g.name}</div>
                    <div className="text-sm text-[#C8A661] font-medium mb-3">{g.role}</div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{g.body}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card className="border-2 border-[#C8A661]/40 bg-gradient-to-r from-[#C8A661]/[0.04] to-transparent">
              <CardContent className="p-6 flex flex-wrap items-center gap-6">
                <Avatar className="w-20 h-20 border-2 border-[#C8A661]/40 flex-shrink-0">
                  <AvatarImage src={larryLarsenPhoto} alt="Larry Larsen" className="object-cover" />
                  <AvatarFallback className="bg-[#C8A661] text-[#0A1628] font-bold">LL</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-[260px]">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs uppercase tracking-wider text-[#C8A661] font-semibold">1970s–Today</span>
                    <Badge className="bg-[#C8A661] text-[#0A1628] text-xs">Partner</Badge>
                  </div>
                  <div className="text-xl font-bold text-foreground">Larry "Laundromat Larry" Larsen</div>
                  <div className="text-sm text-[#C8A661] font-medium mb-2">
                    50+ years · 135+ stores built · 300+ deals brokered · Author, Secrets of Buying & Selling a Laundromat
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Not a hire. Not an advisor on a slide. A partner, a mentor, and a close friend — co-author of The Laundromat Doctrine and the reason WashBizHub's frameworks actually hold up under real-world deals.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* ──────────────────────── PRINCIPALS (NICK + LARRY EQUAL) ──────────────────────── */}
        <section className="py-20 bg-muted/30">
          <div className="max-w-7xl mx-auto px-6">
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
                <Users className="w-3 h-3 mr-1.5" />
                The Two People Behind Every Tool
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground">Nick & Larry</h2>
              <p className="text-muted-foreground mt-3 max-w-xl mx-auto">
                One built the platform. One wrote the playbook. They consult together, on real deals, every week.
              </p>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* ── NICK ── */}
              <Card className="overflow-hidden border-[#C8A661]/20" data-testid="card-nick">
                <div className="bg-[#0A1628] p-8 flex flex-col items-center text-center">
                  <img
                    src={nickKremersPhoto}
                    alt="Nick Kremers, founder of WashBizHub"
                    className="w-40 h-40 rounded-full object-cover object-[center_30%] border-4 border-[#C8A661]/40 shadow-xl"
                  />
                  <div className="mt-5">
                    <div className="text-2xl font-bold text-white">Nick Kremers</div>
                    <div className="text-[#C8A661] font-medium">Founder · Fort Smith, Arkansas</div>
                  </div>
                  <div className="flex gap-1.5 mt-4 flex-wrap justify-center">
                    <Badge className="bg-[#C8A661]/15 text-[#C8A661] border border-[#C8A661]/30">3rd Generation</Badge>
                    <Badge className="bg-[#C8A661]/15 text-[#C8A661] border border-[#C8A661]/30">Stroke Survivor</Badge>
                    <Badge className="bg-[#C8A661]/15 text-[#C8A661] border border-[#C8A661]/30">"Stroked-Out Sasquatch"</Badge>
                    <Badge className="bg-[#C8A661]/15 text-[#C8A661] border border-[#C8A661]/30">Doctrine Co-Author</Badge>
                  </div>
                </div>
                <CardContent className="p-7 space-y-4">
                  <figure className="rounded-md overflow-hidden border border-[#C8A661]/25">
                    <img
                      src={sasquatchBanner}
                      alt="Nick Kremers — the 'Stroked-Out Sasquatch' — on his rocking-chair throne in the middle of a laundromat. Stroke Lyfe: Rebuild. Rewire. Rise."
                      className="w-full h-auto block"
                      loading="lazy"
                      data-testid="img-nick-sasquatch"
                    />
                    <figcaption className="px-4 py-2 text-xs text-muted-foreground bg-[#C8A661]/5">
                      "Stroked-Out Sasquatch" — Nick's own name for the rebuild. Stroke Lyfe: Rebuild. Rewire. Rise.
                    </figcaption>
                  </figure>
                  <p className="text-muted-foreground leading-relaxed">
                    December 3, 2018. Age 36. Ninety minutes after a workout — he could bench over 400 and rep 325 for ten — a massive hemorrhagic stroke dropped him in his own bathroom. Emergency craniotomy — 50 staples. Left side: zero function. Speech scrambled. A month in the ICU while doctors told his pregnant wife to plan for a man who'd never walk, never work, never use his left hand again. They put the ceiling at 30%. He's at 90%+ and still climbing.
                  </p>
                  <p className="text-muted-foreground leading-relaxed">
                    The same discipline that rebuilt his body — structure over emotion, design over guesswork, eliminate wasted reps and stack what works — built WashBizHub. He came back through the family trade: he's designed these machines, built them, installed them, and fixed them. Re-entering the industry through the Facebook community to help his father's Kremers Laundry Equipment, he watched consultants charge thousands and take weeks. So with the wheelchair now in the past, he planted two feet firmly in the fragmented chaos and went to work — turning three generations of know-how, plus Larry's 50+ years, into the tools.
                  </p>
                  <p className="text-muted-foreground leading-relaxed">
                    It's the same instinct behind his recovery work as the "Stroked-Out Sasquatch," where he now coaches thousands of survivors a day: take hard-won knowledge and turn it into a system anyone can run. WashBizHub is the laundromat version of that — everything he and Larry know, made self-service.
                  </p>
                  <blockquote className="border-l-2 border-[#C8A661]/50 pl-4 text-sm text-muted-foreground italic">
                    "The doctor said 90% probably wasn't realistic. I'm at 90%+. The same approach — eliminate wasted reps, stack what works, apply relentlessly — is exactly what WashBizHub does for operators who are done guessing."
                  </blockquote>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="w-3.5 h-3.5 text-[#C8A661]" />
                    Fort Smith, AR
                    <span className="mx-1">·</span>
                    <Mail className="w-3.5 h-3.5 text-[#C8A661]" />
                    nick@washbizhub.com
                  </div>
                  <Link href="/author-nick-kremers">
                    <Button variant="outline" size="sm" className="border-[#C8A661]/40 text-[#C8A661] hover-elevate" data-testid="button-nick-profile">
                      Full Profile & Methodology
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              {/* ── LARRY ── */}
              <Card className="overflow-hidden border-[#C8A661]/20" data-testid="card-larry">
                <div className="bg-[#0A1628] p-8 flex flex-col items-center text-center">
                  <Avatar className="w-40 h-40 border-4 border-[#C8A661]/40 shadow-xl">
                    <AvatarImage src={larryLarsenPhoto} alt="Larry 'Laundromat Larry' Larsen" className="object-cover" />
                    <AvatarFallback className="bg-[#C8A661] text-[#0A1628] text-5xl font-bold">LL</AvatarFallback>
                  </Avatar>
                  <div className="mt-5">
                    <div className="text-2xl font-bold text-white">Larry Larsen</div>
                    <div className="text-[#C8A661] font-medium">Partner · "Laundromat Larry" · Orange County, CA</div>
                  </div>
                  <div className="flex gap-1.5 mt-4 flex-wrap justify-center">
                    <Badge className="bg-[#C8A661]/15 text-[#C8A661] border border-[#C8A661]/30">50+ Years</Badge>
                    <Badge className="bg-[#C8A661]/15 text-[#C8A661] border border-[#C8A661]/30">Doctrine Co-Author</Badge>
                    <Badge className="bg-[#C8A661]/15 text-[#C8A661] border border-[#C8A661]/30">Industry Legend</Badge>
                  </div>
                  <div className="flex items-center justify-center gap-1 text-[#C8A661] mt-3">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                </div>
                <CardContent className="p-7 space-y-4">
                  <p className="text-muted-foreground leading-relaxed">
                    More than five decades in the laundromat industry. 135+ stores built. 300+ deals brokered. Author of <em>Secrets of Buying & Selling a Laundromat</em>. Founder of Laundromat123.com. The person every serious broker, lender, and operator quietly calls when a deal gets complicated.
                  </p>
                  <p className="text-muted-foreground leading-relaxed">
                    Larry isn't a hired advisor. He's a partner, mentor, and close friend. We co-write The Doctrine together, we work real client deals together, and his frameworks sit underneath every memo, every lease analysis, and every walk-away recommendation this platform produces.
                  </p>
                  <blockquote className="border-l-2 border-[#C8A661]/50 pl-4 text-sm text-muted-foreground italic">
                    "If you can't assign the lease, you can't sell the business. Period." — Larry Larsen
                  </blockquote>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
                    <MapPin className="w-3.5 h-3.5 text-[#C8A661]" />
                    Orange County, CA
                    <span className="mx-1">·</span>
                    <Mail className="w-3.5 h-3.5 text-[#C8A661]" />
                    larry@washbizhub.com
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <Link href="/larry-larsen">
                      <Button variant="outline" size="sm" className="border-[#C8A661]/40 text-[#C8A661] hover-elevate" data-testid="button-larry-profile">
                        Full Profile & Services
                      </Button>
                    </Link>
                    <a href="https://laundromat123.com" target="_blank" rel="noopener noreferrer">
                      <Button variant="ghost" size="sm" className="text-muted-foreground hover-elevate" data-testid="button-larry-laundromat123">
                        Laundromat123.com
                        <ExternalLink className="w-3 h-3 ml-1.5" />
                      </Button>
                    </a>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* ──────────────────────────── DOCTRINE ──────────────────────────── */}
        <section className="py-20 bg-background">
          <div className="max-w-5xl mx-auto px-6">
            <Card className="border-2 border-[#C8A661]/30 overflow-hidden">
              <div className="grid md:grid-cols-[260px_1fr]">
                <div className="bg-[#0A1628] p-10 flex items-center justify-center">
                  <div className="w-44 h-56 bg-gradient-to-br from-[#C8A661] to-[#a8884b] rounded-md shadow-2xl flex flex-col items-center justify-center text-center p-4 border border-[#C8A661]/40">
                    <BookOpen className="w-10 h-10 text-[#0A1628] mb-3" />
                    <div className="text-[#0A1628] font-bold text-xs uppercase tracking-widest">The Laundromat</div>
                    <div className="text-[#0A1628] font-bold text-2xl mt-1" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                      DOCTRINE
                    </div>
                    <div className="mt-3 pt-3 border-t border-[#0A1628]/30 text-[10px] text-[#0A1628]/80 font-medium">
                      Kremers · Larsen
                    </div>
                  </div>
                </div>
                <CardContent className="p-8 md:p-10 flex flex-col justify-center">
                  <Badge variant="outline" className="self-start mb-3 border-[#C8A661]/40 text-[#C8A661]">
                    <BookOpen className="w-3 h-3 mr-1.5" />
                    The Source of Everything
                  </Badge>
                  <h3 className="text-2xl md:text-3xl font-bold text-foreground mb-4">The Laundromat Doctrine</h3>
                  <p className="text-muted-foreground leading-relaxed mb-3">
                    A 70+ chapter playbook co-authored by Nick Kremers and Larry Larsen — combining a three-generation operator family lineage with 50+ years of brokerage, due diligence, and equipment expertise.
                  </p>
                  <p className="text-muted-foreground leading-relaxed mb-5">
                    Every CLEANBI factor. Every Acquisition Memo section. Every SBA Lender Pack template. Every Service Guy AI diagnostic path. They all trace back to a chapter in the Doctrine. Nothing on the platform exists outside of it.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary">17 CLEANBI Factors</Badge>
                    <Badge variant="secondary">15-Section Memo</Badge>
                    <Badge variant="secondary">SBA 7(a) Templates</Badge>
                    <Badge variant="secondary">Lease Assignment</Badge>
                    <Badge variant="secondary">Equipment Selection</Badge>
                  </div>
                </CardContent>
              </div>
            </Card>
          </div>
        </section>

        {/* ──────────────────────────── PRINCIPLES ──────────────────────────── */}
        <section className="py-20 bg-muted/30">
          <div className="max-w-6xl mx-auto px-6">
            <div className="text-center mb-12">
              <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
                <ShieldCheck className="w-3 h-3 mr-1.5" />
                What We Believe
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground">Four rules. No exceptions.</h2>
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              {principles.map((p) => {
                const Icon = p.icon;
                return (
                  <Card key={p.title} className="border-[#C8A661]/15">
                    <CardContent className="p-6 flex gap-4">
                      <div className="w-12 h-12 rounded-lg bg-[#0A1628] flex items-center justify-center flex-shrink-0">
                        <Icon className="w-6 h-6 text-[#C8A661]" />
                      </div>
                      <div>
                        <div className="text-xl font-bold text-foreground mb-1.5">{p.title}</div>
                        <p className="text-muted-foreground leading-relaxed">{p.body}</p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ──────────────────────────── FAQ ──────────────────────────── */}
        <section className="py-16 bg-background">
          <div className="max-w-4xl mx-auto px-6">
            <FAQSection faqs={aboutFaqs} />
          </div>
        </section>

        {/* ──────────────────────────── CONTACT ──────────────────────────── */}
        <section className="py-16 bg-muted/30">
          <div className="max-w-4xl mx-auto px-6">
            <Card className="border-[#C8A661]/30">
              <CardContent className="p-10 text-center">
                <h2 className="text-3xl font-bold text-foreground mb-3">Want to talk to Nick or Larry directly?</h2>
                <p className="text-muted-foreground text-lg mb-7 max-w-xl mx-auto">
                  Real consultations on real deals. Or just questions about the platform — both inboxes are open.
                </p>
                <div className="grid md:grid-cols-2 gap-4 max-w-2xl mx-auto mb-6">
                  <a
                    href="mailto:nick@washbizhub.com"
                    className="border border-[#C8A661]/30 rounded-lg p-5 hover-elevate text-left"
                    data-testid="link-email-nick"
                  >
                    <div className="text-xs uppercase tracking-wider text-[#C8A661] font-semibold mb-1">Founder</div>
                    <div className="text-foreground font-bold">Nick Kremers</div>
                    <div className="text-sm text-muted-foreground mt-1">nick@washbizhub.com</div>
                  </a>
                  <a
                    href="mailto:larry@washbizhub.com"
                    className="border border-[#C8A661]/30 rounded-lg p-5 hover-elevate text-left"
                    data-testid="link-email-larry"
                  >
                    <div className="text-xs uppercase tracking-wider text-[#C8A661] font-semibold mb-1">Partner</div>
                    <div className="text-foreground font-bold">Larry "Laundromat Larry" Larsen</div>
                    <div className="text-sm text-muted-foreground mt-1">larry@washbizhub.com</div>
                  </a>
                </div>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <Link href="/washbizhub-consulting">
                    <Button className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90 font-bold" data-testid="button-book-consultation">
                      Book a Consultation
                    </Button>
                  </Link>
                  <Link href="/cleanbi-map">
                    <Button variant="outline" className="border-[#C8A661]/40 text-[#C8A661] hover-elevate" data-testid="button-try-cleanbi">
                      Score an Address (Free)
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </div>
    </>
  );
}
