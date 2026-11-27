import { Link } from "wouter";
import { SEO } from "@/components/SEO";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { ClipboardList, ArrowRight, Star, CheckCircle, Wrench, DollarSign, Clock, BarChart3, Users, Download, TrendingUp } from "lucide-react";

const DAILY_CHECKS = ["Open/close machine audit", "Coin vault collection + count", "Detergent & supply restock", "Bathroom deep clean", "Floor sweep & mop", "Machine wipe-down & drum clean", "Change maker inspection", "Security camera check", "Customer complaint log review", "Cash register close-out"];
const WEEKLY_CHECKS = ["Washer lint trap cleaning", "Dryer duct inspection", "Water level calibration check", "Coin mechanism testing", "Exterior lot & signage inspection", "Supply inventory reorder", "Weekly revenue vs prior week", "Staff performance review", "Maintenance log update", "Competitor price check"];
const MONTHLY_CHECKS = ["Full machine preventive maintenance", "Utility bill vs revenue review", "Monthly P&L reconciliation", "Equipment warranty & service contract review", "Safety equipment inspection", "Insurance certificate update", "Staff training session", "Customer feedback analysis", "Google Business Profile update", "Marketing campaign review"];

const FAQS = [
  { q: "What should a laundromat owner check every single day?", a: "The non-negotiables: (1) Coin vault collection and count — compare against machine cycle counts; (2) Machine audit — test 100% of washers and dryers at open and close; (3) Cash handling close-out — reconcile all payment types; (4) Cleanliness walk-through — bathrooms, floors, machines, folding tables; (5) Supply levels — detergent, softener, dryer sheets, change. For attended locations, add: staff sign-in, customer complaint log, and register close-out. The daily checklist takes 15–20 minutes and prevents the small problems that become expensive problems." },
  { q: "How do I know if my laundromat machines need preventive maintenance?", a: "You shouldn't wait for signs — preventive maintenance runs on a schedule regardless of how machines feel. Commercial washers need monthly belt tension checks, quarterly seal inspections, and semi-annual pump servicing. Dryers need monthly duct cleaning (fire hazard if neglected), quarterly heating element checks, and annual drum seal replacement. A machine failure during peak hours can cost you $300–$800 in lost revenue per day plus repair costs. The Equipment Maintenance Log in WashBizHub's template vault tracks service history, warranty status, and cost-per-repair for every machine." },
  { q: "What KPIs should a laundromat owner track?", a: "Revenue per machine per day, utility cost as a percentage of revenue (target: water + gas + electric under 25%), cash variance (coin counted vs. machine cycle count), turn rate (cycles per machine per day), and WDF revenue percentage if applicable. Secondary: customer complaint frequency, machine downtime hours, and supply cost per cycle. The Operations Checklist Bundle includes an Excel file with formulas for all of these KPIs pre-built — just enter your daily numbers." },
  { q: "How often should I audit coin collections in my laundromat?", a: "Daily for high-volume locations (100+ cycles/day), every other day for medium volume. The audit compares the coin/card system's cycle count report against the actual cash collected. Discrepancies over 2% warrant investigation — either machine malfunction, collection error, or theft. For card-operated machines, this comparison is automatic through the payment processor dashboard. For coin machines, it requires manual cycle counting via each machine's meter." },
  { q: "Should I hire staff for my laundromat or run it unattended?", a: "The attended vs. unattended decision depends on your market, not your preference. High-income neighborhoods with WDF demand almost always justify staff. Urban locations with security concerns need staff. High-volume (150+ machines) locations need at minimum a part-time attendant for machine troubleshooting. Unattended operations work best in suburban strip malls with good security systems and a lower-income renter demographic that's accustomed to self-service. The Operations Checklist Bundle includes separate checklists for attended and unattended models." },
  { q: "How do I prevent theft in my laundromat?", a: "Layer your defenses: (1) Camera systems covering every machine, exit, change machine, and parking lot — minimum 30-day recording loop; (2) Smart coin vaults with audit trail capability; (3) Daily cycle count vs cash comparison; (4) Randomized collection schedule — don't be predictable; (5) Good lighting — inside and parking lot; (6) Visible signage about camera monitoring. For WDF and cash desks, a locking cash drawer with shift-change reconciliation. The biggest theft risk is typically internal — staff or contractors — so cash handling procedures matter as much as cameras." },
  { q: "What monthly financial review should a laundromat owner conduct?", a: "Monthly: (1) Revenue by category (washers, dryers, WDF, vending) vs. prior month and prior year; (2) Utility costs (water, gas, electric) as % of revenue — flag if over 25%; (3) Gross profit margin — target 65–75% for attended, 70–80% for unattended; (4) Machine maintenance cost per machine; (5) Supply cost per cycle; (6) Net operating income vs. debt service (target 1.25× DSCR). The Operations Checklist Bundle includes a monthly review spreadsheet with all of these calculations pre-built." },
];

export default function LaundromatOperationsChecklistSEO() {
  return (
    <>
      <SEO
        title="Laundromat Operations Checklist 2026: Daily, Weekly & Monthly for Profitable Owners — WashBizHub"
        description="Comprehensive laundromat operations checklist bundle with daily, weekly, and monthly tasks — plus KPI tracking formulas in Excel. Covers machine maintenance, coin collection, staffing, revenue tracking, and more. $39 one-time purchase."
        canonicalUrl="/laundromat-operations-checklist"
        ogType="website"
        keywords={["laundromat operations checklist", "laundromat daily checklist", "laundromat management checklist", "how to run a laundromat", "laundromat operations template", "laundromat owner checklist", "coin laundry operations", "laundromat KPI tracking", "laundromat maintenance schedule"]}
        breadcrumbs={[{ name: "Home", url: "/" }, { name: "Templates", url: "/template-vault" }, { name: "Operations Checklist", url: "/laundromat-operations-checklist" }]}
        faqs={FAQS.map(f => ({ question: f.q, answer: f.a }))}
      />
      <div className="min-h-screen" style={{ background: "linear-gradient(180deg, #09152B 0%, #0f1a09 100%)" }}>

        {/* HERO */}
        <section className="border-b border-white/10 py-16 md:py-24" style={{ background: "linear-gradient(135deg, #09152B 0%, #1a2d0d 50%, #0f1f3d 100%)" }}>
          <div className="container mx-auto px-4 max-w-4xl text-center">
            <div className="inline-flex items-center gap-2 bg-[#C8A661]/10 border border-[#C8A661]/30 text-[#C8A661] text-sm px-4 py-1.5 rounded-full mb-6">
              <ClipboardList className="w-4 h-4" /> Daily + Weekly + Monthly · Excel KPI Formulas · $39 One-Time
            </div>
            <h1 className="text-5xl md:text-6xl font-black text-white mb-5 leading-tight">
              Laundromat Operations Checklist<br /><span style={{ color: "#C8A661" }}>Built for Profitable Owners</span>
            </h1>
            <p className="text-xl text-white/70 mb-8 max-w-2xl mx-auto leading-relaxed">
              The difference between a laundromat that runs smoothly and one that's constantly on fire is documented systems. Daily, weekly, and monthly checklists with KPI tracking formulas — used by 3,100+ laundromat operators.
            </p>
            <div className="flex flex-wrap justify-center gap-3 mb-10">
              <Link href="/vault/operations-checklist">
                <Button size="lg" className="bg-[#C8A661] text-[#09152B] font-black text-lg px-10 gap-2">
                  Get the Checklist Bundle — $39 <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-2xl mx-auto">
              {[["3", "Checklist Tiers"], ["30+", "Daily Tasks"], ["KPI", "Tracking Formulas"], ["3,100+", "Operators Using It"]].map(([v, l]) => (
                <div key={l} className="bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-center">
                  <div className="text-2xl font-black text-white">{v}</div>
                  <div className="text-xs text-white/50 mt-0.5">{l}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* THREE CHECKLISTS */}
        <section className="py-16 border-b border-white/10">
          <div className="container mx-auto px-4 max-w-5xl">
            <h2 className="text-3xl font-black text-white text-center mb-3">Three Checklists, One System</h2>
            <p className="text-white/60 text-center mb-10">Every checklist comes in Excel with auto-calculations and as a print-ready PDF</p>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                { color: "#10B981", period: "Daily", icon: Clock, items: DAILY_CHECKS, time: "15–20 min/day" },
                { color: "#C8A661", period: "Weekly", icon: ClipboardList, items: WEEKLY_CHECKS, time: "45–60 min/week" },
                { color: "#8B5CF6", period: "Monthly", icon: BarChart3, items: MONTHLY_CHECKS, time: "2–3 hrs/month" },
              ].map(tier => (
                <div key={tier.period} className="rounded-xl bg-[#0d1b35] border border-white/10 overflow-hidden">
                  <div className="p-5 border-b border-white/10" style={{ backgroundColor: tier.color + "15" }}>
                    <div className="flex items-center gap-2 mb-1">
                      <tier.icon className="w-5 h-5" style={{ color: tier.color }} />
                      <span className="text-white font-black text-lg">{tier.period} Checklist</span>
                    </div>
                    <span className="text-xs" style={{ color: tier.color }}>{tier.time}</span>
                  </div>
                  <div className="p-5">
                    <ul className="space-y-2">
                      {tier.items.map(item => (
                        <li key={item} className="flex items-center gap-2 text-sm text-white/70">
                          <CheckCircle className="w-3.5 h-3.5 flex-shrink-0" style={{ color: tier.color }} />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* KPI TRACKING */}
        <section className="py-16 border-b border-white/10">
          <div className="container mx-auto px-4 max-w-4xl">
            <div className="rounded-xl bg-[#0d1b35] border border-white/10 p-6 md:p-10">
              <div className="flex flex-col md:flex-row gap-8 items-start">
                <div className="flex-1">
                  <div className="text-[#C8A661] text-sm font-bold uppercase tracking-wider mb-2">Excel KPI Dashboard</div>
                  <h3 className="text-white text-2xl font-black mb-4">Pre-Built Formulas for Every Key Metric</h3>
                  <p className="text-white/60 mb-6 leading-relaxed">Enter your daily numbers — revenue, machine cycles, utility readings — and the Excel workbook automatically calculates all your KPIs. No formula-writing required.</p>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      "Revenue per machine/day", "Utility % of revenue", "Cash variance %", "Turn rate (cycles/machine)", "Supply cost per cycle", "Net operating margin", "WDF revenue percentage", "Machine downtime hours"
                    ].map(kpi => (
                      <div key={kpi} className="flex items-center gap-2 text-sm text-white/70">
                        <TrendingUp className="w-3.5 h-3.5 text-[#C8A661] flex-shrink-0" /> {kpi}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex-shrink-0 rounded-xl bg-[#C8A661]/10 border border-[#C8A661]/30 p-6 text-center">
                  <Download className="w-10 h-10 text-[#C8A661] mx-auto mb-3" />
                  <div className="text-white font-black text-2xl mb-1">$39</div>
                  <div className="text-white/50 text-sm mb-4">one-time purchase</div>
                  <Link href="/vault/operations-checklist">
                    <Button className="bg-[#C8A661] text-[#09152B] font-black gap-2 w-full">
                      Get the Bundle <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                  <div className="text-white/30 text-xs mt-2">Excel + PDF formats included</div>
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
                <blockquote className="text-white/80 italic border-l-2 border-[#C8A661]/50 pl-4 leading-relaxed">
                  "The laundromats I've seen fail operationally weren't failing because of bad locations or bad equipment — they were failing because nobody was tracking the right numbers consistently. A coin variance of 3% sounds small. On a $400,000/year location, that's $12,000 walking out the door annually."
                </blockquote>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16 border-b border-white/10">
          <div className="container mx-auto px-4 max-w-3xl">
            <h2 className="text-3xl font-black text-white text-center mb-10">Operations Questions Answered</h2>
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
            <h2 className="text-2xl font-black text-white text-center mb-8">Complete Your Operator Toolkit</h2>
            <div className="grid md:grid-cols-3 gap-4">
              {[
                { href: "/template-vault", title: "Employee Handbook Template", desc: "HR-compliant policies for your staff", price: "$49" },
                { href: "/template-vault", title: "Equipment Maintenance Log", desc: "Per-machine service history tracker", price: "$29" },
                { href: "/cleanbi-explorer", title: "CLEANBI Location Analysis", desc: "17-factor location intelligence score", price: "Free" },
              ].map(item => (
                <Link key={item.href + item.title} href={item.href}>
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
            <h2 className="text-4xl font-black text-white mb-4">Run a Tighter Operation</h2>
            <p className="text-white/60 mb-8">$39 one-time. Daily, weekly, and monthly checklists + Excel KPI dashboard. Used by 3,100+ laundromat operators.</p>
            <Link href="/vault/operations-checklist">
              <Button size="lg" className="bg-[#C8A661] text-[#09152B] font-black text-xl px-14 py-6 gap-3">
                Get Operations Bundle — $39 <ArrowRight className="w-6 h-6" />
              </Button>
            </Link>
            <p className="text-white/30 text-sm mt-4">30-day money-back guarantee · Excel + PDF formats · Instant download</p>
          </div>
        </section>
      </div>
    </>
  );
}
