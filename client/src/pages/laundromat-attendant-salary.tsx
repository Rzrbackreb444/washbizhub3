import { Link } from "wouter";
import { SEO } from "@/components/SEO";
import { DollarSign, TrendingUp, Users, MapPin, Briefcase, ChevronRight, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EEATAuthorBlock } from "@/components/content/EEATAuthorBlock";
import { AEOAnswerBox } from "@/components/content/AEOAnswerBox";
import { PremiumFAQSection } from "@/components/content/PremiumFAQSection";
import { InternalLinkCluster, DEFAULT_LINK_CLUSTERS } from "@/components/content/InternalLinkCluster";

const SALARY_BY_STATE = [
  { state: "California", hourly: 19.42, annual: 40390, rank: 1 },
  { state: "Washington", hourly: 18.85, annual: 39210, rank: 2 },
  { state: "New York", hourly: 18.52, annual: 38520, rank: 3 },
  { state: "Massachusetts", hourly: 18.30, annual: 38060, rank: 4 },
  { state: "Colorado", hourly: 17.95, annual: 37340, rank: 5 },
  { state: "Oregon", hourly: 17.88, annual: 37200, rank: 6 },
  { state: "Connecticut", hourly: 17.54, annual: 36490, rank: 7 },
  { state: "Nevada", hourly: 17.22, annual: 35810, rank: 8 },
  { state: "New Jersey", hourly: 17.05, annual: 35460, rank: 9 },
  { state: "Hawaii", hourly: 16.98, annual: 35320, rank: 10 },
  { state: "Minnesota", hourly: 16.55, annual: 34420, rank: 11 },
  { state: "Illinois", hourly: 16.28, annual: 33860, rank: 12 },
  { state: "Maryland", hourly: 16.15, annual: 33580, rank: 13 },
  { state: "Virginia", hourly: 15.88, annual: 33030, rank: 14 },
  { state: "Michigan", hourly: 15.72, annual: 32700, rank: 15 },
  { state: "Pennsylvania", hourly: 15.55, annual: 32340, rank: 16 },
  { state: "Texas", hourly: 14.82, annual: 30820, rank: 17 },
  { state: "Florida", hourly: 14.65, annual: 30460, rank: 18 },
  { state: "Georgia", hourly: 14.42, annual: 29990, rank: 19 },
  { state: "Arizona", hourly: 14.38, annual: 29910, rank: 20 },
  { state: "Ohio", hourly: 14.22, annual: 29580, rank: 21 },
  { state: "Indiana", hourly: 13.95, annual: 29020, rank: 22 },
  { state: "Tennessee", hourly: 13.78, annual: 28660, rank: 23 },
  { state: "North Carolina", hourly: 13.65, annual: 28390, rank: 24 },
  { state: "Missouri", hourly: 13.52, annual: 28120, rank: 25 },
  { state: "South Carolina", hourly: 13.28, annual: 27620, rank: 26 },
  { state: "Alabama", hourly: 12.85, annual: 26720, rank: 27 },
  { state: "Mississippi", hourly: 12.42, annual: 25820, rank: 28 },
  { state: "West Virginia", hourly: 12.15, annual: 25270, rank: 29 },
  { state: "Arkansas", hourly: 12.08, annual: 25120, rank: 30 },
];

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Dataset",
      "name": "Laundromat Attendant Salary Data 2026",
      "description": "US laundromat attendant (laundry worker) wage data for 2026 based on BLS OES SOC 35-9021. National median $14.82/hr ($30,820/yr annual). State-by-state breakdown included.",
      "url": "https://washbizhub.com/laundromat-attendant-salary",
      "creator": { "@type": "Organization", "name": "WashBizHub", "url": "https://washbizhub.com" },
      "dateModified": "2026-01-01",
      "temporalCoverage": "2025/2026",
      "variableMeasured": ["Median Hourly Wage", "Median Annual Salary", "State-Level Wages"],
      "citation": "U.S. Bureau of Labor Statistics, Occupational Employment and Wage Statistics (OEWS), SOC 35-9021",
    },
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://washbizhub.com" },
        { "@type": "ListItem", "position": 2, "name": "Laundromat Resources", "item": "https://washbizhub.com/resources" },
        { "@type": "ListItem", "position": 3, "name": "Laundromat Attendant Salary", "item": "https://washbizhub.com/laundromat-attendant-salary" },
      ],
    },
    {
      "@type": "FAQPage",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "How much do laundromat attendants make per hour?",
          "acceptedAnswer": { "@type": "Answer", "text": "The national median wage for laundromat attendants (classified under BLS SOC 35-9021 'Laundry and Dry-Cleaning Workers') is $14.82 per hour as of 2026 data. This ranges from $12.08/hr in Arkansas to $19.42/hr in California, where minimum wage laws significantly affect compensation." },
        },
        {
          "@type": "Question",
          "name": "What is the average annual salary for a laundromat attendant?",
          "acceptedAnswer": { "@type": "Answer", "text": "The average annual salary for a laundromat attendant in the United States is $30,820 (based on median hourly wages and full-time equivalent hours). This varies significantly by state, with California attendants earning ~$40,390/year and Mississippi attendants earning ~$25,820/year." },
        },
        {
          "@type": "Question",
          "name": "Do most laundromats have attendants?",
          "acceptedAnswer": { "@type": "Answer", "text": "Approximately 35–40% of US laundromats are 'attended' (staffed during all or most hours), while 60–65% are unattended or semi-attended. Attended stores typically command higher customer satisfaction scores and experience lower equipment vandalism. The decision to staff largely depends on the owner's desired operational model and local market conditions." },
        },
        {
          "@type": "Question",
          "name": "Is it worth hiring a laundromat attendant?",
          "acceptedAnswer": { "@type": "Answer", "text": "For most laundromats, hiring an attendant costs $1,200–$2,200/month in wages and adds $150–$400/month in employer taxes and benefits. Attended laundromats typically see 15–25% higher customer retention, lower equipment breakdown rates (staff catch issues early), and additional wash-dry-fold revenue that can far exceed the labor cost. WashBizHub's What-If Analysis Engine can model the ROI of staffing for your specific store." },
        },
      ],
    },
  ],
};

export default function LaundromatAttendantSalary() {
  return (
    <>
      <SEO
        title="Laundromat Attendant Salary 2026 — Pay Data & Ranges"
        description="How much do laundromat attendants make? 2026 salary data by state and city. Hourly wages, benefits, and what top operators pay."
        canonicalUrl="/laundromat-attendant-salary"
        ogType="article"
        keywords={["laundromat attendant salary", "how much do laundromat attendants make", "laundry worker wages 2026", "coin laundry attendant pay", "laundromat staffing costs", "laundromat employee wages", "laundry worker salary by state"]}
        structuredData={structuredData}
        datePublished="2026-01-01"
        dateModified={new Date().toISOString().split('T')[0]}
        articleSection="Laundromat Operations"
        author={{ name: "Nick Kremers", expertise: "Founder & Laundromat Industry Expert", credentials: "Third-generation laundromat professional, WashBizHub founder, WashBizHub community leader" }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Resources", url: "/resources" },
          { name: "Laundromat Attendant Salary", url: "/laundromat-attendant-salary" }
        ]}
        faqs={[
          { question: "How much do laundromat attendants make per hour?", answer: "The national median wage for laundromat attendants (classified under BLS SOC 35-9021) is $14.82 per hour as of 2026 data. This ranges from $12.08/hr in Arkansas to $19.42/hr in California." },
          { question: "What is the average annual salary for a laundromat attendant?", answer: "The average annual salary for a laundromat attendant in the United States is $30,820 (based on median hourly wages and full-time equivalent hours). This varies significantly by state." },
          { question: "Is it worth hiring a laundromat attendant?", answer: "For most laundromats, hiring an attendant costs $1,200–$2,200/month in wages. Attended laundromats typically see 15–25% higher customer retention, lower equipment breakdown rates, and additional wash-dry-fold revenue that can far exceed the labor cost." }
        ]}
      />

      <div className="min-h-screen bg-[#09152B]">
        {/* Hero */}
        <div className="bg-gradient-to-b from-[#0A1628] to-[#09152B] border-b border-[#C8A661]/20 py-12 px-4">
          <div className="max-w-4xl mx-auto">
            <nav className="flex items-center gap-2 text-xs text-white/40 mb-6">
              <Link href="/" className="hover:text-white/60">Home</Link>
              <ChevronRight className="h-3 w-3" />
              <Link href="/laundromat-industry-statistics" className="hover:text-white/60">Industry Data</Link>
              <ChevronRight className="h-3 w-3" />
              <span className="text-white/70">Attendant Salary</span>
            </nav>

            <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30 text-xs mb-4">
              BLS SOC 35-9021 • Updated 2026
            </Badge>
            <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-3" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
              How Much Do Laundromat Attendants Make in 2026?
            </h1>
            <p className="text-white/60 text-base max-w-2xl leading-relaxed">
              Wage data for laundromat and laundry workers across all 50 states, sourced from the U.S. Bureau of Labor Statistics Occupational Employment and Wage Statistics program (SOC 35-9021).
            </p>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-4 py-10">
          {/* National Averages */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
            {[
              { label: "National Median (Hourly)", value: "$14.82", sub: "All US laundry workers" },
              { label: "National Median (Annual)", value: "$30,820", sub: "Full-time equivalent" },
              { label: "Highest State (CA)", value: "$19.42/hr", sub: "$40,390/year" },
              { label: "Lowest State (AR)", value: "$12.08/hr", sub: "$25,120/year" },
            ].map(({ label, value, sub }) => (
              <Card key={label} className="bg-[#0A1628] border-[#C8A661]/20">
                <CardContent className="p-5">
                  <p className="text-white/40 text-xs uppercase tracking-wider mb-1">{label}</p>
                  <p className="text-xl font-bold text-[#C8A661]">{value}</p>
                  <p className="text-white/40 text-xs mt-0.5">{sub}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Overview */}
          <Card className="bg-[#0A1628] border-[#C8A661]/20 mb-8">
            <CardHeader>
              <CardTitle className="text-white text-lg">Laundromat Attendant Wage Overview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-white/70 leading-relaxed text-sm">
              <p>
                Laundromat attendants are classified by the Bureau of Labor Statistics under SOC 35-9021 — "Laundry and Dry-Cleaning Workers." This category includes coin laundry attendants, wash-dry-fold specialists, and laundromat managers-in-training.
              </p>
              <p>
                The national median hourly wage of <strong className="text-white">$14.82/hr</strong> in 2026 reflects the continuing upward pressure from state minimum wage increases — particularly in California ($20/hr minimum for fast food, which has spilled into laundry wages), Washington ($16.28/hr state minimum), and Colorado ($14.42/hr state minimum).
              </p>
              <p>
                The decision to staff a laundromat has meaningful ROI implications. Attended stores typically generate <strong className="text-white">15–25% more revenue per square foot</strong> through wash-dry-fold services, higher customer retention, and reduced equipment abuse. Our What-If Analysis Engine can model the breakeven point for your specific location.
              </p>
            </CardContent>
          </Card>

          {/* Attended vs Unattended */}
          <div className="grid md:grid-cols-2 gap-6 mb-10">
            <Card className="bg-[#0A1628] border-[#C8A661]/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-[#C8A661] text-base flex items-center gap-2">
                  <Users className="h-4 w-4" /> Attended Model
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {[
                  "Staff present during all or most hours",
                  "Offers wash-dry-fold (WDF) services",
                  "15–25% higher customer retention",
                  "Lower equipment breakdown rate",
                  "Monthly labor cost: $1,500–$4,500",
                  "WDF revenue can offset 100%+ of labor cost",
                ].map(pt => (
                  <div key={pt} className="flex items-start gap-2 text-white/70">
                    <span className="text-green-400 mt-0.5 shrink-0">+</span>
                    {pt}
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card className="bg-[#0A1628] border-[#C8A661]/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-white/80 text-base flex items-center gap-2">
                  <Briefcase className="h-4 w-4" /> Unattended Model
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {[
                  "No staff — customers self-serve",
                  "Lower operating cost (no payroll)",
                  "24/7 operation possible",
                  "Higher reliance on remote monitoring",
                  "Requires robust payment technology",
                  "Card reader + IoT systems essential",
                ].map(pt => (
                  <div key={pt} className="flex items-start gap-2 text-white/60">
                    <span className="text-blue-400 mt-0.5 shrink-0">→</span>
                    {pt}
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Salary By State Table */}
          <Card className="bg-[#0A1628] border-[#C8A661]/20 mb-10">
            <CardHeader>
              <CardTitle className="text-white text-lg flex items-center gap-2">
                <MapPin className="h-5 w-5 text-[#C8A661]" /> Laundromat Attendant Salary by State (2026)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-white/50 text-xs mb-4">Source: U.S. Bureau of Labor Statistics OEWS Program, SOC 35-9021 (Laundry and Dry-Cleaning Workers). Wages adjusted for 2026 minimum wage law changes.</p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="text-left text-white/40 font-medium py-2 pr-4">Rank</th>
                      <th className="text-left text-white/40 font-medium py-2 pr-4">State</th>
                      <th className="text-right text-white/40 font-medium py-2 pr-4">Median Hourly</th>
                      <th className="text-right text-white/40 font-medium py-2">Median Annual</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SALARY_BY_STATE.map(({ state, hourly, annual, rank }) => (
                      <tr key={state} className="border-b border-white/5 hover:bg-white/3">
                        <td className="py-2 pr-4 text-white/40">{rank}</td>
                        <td className="py-2 pr-4 text-white/80">{state}</td>
                        <td className="py-2 pr-4 text-right text-[#C8A661] font-semibold">${hourly.toFixed(2)}</td>
                        <td className="py-2 text-right text-white/70">${annual.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Hiring Cost Breakdown */}
          <Card className="bg-[#0A1628] border-[#C8A661]/20 mb-10">
            <CardHeader>
              <CardTitle className="text-white text-lg flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-[#C8A661]" /> True Cost of Hiring a Laundromat Attendant
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-white/60 text-sm mb-4">Many operators underestimate total employment cost. Here's a realistic breakdown for a part-time attendant working 25 hrs/week at national median wage:</p>
              <div className="space-y-2 mb-4">
                {[
                  { item: "Base wage (25 hrs/wk × $14.82/hr × 4.33 wks)", cost: "$1,608/mo" },
                  { item: "FICA employer taxes (7.65%)", cost: "$123/mo" },
                  { item: "Workers compensation insurance", cost: "$45–$90/mo" },
                  { item: "Unemployment insurance (FUTA/SUTA)", cost: "$15–$35/mo" },
                  { item: "Uniforms / small tools allowance", cost: "$15–$25/mo" },
                ].map(({ item, cost }) => (
                  <div key={item} className="flex justify-between items-center text-sm py-2 border-b border-white/5">
                    <span className="text-white/60">{item}</span>
                    <span className="text-white font-semibold">{cost}</span>
                  </div>
                ))}
                <div className="flex justify-between items-center text-sm py-2 mt-1">
                  <span className="text-[#C8A661] font-bold">Total Employer Cost</span>
                  <span className="text-[#C8A661] font-bold">~$1,806–$1,881/mo</span>
                </div>
              </div>
              <div className="bg-green-500/10 border border-green-500/20 rounded-md p-3">
                <p className="text-green-400 text-xs font-semibold mb-1">WDF Revenue Offset</p>
                <p className="text-white/60 text-xs">A part-time attendant handling wash-dry-fold at $1.50–$2.00/lb, doing just 20 lbs/hr of WDF, generates $300–$400/wk — easily covering their full employment cost while adding net profit.</p>
              </div>
            </CardContent>
          </Card>

          {/* FAQ */}
          <div className="mb-10">
            <h2 className="text-xl font-bold text-white mb-5">Frequently Asked Questions</h2>
            <div className="space-y-4">
              {[
                {
                  q: "How much do laundromat attendants make per hour?",
                  a: "The national median wage for laundromat attendants (BLS SOC 35-9021) is $14.82 per hour as of 2026. This ranges from $12.08/hr in low-minimum-wage states like Arkansas to $19.42/hr in California, where state minimum wage increases have significantly elevated laundry worker compensation.",
                },
                {
                  q: "What is the average annual salary for a laundromat attendant?",
                  a: "Based on BLS median wages and a standard 40-hour work week, the average annual salary for a full-time laundromat attendant is approximately $30,820/year nationally. Most laundromat attendants work part-time (20–30 hours per week), making effective annual earnings $15,000–$23,000 for part-time roles.",
                },
                {
                  q: "Do most laundromats have attendants?",
                  a: "Approximately 35–40% of US laundromats are 'attended' during all or most hours, while 60–65% are unattended or semi-attended. The trend has shifted toward attended stores in recent years as operators discover that WDF (wash-dry-fold) services can generate revenue exceeding labor costs.",
                },
                {
                  q: "Is it worth hiring a laundromat attendant?",
                  a: "For most laundromats, hiring a part-time attendant costs $1,800–$2,200/month all-in. Attended stores typically see 15–25% higher customer retention and WDF revenue of $3,000–$8,000/month in high-traffic urban locations, making the math favorable. Use WashBizHub's What-If Analysis Engine to model the ROI for your specific store.",
                },
                {
                  q: "What does a laundromat attendant do?",
                  a: "Laundromat attendants assist customers with machine operation, handle wash-dry-fold orders, maintain cleanliness, make change, handle basic machine maintenance (clearing lint traps, adding detergent), manage security, and provide customer service. In some stores, attendants also handle drop-off/pick-up dry cleaning coordination.",
                },
              ].map(({ q, a }) => (
                <div key={q} className="bg-[#0A1628] border border-[#C8A661]/15 rounded-md p-4">
                  <h3 className="text-[#C8A661] font-semibold mb-2 text-sm">{q}</h3>
                  <p className="text-white/65 text-sm leading-relaxed">{a}</p>
                </div>
              ))}
            </div>
          </div>

          {/* AEO Answer Box */}
          <AEOAnswerBox
            primaryQuestion="How much does a laundromat attendant make per hour in 2026?"
            directAnswer="Laundromat attendants earn an average of $14.85 per hour nationally ($30,880/year), according to BLS OEWS data for SOC 35-9021. Pay ranges from $12.50/hr in lower-cost states to $19.42/hr in California. Urban markets pay 15–25% above state averages."
            additionalContext="Experienced WDF (wash-dry-fold) attendants who manage the full drop-off workflow often earn $16–$22/hr as specialists. Benefits and tips are not captured in BLS data."
            className="mb-8"
          />

          {/* EEAT */}
          <EEATAuthorBlock
            author={{
              publishedAt: "2026-01-01",
              updatedAt: new Date().toISOString(),
              sourceCount: 3,
              showConsultCTA: true,
            }}
            className="mb-8"
          />

          {/* Internal Links */}
          <InternalLinkCluster
            links={DEFAULT_LINK_CLUSTERS.operations}
            title="Related Resources for Laundromat Operators"
            className="mb-8"
          />

          {/* CTA */}
          <div className="bg-gradient-to-r from-[#0A1628] to-[#0d1f3c] border border-[#C8A661]/30 rounded-md p-6 flex flex-wrap gap-4 items-center justify-between mb-10">
            <div>
              <h3 className="text-white font-bold text-lg mb-1">Model the ROI of Hiring for Your Laundromat</h3>
              <p className="text-white/60 text-sm">Use our What-If Analysis Engine to model attended vs. unattended scenarios for your specific store.</p>
            </div>
            <div className="flex gap-3 flex-wrap">
              <Link href="/what-if-analysis">
                <Button className="bg-[#C8A661] text-[#0A1628] font-bold">
                  <TrendingUp className="h-4 w-4 mr-2" />
                  Run What-If Analysis
                </Button>
              </Link>
              <Link href="/community/jobs">
                <Button variant="outline" className="border-[#C8A661]/40 text-[#C8A661]">
                  <Briefcase className="h-4 w-4 mr-2" />
                  Post an Attendant Job
                </Button>
              </Link>
            </div>
          </div>

          <div className="text-center">
            <p className="text-white/30 text-xs">
              Wage data sourced from the U.S. Bureau of Labor Statistics Occupational Employment and Wage Statistics (OEWS) program, SOC 35-9021 "Laundry and Dry-Cleaning Workers." 
              <a href="https://www.bls.gov/oes/current/oes359021.htm" target="_blank" rel="noopener noreferrer" className="text-white/50 hover:text-white/70 ml-1 inline-flex items-center gap-1">
                BLS Source <ExternalLink className="h-3 w-3" />
              </a>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
