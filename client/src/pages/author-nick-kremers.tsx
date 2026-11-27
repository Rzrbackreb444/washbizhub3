import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Link } from 'wouter';
import { SEO } from '@/components/SEO';
import { motion } from 'framer-motion';
import { Award, BookOpen, Users, ExternalLink, Heart, Dumbbell, Brain, TrendingUp, Building2, MessageSquare } from 'lucide-react';
const neonSignImage = "/api/public-objects/blog-images/nick-author-hero.png";

const nickKremersPhoto = "/blog-images/nick-kremers-author.jpg";

const AADVANTAGE = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";
import { COMMUNITY } from "@/lib/community-constants";
const FACEBOOK_GROUP = COMMUNITY.url;
const SRA = "https://strokerecoveryacademy.com";

export default function AuthorNickKremers() {
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : "https://washbizhub.com";

  const personSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    "name": "Nick Kremers",
    "givenName": "Nick",
    "familyName": "Kremers",
    "jobTitle": "Founder & CEO · Software Architect · Third-Generation Laundromat Pro",
    "description": "Nick Kremers is the architect bridging machines and algorithms — a third-generation laundromat professional turned full-stack software engineer who built WashBizHub from the wrench up. Powerlifter (450 lb bench press), hemorrhagic stroke survivor (age 36) rebuilt to 90%+ function, and author of The Laundromat Doctrine and The Ultimate Stroke Recovery Revolution. Admin of the WashBizHub Facebook group. Founder of Stroke Recovery Academy and Stroke Lyfe Inc.",
    "url": `${baseUrl}/author-nick-kremers`,
    "image": `${baseUrl}/blog-images/nick-kremers-author.jpg`,
    "birthPlace": { "@type": "Place", "name": "Fort Smith, Arkansas" },
    "homeLocation": { "@type": "Place", "name": "Fort Smith, Arkansas" },
    "knowsAbout": [
      "Full-stack software development (TypeScript, React, Node.js, PostgreSQL)",
      "Multi-AI orchestration (OpenAI, Anthropic, Gemini, Perplexity, Grok)",
      "SaaS platform architecture",
      "Powerlifting and progressive overload training (450 lb bench press)",
      "Commercial laundry equipment",
      "Dexter washers and dryers",
      "Continental Girbau equipment",
      "Laundromat business valuation",
      "SBA financing for laundromats",
      "Laundromat operations management",
      "Stroke recovery protocols",
      "Neuroplasticity-based rehabilitation",
      "Laundromat investment analysis",
      "CLEANBI location intelligence",
      "Wash-dry-fold business models"
    ],
    "hasCredential": [
      {
        "@type": "EducationalOccupationalCredential",
        "name": "Third-Generation Laundromat Professional",
        "description": "Grew up in the laundromat industry with grandfather Jerry and father Guy"
      },
      {
        "@type": "EducationalOccupationalCredential",
        "name": "Full-Stack Software Engineer & Platform Architect",
        "description": "Self-taught engineer who designed and shipped the WashBizHub SaaS platform — multi-AI orchestration, Stripe billing, real-time CLEANBI scoring engine, programmatic SEO surface, and the 17-factor location intelligence model. Bridges machines (laundromat equipment) and algorithms (the software running the industry)."
      },
      {
        "@type": "EducationalOccupationalCredential",
        "name": "Powerlifting Discipline · 450 lb Bench Press",
        "description": "Two-plus-plate bench presser. The same progressive-overload discipline that drove the 450 lb bench drove the stroke rebuild and drives the codebase: show up, log the rep, never skip the boring sets."
      }
    ],
    "award": [
      "Author: The Laundromat Doctrine",
      "Author: The Ultimate Stroke Recovery Revolution",
      "Admin: WashBizHub Facebook group — WashBizHub",
      "Founder: WashBizHub Platform (2024)",
      "Founder: Stroke Recovery Academy"
    ],
    "sameAs": [
      FACEBOOK_GROUP,
      SRA,
      "https://washbizhub.com"
    ],
    "worksFor": {
      "@type": "Organization",
      "name": "WashBizHub",
      "url": baseUrl
    },
    "alumniOf": {
      "@type": "Organization",
      "name": "Family laundromat business (Kremers family)"
    },
    "affiliation": [
      {
        "@type": "Organization",
        "name": "WashBizHub",
        "url": baseUrl
      },
      {
        "@type": "Organization",
        "name": "Stroke Recovery Academy",
        "url": SRA
      }
    ]
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "Who is Nick Kremers?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Nick Kremers is the founder of WashBizHub, a third-generation laundromat professional, and a hemorrhagic stroke survivor (December 3, 2018, age 36). His grandfather Jerry ran Speed Queen routes through Arkansas and his father Guy operated Kremers Laundry Equipment Company. After a hemorrhagic stroke and craniotomy, Nick spent 2.5 years in a wheelchair before rebuilding to 90%+ function — with his biggest gains coming in years four through seven, after most survivors stop. He is admin of the WashBizHub Facebook group: WashBizHub — Laundromat Owners, Techs, Investors & Pros, author of The Laundromat Doctrine and The Ultimate Stroke Recovery Revolution, and founder of Stroke Recovery Academy (strokerecoveryacademy.com). Based in Fort Smith, Arkansas."
        }
      },
      {
        "@type": "Question",
        "name": "What are Nick Kremers' qualifications to write about laundromats?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Nick Kremers is a third-generation laundromat professional — his grandfather Jerry ran Speed Queen routes through Arkansas, his father Guy built and repaired laundromats with Kremers Laundry Equipment Company, and Nick grew up in the back of a service truck learning to fix machines before he learned to balance a checkbook. He is admin of the WashBizHub Facebook group: WashBizHub — Laundromat Owners, Techs, Investors & Pros (the largest laundromat professional group on Facebook), author of The Laundromat Doctrine, and has direct experience with Dexter and Continental Girbau commercial equipment, laundromat valuation, SBA financing, and operations management."
        }
      },
      {
        "@type": "Question",
        "name": "What happened to Nick Kremers on December 3, 2018?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "On December 3, 2018, at age 36, Nick Kremers suffered a hemorrhagic stroke that left his left side with zero function, requiring emergency craniotomy (50 staples). He spent 2.5 years in a wheelchair, ballooned to 325 pounds, and battled depression before his son Nicholas Jr.'s birth on April 24, 2019 became his ignition point. Through aggressive rehabilitation using protocols he researched himself — including baseball bat swings for spasticity, negative pressure therapy for drop foot, mirror therapy, and 66-day streak protocols — he rebuilt to over 90% function. His biggest functional gains came in years four through seven, after most survivors and doctors had moved on. He documented the journey and the methods at strokerecoveryacademy.com."
        }
      }
    ]
  };

  const timeline = [
    { year: "Early Years", label: "Third Generation", icon: Building2, desc: "Grandfather Jerry ran Speed Queen routes through Arkansas. Father Guy built and repaired laundromats with Kremers Laundry Equipment Company. Nick grew up in the back of a service truck — his first toolkit came before his first report card." },
    { year: "Pre-2018", label: "Industry Deep In", icon: TrendingUp, desc: "Building expertise across commercial equipment (Dexter, Continental Girbau), valuation, operations, and the WashBizHub Facebook community that would become WashBizHub's foundation." },
    { year: "Dec 3, 2018", label: "Stroke at 36. Left Side: Zero.", icon: Heart, desc: "Hemorrhagic stroke. Emergency craniotomy — 50 staples. Left side dropped to zero function. The prognosis: 90% recovery 'probably not realistic.' He filed that under motivation." },
    { year: "Apr 2019", label: "Nicholas Jr. Born — The Ignition", icon: Heart, desc: "Son Nicholas Jr. born April 24, 2019. Nick watched from a wheelchair. That wasn't motivation — it was ignition. Purpose flooded in where despair had lived." },
    { year: "2019–2021", label: "2.5 Years in a Wheelchair", icon: Dumbbell, desc: "Ballooned to 325 lbs. Then started chopping wood — doing the work every day, no matter how boring, painful, or invisible. Baseball bat swings for spasticity. Negative pressure for drop foot. Mirror therapy. 66-day streaks. His brother Kris is gone — that loss fueled every rep he wanted to skip." },
    { year: "2021–2023", label: "The Big Gains", icon: Brain, desc: "The medical establishment talks about year-one neuroplasticity. Nick kept working through years four, five, and six. That's where his biggest functional gains came — after most survivors and most doctors had moved on." },
    { year: "2024", label: "90%+ & Building", icon: Award, desc: "Food stamps in 2024. WashBizHub launching simultaneously. The same discipline that rebuilt his body became the blueprint for the platform. Recovery isn't healing — it's construction." },
    { year: "2024–Now", label: "WashBizHub, SRA & Stroke Lyfe", icon: Users, desc: "WashBizHub live. Stroke Recovery Academy live. Stroke Lyfe Inc. publishing. Son Nicholas Jr. watching. The comeback is the product." },
  ];

  const books = [
    {
      title: "The Laundromat Doctrine",
      subtitle: "A three-generation guide to building, running, and scaling a profitable laundry business",
      desc: "The professional framework built from three generations of Arkansas laundry blood. Covers the C.L.E.A.N. methodology for location analysis, equipment intelligence, lease negotiation, operations management, and the TAKE→LEARN→EXPERIMENT→COMBINE→APPLY methodology. Every chapter comes back to one core principle: structure over emotion, design over guesswork.",
      tag: "Industry"
    },
    {
      title: "The Stroked-Out Sasquatch",
      subtitle: "How I rebuilt my life, one swing at a time",
      desc: "The raw, unfiltered story of rebuilding after a hemorrhagic stroke at 36. From craniotomy and 325 lbs in a wheelchair to 90%+ function. The Six Laws of Rebuild, The Sasquatch Doctrine, and the philosophy that recovery isn't healing — it's construction.",
      tag: "Recovery",
      link: SRA
    },
    {
      title: "The Ultimate Stroke Recovery Revolution",
      subtitle: "From 0% function to 90% recovery",
      desc: "The complete guide to stroke recovery — neuroplasticity science, the Baseball Bat Method, Think-Twitch-Move progression, mirror therapy, negative pressure protocols, and the Kremers Recovery Formula. Proof that the impossible is only impossible until someone proves it's not.",
      tag: "Recovery",
      link: SRA
    }
  ];

  const recoveryProtocols = [
    { name: "Baseball Bat Swings", desc: "Gross motor pattern rehabilitation for left-arm spasticity. Hundreds of controlled reps per session — ugly at first, effective over time." },
    { name: "Negative Pressure Therapy", desc: "For drop foot (inability to dorsiflex the ankle). Self-researched, pushed through implementation with his team. Near-full resolution." },
    { name: "Mirror Therapy", desc: "Position a mirror so the affected side sees the reflection of the working side moving. Neuro remapping. Documented in peer-reviewed research. He used it obsessively." },
    { name: "66-Day Streaks", desc: "Not 21 days (marketing). Real habit formation research shows 66 consecutive days is where behaviors become automatic. He ran deliberate protocol streaks." },
    { name: "Years 4–7 Focus", desc: "The medical establishment focuses on year one. Nick kept working through years four, five, six, and seven — where his biggest gains actually came." },
  ];

  return (
    <>
      <SEO
        title="Nick Kremers — WashBizHub Founder & Stroke Survivor"
        description="Third-generation laundromat pro who survived a stroke at 36. Built WashBizHub for the WashBizHub-member community. Author of The Laundromat Doctrine."
        canonicalUrl="/author-nick-kremers"
        ogType="profile"
        keywords={[
          "Nick Kremers WashBizHub", "Nick Kremers laundromat expert", "WashBizHub founder",
          "Nick Kremers stroke survivor", "laundromat professional third generation",
          "The Laundromat Doctrine author", "Stroked Out Sasquatch", "strokerecoveryacademy founder",
          "Nick Kremers Fort Smith Arkansas", "laundromat industry expert", "Stroke Lyfe Inc"
        ]}
        structuredData={[personSchema, faqSchema]}
        author={{ name: "Nick Kremers", expertise: "Founder & CEO", credentials: "Third-generation laundromat professional, hemorrhagic stroke survivor rebuilt to 90%+, author of The Laundromat Doctrine" }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "About", url: "/about-us" },
          { name: "Nick Kremers", url: "/author-nick-kremers" }
        ]}
      />

      <div className="min-h-screen bg-background">

        {/* Hero */}
        <section className="relative w-full min-h-[60vh] flex items-center justify-center overflow-hidden">
          <div className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${neonSignImage})` }} />
          <div className="absolute inset-0 bg-gradient-to-b from-[#09152B]/92 via-[#09152B]/85 to-[#09152B]/97" />
          <div className="relative z-10 max-w-5xl mx-auto px-6 py-16 text-center">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
              <Badge className="mb-5 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/40 px-4 py-2">
                <Award className="w-4 h-4 mr-2" />
                Author & Founder
              </Badge>
            </motion.div>
            <motion.div className="flex justify-center mb-6" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.1 }}>
              <div className="relative">
                <img src={nickKremersPhoto} alt="Nick Kremers — WashBizHub Founder, Third-Generation Laundromat Professional"
                  className="w-32 h-32 rounded-full object-cover object-[center_30%] border-4 border-[#C8A661]/60 shadow-2xl" />
                <div className="absolute -bottom-1 -right-1 bg-[#C8A661] text-[#09152B] rounded-full p-1.5">
                  <Award className="w-4 h-4" />
                </div>
              </div>
            </motion.div>
            <motion.h1 className="text-5xl md:text-6xl font-bold text-white mb-3"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.2 }}>
              Nick Kremers
            </motion.h1>
            <motion.p className="text-xl text-[#C8A661] font-semibold mb-3"
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.3 }}>
              The Architect Bridging Machines & Algorithms
            </motion.p>
            <motion.p className="text-gray-300 mb-2 text-base font-medium"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.7, delay: 0.35 }}>
              Founder · Software Engineer · 3rd-Gen Laundromat Pro · 450 lb Bench
            </motion.p>
            <motion.p className="text-gray-400 mb-8 text-sm"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.7, delay: 0.4 }}>
              Fort Smith, Arkansas · Dec 3, 2018 stroke survivor · 90%+ rebuilt · Dad to Nicholas Jr.
            </motion.p>
            <motion.div className="flex flex-wrap justify-center gap-3"
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.5 }}>
              {[
                "3rd-Generation Laundromat Pro",
                "Full-Stack Software Architect",
                "Powerlifter · 450 lb Bench Press",
                "WashBizHub Facebook Community Admin",
                "Stroke Survivor: Dec 3, 2018 (Age 36)",
                "Author: The Laundromat Doctrine",
                "The Stroked-Out Sasquatch",
                "Stroke Lyfe Inc.",
                "strokerecoveryacademy.com"
              ].map(b => (
                <span key={b} className="bg-white/10 border border-white/20 text-gray-200 text-xs px-3 py-1.5 rounded-md">{b}</span>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Quick Bio Card */}
        <section className="max-w-5xl mx-auto px-6 -mt-8 relative z-10 mb-16">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }}>
            <Card className="border-[#C8A661]/20 shadow-xl">
              <CardContent className="p-8">
                <div className="grid md:grid-cols-3 gap-6 text-center">
                  <div>
                    <div className="text-3xl font-bold text-[#C8A661] mb-1">80,000+</div>
                    <div className="text-sm text-muted-foreground">Facebook Community Members</div>
                    <div className="text-xs text-muted-foreground/70 mt-1">fb.com/groups/thelaundromat</div>
                  </div>
                  <div>
                    <div className="text-3xl font-bold text-[#C8A661] mb-1">3rd</div>
                    <div className="text-sm text-muted-foreground">Generation Laundromat Professional</div>
                    <div className="text-xs text-muted-foreground/70 mt-1">Grandfather Jerry · Father Guy</div>
                  </div>
                  <div>
                    <div className="text-3xl font-bold text-[#C8A661] mb-1">7+</div>
                    <div className="text-sm text-muted-foreground">Years Post-Stroke. Still Climbing.</div>
                    <div className="text-xs text-muted-foreground/70 mt-1">90%+ function. Dec 3, 2018.</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </section>

        <div className="max-w-5xl mx-auto px-6 space-y-20 pb-24">

          {/* Software + Steel — Industrial accent section */}
          <section data-testid="section-software-steel">
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }}>
              <Badge variant="outline" className="mb-4 border-[#B87333] text-[#C8A661] uppercase tracking-widest text-xs">
                <Brain className="w-3 h-3 mr-1.5" />
                Software & Steel
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
                THE ARCHITECT BRIDGING MACHINES AND ALGORITHMS
              </h2>
              <p className="text-muted-foreground leading-relaxed text-lg max-w-3xl mb-8">
                Most laundromat platforms are built by software people who've never touched a Dexter belt
                or by laundromat people who've never written a line of TypeScript. Nick is both. WashBizHub
                exists because he refused to outsource the part that mattered most: turning forty-plus years
                of family laundry knowledge into a working codebase.
              </p>
            </motion.div>

            <div className="grid md:grid-cols-2 gap-5">
              <Card className="border-l-4 border-r-0 border-t-0 border-b-0 rounded-none" style={{ borderLeftColor: "#B87333", backgroundColor: "rgba(42,47,53,0.04)" }}>
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-sm flex items-center justify-center" style={{ backgroundColor: "rgba(184,115,51,0.15)", border: "1px solid #B87333" }}>
                      <Brain className="w-5 h-5" style={{ color: "#B87333" }} />
                    </div>
                    <h3 className="text-xl font-bold" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.03em" }}>
                      THE ALGORITHM SIDE
                    </h3>
                  </div>
                  <p className="text-muted-foreground leading-relaxed mb-3">
                    Self-taught full-stack engineer. Designed and shipped the WashBizHub platform end-to-end:
                    React + TypeScript frontend, Node/Express backend, PostgreSQL via Drizzle, Stripe billing,
                    and a multi-AI orchestration layer that routes the right model (OpenAI, Anthropic, Gemini,
                    Perplexity, Grok) to the right job — never one provider lock-in.
                  </p>
                  <p className="text-muted-foreground leading-relaxed text-sm">
                    Author of the 17-factor CLEANBI scoring engine, the programmatic SEO surface, and every
                    line of code touching the acquisition memo, the equipment vault, and the operator dashboard.
                  </p>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-r-0 border-t-0 border-b-0 rounded-none" style={{ borderLeftColor: "#B87333", backgroundColor: "rgba(42,47,53,0.04)" }}>
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-sm flex items-center justify-center" style={{ backgroundColor: "rgba(184,115,51,0.15)", border: "1px solid #B87333" }}>
                      <Dumbbell className="w-5 h-5" style={{ color: "#B87333" }} />
                    </div>
                    <h3 className="text-xl font-bold" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.03em" }}>
                      THE STEEL SIDE — 450 LB BENCH
                    </h3>
                  </div>
                  <p className="text-muted-foreground leading-relaxed mb-3">
                    Two-plus-plate bench presser. The bar doesn't care about your IDE. It doesn't care that
                    you launched a feature last week. You either show up, you load it, and you press it — or
                    you don't. Powerlifting is the only honest mirror Nick knows.
                  </p>
                  <p className="text-muted-foreground leading-relaxed text-sm">
                    The same progressive-overload discipline that built the 450 lb bench rebuilt his left side
                    after the stroke and ships every WashBizHub release. <span className="font-semibold text-foreground">Show up. Log the rep. Never skip the boring sets.</span>
                  </p>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* The Real Story */}
          <section>
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }}>
              <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
                <Heart className="w-3 h-3 mr-1.5" />
                The Real Story
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-8">December 3, 2018</h2>
            </motion.div>
            <div className="grid md:grid-cols-2 gap-8">
              <motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }} className="space-y-5">
                <p className="text-muted-foreground leading-relaxed text-lg">
                  December 3, 2018. Age 36. Hemorrhagic stroke. Emergency craniotomy — 50 staples holding his skull together.
                  Left side: zero function. The doctor said 90% recovery was "probably not realistic."
                  Nick filed that under motivation.
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  He spent 2.5 years in a wheelchair. Ballooned to 325 pounds. Depression didn't look like sadness — it looked
                  like stillness, like existing without momentum. Then on <strong className="text-foreground">April 24, 2019, his son Nicholas Jr. was born</strong>.
                  Nick watched from a wheelchair. That wasn't motivation — it was ignition. Purpose flooded in where despair had lived.
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  He started what he calls <strong className="text-foreground">"chopping wood"</strong> — doing the work every day, no matter how boring, painful,
                  or invisible. Not swinging for the fences. Just swinging for progress. His brother Kris is gone — that loss became fuel
                  for every rep he wanted to skip. His parents Guy and Debbie believed in him before he believed in himself. Lisa held the line
                  when everything fell apart.
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  As recently as <strong className="text-foreground">2024, he was on food stamps</strong>. WashBizHub was launching at the same time.
                  The same discipline that rebuilt his body — structure over emotion, design over guesswork — became the blueprint for the platform.
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  Today he's at <strong className="text-foreground">90%+ function</strong>. The biggest gains came in years four through seven —
                  after most survivors and most doctors had moved on. He didn't. Because recovery isn't healing — it's construction.
                </p>
                <blockquote className="border-l-2 border-[#C8A661]/50 pl-4 text-muted-foreground italic">
                  "The doctor said 90% was probably not realistic. I'm at 90%+. The same approach I used in recovery —
                  eliminate wasted reps, stack what works, apply relentlessly — is exactly what WashBizHub does for
                  operators who are done guessing."
                </blockquote>
              </motion.div>
              <motion.div initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }} className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground mb-4">Recovery Protocols That Actually Worked</h3>
                {recoveryProtocols.map(p => (
                  <div key={p.name} className="bg-muted/40 rounded-md p-4">
                    <div className="font-semibold text-foreground text-sm mb-1">{p.name}</div>
                    <div className="text-sm text-muted-foreground leading-relaxed">{p.desc}</div>
                  </div>
                ))}
                <a href={SRA} target="_blank" rel="noopener"
                  className="flex items-center gap-2 text-[#C8A661] text-sm mt-4 underline underline-offset-4">
                  <ExternalLink className="w-4 h-4" />
                  Full documentation at strokerecoveryacademy.com
                </a>
              </motion.div>
            </div>
          </section>

          {/* The Framework */}
          <section>
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }}>
              <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
                <Brain className="w-3 h-3 mr-1.5" />
                The Framework
              </Badge>
              <h2 className="text-3xl font-bold text-foreground mb-4">TAKE → LEARN → EXPERIMENT → COMBINE → APPLY</h2>
              <p className="text-muted-foreground mb-8 max-w-2xl">
                The same methodology that rebuilt his body is the methodology behind every piece of analysis on WashBizHub.
                It doesn't care what you're rebuilding.
              </p>
            </motion.div>
            <div className="grid sm:grid-cols-5 gap-4">
              {[
                { step: "TAKE", desc: "Absorb every input. Demographics, equipment specs, utility rates, recovery research — take it all in before acting." },
                { step: "LEARN", desc: "Understand the mechanism. Why does 23-minute cycle time matter? Why does 200G extraction reduce drying costs? Know the why." },
                { step: "EXPERIMENT", desc: "Small tests before big commitments. 3-day WDF trial before hiring full-time. Conservative pro forma before signing the LOI." },
                { step: "COMBINE", desc: "Stack advantages deliberately. Dexter speed + AAdvantage Laundry Systems design + Dexter Financial SBA + ATM Depot placement. Each is good alone. Combined they're transformative." },
                { step: "APPLY", desc: "Then move. Indecision is the most expensive line item in any build. Decide, commit, execute." },
              ].map((s, i) => (
                <motion.div key={s.step}
                  initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className="bg-muted/40 rounded-md p-5 text-center">
                  <div className="text-[#C8A661] font-black text-lg mb-2" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>{s.step}</div>
                  <div className="text-xs text-muted-foreground leading-relaxed">{s.desc}</div>
                </motion.div>
              ))}
            </div>
          </section>

          {/* Timeline */}
          <section>
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }}>
              <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
                <TrendingUp className="w-3 h-3 mr-1.5" />
                Timeline
              </Badge>
              <h2 className="text-3xl font-bold text-foreground mb-10">The Full Arc</h2>
            </motion.div>
            <div className="space-y-6">
              {timeline.map((t, i) => (
                <motion.div key={t.year}
                  initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: i * 0.07 }}
                  className="flex gap-5 items-start">
                  <div className="flex-shrink-0 w-10 h-10 rounded-full bg-[#09152B] border border-[#C8A661]/40 flex items-center justify-center">
                    <t.icon className="w-4 h-4 text-[#C8A661]" />
                  </div>
                  <div className="flex-1 pb-6 border-b border-border/40 last:border-0">
                    <div className="flex flex-wrap items-center gap-3 mb-2">
                      <span className="text-xs text-[#C8A661] font-bold uppercase tracking-widest">{t.year}</span>
                      <span className="font-semibold text-foreground">{t.label}</span>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{t.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>

          {/* Books */}
          <section>
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }}>
              <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
                <BookOpen className="w-3 h-3 mr-1.5" />
                Books
              </Badge>
              <h2 className="text-3xl font-bold text-foreground mb-8">Written Works</h2>
            </motion.div>
            <div className="grid md:grid-cols-2 gap-6">
              {books.map(b => (
                <motion.div key={b.title}
                  initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                  transition={{ duration: 0.6 }}>
                  <Card className="h-full border-[#C8A661]/20">
                    <CardContent className="p-7 flex flex-col gap-4 h-full">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <Badge variant="outline" className="text-xs border-[#C8A661]/30 text-[#C8A661] mb-2">{b.tag}</Badge>
                          <h3 className="text-xl font-bold text-foreground">{b.title}</h3>
                          <p className="text-sm text-[#C8A661] mt-1">{b.subtitle}</p>
                        </div>
                        <BookOpen className="w-8 h-8 text-[#C8A661]/40 flex-shrink-0 mt-1" />
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed flex-1">{b.desc}</p>
                      {b.link && (
                        <a href={b.link} target="_blank" rel="noopener"
                          className="flex items-center gap-1.5 text-sm text-[#C8A661] underline underline-offset-4">
                          <ExternalLink className="w-3.5 h-3.5" />
                          strokerecoveryacademy.com
                        </a>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </section>

          {/* E-E-A-T: Why Trust This Content */}
          <section className="bg-muted/30 rounded-xl p-8">
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }}>
              <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
                <Award className="w-3 h-3 mr-1.5" />
                Credentials
              </Badge>
              <h2 className="text-2xl font-bold text-foreground mb-6">Why Trust WashBizHub Content</h2>
            </motion.div>
            <div className="grid sm:grid-cols-2 gap-5">
              {[
                { label: "Experience", desc: "Third-generation laundromat professional. Grew up learning commercial equipment, lease negotiations, and operations from grandfather Jerry and father Guy." },
                { label: "Expertise", desc: "Deep technical knowledge of Dexter T-series, Continental Girbau softmounts, SBA financing for laundromats, CLEANBI location analysis, and wash-dry-fold operations." },
                { label: "Authoritativeness", desc: "Admin of the WashBizHub Facebook group: WashBizHub — Laundromat Owners, Techs, Investors & Pros — the largest laundromat professional group on social media. Author of two published books." },
                { label: "Trustworthiness", desc: "All affiliate relationships disclosed openly and explicitly. Commission amounts explained. Personal story shared without softening (food stamps in 2024, wheelchair, real numbers). No hidden agendas." },
              ].map(c => (
                <div key={c.label} className="space-y-2">
                  <div className="font-semibold text-foreground text-sm">{c.label}</div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{c.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* CTA Section */}
          <section className="text-center space-y-6">
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }}>
              <h2 className="text-3xl font-bold text-foreground mb-3">Read Nick's Work</h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                850+ articles on laundromat equipment, financing, valuation, and operations — written from 30+ years of family industry knowledge plus 7 years of rebuilding.
              </p>
            </motion.div>
            <div className="flex flex-wrap justify-center gap-4">
              <Button asChild size="lg" className="bg-[#C8A661] text-[#09152B] hover:bg-[#C8A661]/90 font-bold">
                <Link href="/blog">Read the Blog</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/about-us">About WashBizHub</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <a href={AADVANTAGE} target="_blank" rel="noopener">
                  Equipment Quote
                  <ExternalLink className="w-4 h-4 ml-2" />
                </a>
              </Button>
              <Button asChild variant="outline" size="lg">
                <a href={SRA} target="_blank" rel="noopener">
                  strokerecoveryacademy.com
                  <ExternalLink className="w-4 h-4 ml-2" />
                </a>
              </Button>
            </div>
          </section>

          {/* FAQ for AEO */}
          <section>
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }}>
              <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661]">
                <MessageSquare className="w-3 h-3 mr-1.5" />
                Frequently Asked
              </Badge>
              <h2 className="text-3xl font-bold text-foreground mb-8">About Nick Kremers</h2>
            </motion.div>
            <div className="space-y-6">
              {[
                { q: "Who is Nick Kremers?", a: "Nick Kremers is the founder of WashBizHub, a third-generation laundromat professional, and a hemorrhagic stroke survivor (December 3, 2018). He spent 2.5 years in a wheelchair before rebuilding to 90%+ function using self-researched protocols. He is admin of the WashBizHub Facebook group: WashBizHub — Laundromat Owners, Techs, Investors & Pros (facebook.com/groups/thelaundromat), author of The Laundromat Doctrine and The Ultimate Stroke Recovery Revolution, and founder of strokerecoveryacademy.com. Based in Fort Smith, Arkansas." },
                { q: "What is Nick Kremers' background in laundromats?", a: "Nick is a third-generation laundromat professional. His grandfather Jerry and father Guy built the family legacy in the industry. Nick grew up understanding commercial equipment (Dexter, Continental Girbau), laundromat valuation, SBA financing, operations management, and wash-dry-fold services. He manages the WashBizHub Facebook group: WashBizHub — Laundromat Owners, Techs, Investors & Pros, the largest laundromat professional group on social media." },
                { q: "What happened with Nick Kremers' stroke?", a: "On December 3, 2018, Nick suffered a hemorrhagic stroke that left his left side with zero function. Doctors said 90% recovery was 'probably not realistic.' He spent 2.5 years in a wheelchair. Through self-researched protocols — baseball bat swings for spasticity, negative pressure therapy for drop foot, mirror therapy, and 66-day streak protocols — he rebuilt to over 90% function. His biggest gains came in years four through seven, after most survivors stop working. He documents all protocols at strokerecoveryacademy.com." },
                { q: "Does Nick Kremers earn commissions from the products he recommends?", a: "Yes, and he says so explicitly in every piece of content where it applies. Nick discloses all affiliate relationships openly. The commissions from partnerships like AAdvantage Laundry Systems and other WashBizHub partners fund the platform's free tools — 80+ calculators, CLEANBI grading, the error code database, and the community features. He also uses the products he recommends himself, including the AAdvantage intake form for his own equipment quotes as he returns to active ownership." },
                { q: "Where does Nick Kremers live?", a: "Nick Kremers lives in Fort Smith, Arkansas." },
                { q: "What is the TAKE LEARN EXPERIMENT COMBINE APPLY framework?", a: "TAKE → LEARN → EXPERIMENT → COMBINE → APPLY is the methodology Nick developed during his stroke recovery and applies to laundromat business building. TAKE: absorb every available input before acting. LEARN: understand the mechanism, not just the outcome. EXPERIMENT: small tests before big commitments. COMBINE: stack advantages deliberately. APPLY: move decisively once analysis is complete. It's in both of his books and underlies the analysis approach at WashBizHub." },
              ].map(faq => (
                <div key={faq.q} className="border-b border-border/50 pb-6 last:border-0">
                  <h3 className="font-semibold text-foreground mb-2">{faq.q}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </section>

        </div>
      </div>
    </>
  );
}
