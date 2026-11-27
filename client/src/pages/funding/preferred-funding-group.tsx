import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle, CreditCard, Clock, Shield, Mail, ArrowRight, Star, Banknote, FileText, DollarSign, Loader2, ShieldCheck, Lock, AlertTriangle } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { Link } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { markLeadCaptured, getClientId } from '@/lib/analytics';

const APPLY_URL = "https://preferredfundinggroup.wufoo.com/forms/m13ntdpn1knxetg/";

// Wufoo URL prefill: values are passed after `/def/` so the applicant lands on
// the partner form with their details already filled in (less drop-off, cleaner
// data for the partner). Field IDs map to the live form:
// Field3=First, Field4=Last, Field6=Phone, Field7=Email.
function buildApplyUrl(name: string, email: string, phone: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] || "";
  const last = parts.slice(1).join(" ");
  const params = new URLSearchParams();
  if (first) params.set("Field3", first);
  if (last) params.set("Field4", last);
  if (phone.trim()) params.set("Field6", phone.trim());
  if (email.trim()) params.set("Field7", email.trim());
  const qs = params.toString();
  return qs ? `${APPLY_URL}def/${qs}` : APPLY_URL;
}

const TERM_LOAN_FEATURES = [
  "No minimum time in business",
  "Fixed monthly payment",
  "No upfront fees or down payment",
  "Full liquidity immediately",
  "Funding in 7-15 business days",
  "No assets or collateral required",
  "No prepayment penalty"
];

const CREDIT_CARD_FEATURES = [
  "No minimum time in business",
  "Stated income",
  "No upfront fees",
  "Reports only to business credit bureaus",
  "Build business credit while you fund"
];

const AMOUNT_OPTIONS = [
  { value: "50k-100k", label: "$50K – $100K" },
  { value: "100k-250k", label: "$100K – $250K" },
  { value: "250k-500k", label: "$250K – $500K" },
  { value: "unsure", label: "Not sure yet" },
];

const CREDIT_OPTIONS = [
  { value: "740+", label: "740+ (Excellent)" },
  { value: "700-739", label: "700 – 739 (Strong)" },
  { value: "680-699", label: "680 – 699 (Qualifies)" },
  { value: "below-680", label: "Below 680 (Building)" },
];

const TIMELINE_OPTIONS = [
  { value: "now", label: "Ready now (0 – 30 days)" },
  { value: "1-3mo", label: "1 – 3 months" },
  { value: "exploring", label: "Just exploring" },
];

function trackApplyClick(creditBand: string, amount: string) {
  fetch("/api/affiliate-click", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      partnerId: "preferred-funding-group",
      partnerName: "Preferred Funding Group",
      creditScore: creditBand || "unknown",
      loanAmount: amount || "unknown",
      loanPurpose: "laundromat-startup",
    }),
  }).catch(() => { /* tracking is best-effort */ });
}

function PreQualGate() {
  const { toast } = useToast();
  const [amount, setAmount] = useState("");
  const [credit, setCredit] = useState("");
  const [timeline, setTimeline] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const belowThreshold = credit === "below-680";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast({ title: "Enter your name and email to check eligibility", variant: "destructive" });
      return;
    }
    if (!amount || !credit || !timeline) {
      toast({ title: "Answer all three questions so we can check your fit", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          source: "preferred-funding-group",
          clientId: getClientId(),
          data: {
            partner: "preferred-funding-group",
            fundingAmount: amount,
            creditBand: credit,
            timeline,
            product: "unsecured-startup-capital",
          },
        }),
      });
      markLeadCaptured(email.trim());
    } catch {
      // capture is best-effort — never block the applicant from continuing
    } finally {
      setSubmitting(false);
      setSubmitted(true);
    }
  }

  return (
    <Card id="prequalify" className="border-2 border-[#C8A661] scroll-mt-24" data-testid="card-prequal">
      <CardHeader>
        <Badge className="bg-[#C8A661]/20 text-[#C8A661] w-fit mb-1">
          <ShieldCheck className="w-3 h-3 mr-1" />
          Free Pre-Qualification
        </Badge>
        <CardTitle className="text-2xl">See if you pre-qualify — 30 seconds</CardTitle>
        <CardDescription className="flex items-center gap-2 text-sm">
          <Lock className="w-4 h-4 text-green-600" />
          Soft questions only. Checking your fit does <strong>not</strong> affect your credit score.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!submitted ? (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>How much do you need?</Label>
                <Select value={amount} onValueChange={setAmount}>
                  <SelectTrigger data-testid="select-amount"><SelectValue placeholder="Select amount" /></SelectTrigger>
                  <SelectContent>
                    {AMOUNT_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Your credit score</Label>
                <Select value={credit} onValueChange={setCredit}>
                  <SelectTrigger data-testid="select-credit"><SelectValue placeholder="Select range" /></SelectTrigger>
                  <SelectContent>
                    {CREDIT_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>When do you need it?</Label>
                <Select value={timeline} onValueChange={setTimeline}>
                  <SelectTrigger data-testid="select-timeline"><SelectValue placeholder="Select timeline" /></SelectTrigger>
                  <SelectContent>
                    {TIMELINE_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Full name</Label>
                <Input value={name} onChange={e => setName(e.target.value)} placeholder="Your name" data-testid="input-name" />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@email.com" data-testid="input-email" />
              </div>
              <div className="space-y-2">
                <Label>Phone <span className="text-muted-foreground font-normal">(optional)</span></Label>
                <Input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="(555) 555-5555" data-testid="input-phone" />
              </div>
            </div>
            <Button type="submit" size="lg" className="bg-[#C8A661] text-white w-full sm:w-auto" disabled={submitting} data-testid="button-check-eligibility">
              {submitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Checking…</> : <>Check My Eligibility<ArrowRight className="ml-2 h-4 w-4" /></>}
            </Button>
            <p className="text-xs text-muted-foreground">
              By submitting you agree to be contacted about your funding application. No spam — your info is never sold.
            </p>
          </form>
        ) : belowThreshold ? (
          <div className="space-y-4" data-testid="result-below-threshold">
            <div className="flex items-start gap-3 bg-amber-500/10 p-4 rounded-lg">
              <AlertTriangle className="h-6 w-6 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-amber-700 dark:text-amber-500">The term-loan path needs 680+ across all three bureaus</div>
                <p className="text-sm text-muted-foreground mt-1">
                  We'd rather be straight with you than waste your time. You can still apply — the team reviews every file
                  personally and can suggest a credit-building path or the 0% business-credit-card route. We've saved your
                  details and Nick can reach out to map a plan.
                </p>
              </div>
            </div>
            <a href={buildApplyUrl(name, email, phone)} target="_blank" rel="noopener noreferrer" onClick={() => trackApplyClick(credit, amount)}>
              <Button size="lg" className="bg-[#C8A661] text-white" data-testid="button-apply-below">
                Apply Anyway / Explore Options
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </a>
          </div>
        ) : (
          <div className="space-y-5" data-testid="result-qualified">
            <div className="flex items-start gap-3 bg-green-500/10 p-4 rounded-lg">
              <CheckCircle className="h-6 w-6 text-green-600 flex-shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-green-700 dark:text-green-500">You're a strong fit. Let's get you funded.</div>
                <p className="text-sm text-muted-foreground mt-1">
                  Your details are saved. The next step is the secure application — it takes about 10 minutes and there are
                  no upfront fees. Funding typically lands in 7–15 business days.
                </p>
              </div>
            </div>
            <div className="grid sm:grid-cols-3 gap-3 text-sm">
              <div className="flex items-center gap-2"><span className="h-6 w-6 rounded-full bg-[#C8A661] text-white flex items-center justify-center text-xs font-bold flex-shrink-0">1</span>Submit secure application</div>
              <div className="flex items-center gap-2"><span className="h-6 w-6 rounded-full bg-[#C8A661] text-white flex items-center justify-center text-xs font-bold flex-shrink-0">2</span>Team reviews your file</div>
              <div className="flex items-center gap-2"><span className="h-6 w-6 rounded-full bg-[#C8A661] text-white flex items-center justify-center text-xs font-bold flex-shrink-0">3</span>Funds in 7–15 days</div>
            </div>
            <a href={buildApplyUrl(name, email, phone)} target="_blank" rel="noopener noreferrer" onClick={() => trackApplyClick(credit, amount)}>
              <Button size="lg" className="bg-[#C8A661] text-white" data-testid="button-apply-qualified">
                Start Secure Application
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </a>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function PreferredFundingGroup() {
  return (
    <>
      <SEO
        title="Preferred Funding Group — Up to $500K"
        description="Fund your laundromat startup with personal credit. Up to $500K via 5–7 year term loans at 9–15% plus 0% business credit cards. No collateral required."
        canonicalUrl="/funding/preferred-funding-group"
        keywords={[
          "personal credit laundromat loan",
          "laundromat startup funding",
          "no collateral business loan",
          "0% business credit card",
          "term loan laundromat",
          "first-time laundromat owner financing",
          "laundromat credit card funding",
          "laundromat startup capital",
          "personal credit business loan",
          "5 year laundromat loan"
        ]}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Funding", url: "/startup-funding" },
          { name: "Preferred Funding Group", url: "/funding/preferred-funding-group" }
        ]}
        faqs={[
          {
            question: "What credit score do I need to qualify for Preferred Funding Group?",
            answer: "For term loans, you need a minimum 680 credit score on all 3 bureaus. For business credit cards, a 700+ credit score is required. Both options use personal credit to qualify."
          },
          {
            question: "How much funding can I get for my laundromat startup?",
            answer: "Preferred Funding Group offers up to $500,000 through their term loan program. The exact amount depends on your credit strength, income history, and 2 years of tax returns showing $50K+ income."
          },
          {
            question: "What are the term lengths for laundromat loans?",
            answer: "Preferred Funding Group offers 5 or 7 year term loans with fixed monthly payments. Rates range from 9-15% based on your credit profile, with no prepayment penalties."
          },
          {
            question: "Is collateral required for a laundromat startup loan?",
            answer: "No. Preferred Funding Group requires no assets or collateral for their term loans or business credit card programs. Approval is based on your personal credit and income."
          },
          {
            question: "How long does the approval and funding process take?",
            answer: "Funding typically takes 7-15 business days. There are no upfront fees or down payment requirements, and you receive full liquidity immediately upon approval."
          }
        ]}
        structuredData={{
          "@context": "https://schema.org",
          "@type": "FinancialService",
          "name": "Preferred Funding Group - Laundromat Financing",
          "description": "Personal credit-based laundromat funding up to $500,000 with 5-7 year term loans and 0% business credit cards. No collateral required.",
          "provider": { "@type": "Organization", "name": "Preferred Funding Group" },
          "areaServed": "United States",
          "serviceType": "Business Loan"
        }}
      />

      <div className="min-h-screen bg-background">
        <div className="bg-gradient-to-r from-[#1e3a5f] via-[#1e3a5f]/90 to-[#1e3a5f] text-white py-16 border-b border-[#1e3a5f]">
          <div className="max-w-4xl mx-auto px-6">
            <Link href="/startup-funding" className="text-[#C8A661] hover:underline text-sm mb-4 inline-block">
              ← Back to Funding Options
            </Link>
            <div className="flex items-center gap-3 mb-4">
              <div className="h-14 w-14 rounded-lg bg-[#C8A661]/20 flex items-center justify-center">
                <CreditCard className="h-7 w-7 text-[#C8A661]" />
              </div>
              <div>
                <Badge className="bg-[#C8A661]/30 text-[#C8A661] mb-2">
                  <Star className="w-3 h-3 mr-1" />
                  Personal Credit Path
                </Badge>
                <h1 className="text-4xl md:text-5xl font-bold">Unsecured Startup Capital</h1>
              </div>
            </div>
            <p className="text-xl text-[#C8A661] mb-3">
              $50K–$500K to launch your laundromat — funded on your personal credit, no collateral required.
            </p>
            <p className="text-white/70 mb-6 max-w-2xl">
              Vetted by Nick Kremers, 3rd-generation laundromat operator. The same financing path real owners use to get
              into the business — not a generic loan-broker lead form.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <a href="#prequalify">
                <Button className="bg-[#C8A661] text-white" size="lg" data-testid="button-prequalify-hero">
                  See If I Pre-Qualify
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </a>
              <span className="text-sm text-white/60 flex items-center gap-2">
                <Lock className="w-4 h-4" /> Won't affect your credit score
              </span>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-6 py-16 space-y-16">
          <div className="grid md:grid-cols-3 gap-6">
            <Card className="text-center">
              <CardContent className="pt-6">
                <DollarSign className="h-10 w-10 text-[#C8A661] mx-auto mb-3" />
                <div className="text-3xl font-bold text-[#C8A661]">$500K</div>
                <div className="text-sm text-muted-foreground">Maximum Funding</div>
              </CardContent>
            </Card>
            <Card className="text-center">
              <CardContent className="pt-6">
                <Clock className="h-10 w-10 text-[#C8A661] mx-auto mb-3" />
                <div className="text-3xl font-bold">7-15 Days</div>
                <div className="text-sm text-muted-foreground">Funding Timeline</div>
              </CardContent>
            </Card>
            <Card className="text-center">
              <CardContent className="pt-6">
                <Shield className="h-10 w-10 text-[#C8A661] mx-auto mb-3" />
                <div className="text-3xl font-bold">No Collateral</div>
                <div className="text-sm text-muted-foreground">Required</div>
              </CardContent>
            </Card>
          </div>

          <PreQualGate />

          <div>
            <h2 className="text-3xl font-bold mb-4">About Preferred Funding Group</h2>
            <p className="text-muted-foreground mb-6 max-w-3xl">
              Preferred Funding Group specializes in helping first-time laundromat owners access capital through personal credit. 
              They work directly with The Laundromat Financial Group to provide tailored funding solutions for entrepreneurs 
              entering the laundromat industry. With their streamlined process, you can get approved and funded quickly 
              without the red tape of traditional bank loans.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <Card className="border-2 border-[#C8A661]" data-testid="card-term-loans">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-lg bg-[#C8A661]/10 flex items-center justify-center">
                    <Banknote className="h-6 w-6 text-[#C8A661]" />
                  </div>
                  <div>
                    <CardTitle>5 or 7 Year Term Loans</CardTitle>
                    <CardDescription>Long-term financing for serious capital needs</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold text-[#C8A661]">Up to $500,000</span>
                </div>
                <div className="text-lg">
                  <span className="font-semibold">Rates:</span> 9-15% based on credit strength
                </div>

                <div className="space-y-3">
                  <div className="font-semibold">Features:</div>
                  {TERM_LOAN_FEATURES.map((feature, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                      <span className="text-sm">{feature}</span>
                    </div>
                  ))}
                </div>

                <div className="bg-muted/50 p-4 rounded-lg">
                  <div className="font-semibold mb-2">Requirements:</div>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>680+ credit score on all 3 bureaus</li>
                    <li>2 years tax returns showing $50K+ income</li>
                  </ul>
                </div>

                <div className="bg-blue-500/10 p-4 rounded-lg">
                  <div className="font-semibold mb-2 text-blue-600">Best Used For:</div>
                  <ul className="text-sm space-y-1">
                    <li>Equipment purchases ($50K-$150K)</li>
                    <li>Build-out and renovation costs</li>
                    <li>Working capital for first 6 months</li>
                    <li>Complete laundromat startup package</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card data-testid="card-credit-cards">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-lg bg-green-500/10 flex items-center justify-center">
                    <CreditCard className="h-6 w-6 text-green-600" />
                  </div>
                  <div>
                    <CardTitle>Business Credit Card Program</CardTitle>
                    <CardDescription>Build credit while funding your startup</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold text-green-600">0% Interest</span>
                  <span className="text-muted-foreground">for 6-12 months</span>
                </div>

                <div className="space-y-3">
                  <div className="font-semibold">Features:</div>
                  {CREDIT_CARD_FEATURES.map((feature, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                      <span className="text-sm">{feature}</span>
                    </div>
                  ))}
                </div>

                <div className="bg-muted/50 p-4 rounded-lg">
                  <div className="font-semibold mb-2">Requirements:</div>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>700+ credit score</li>
                    <li>Established business entity (LLC)</li>
                  </ul>
                </div>

                <div className="bg-green-500/10 p-4 rounded-lg">
                  <div className="font-semibold mb-2 text-green-600">Best Used For:</div>
                  <ul className="text-sm space-y-1">
                    <li>Initial inventory and supplies</li>
                    <li>Marketing and signage</li>
                    <li>Smaller equipment purchases</li>
                    <li>Emergency operational expenses</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-muted/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                What You'll Need to Apply
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <div className="font-semibold mb-3">Required Documents:</div>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      Valid driver's license or passport
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      Social Security number
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      2 years personal tax returns
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      6 months bank statements
                    </li>
                  </ul>
                </div>
                <div>
                  <div className="font-semibold mb-3">Helpful to Have:</div>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-muted-foreground" />
                      Business plan or projections
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-muted-foreground" />
                      Property lease or purchase agreement
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-muted-foreground" />
                      Equipment quotes from vendors
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-muted-foreground" />
                      LLC or business entity documentation
                    </li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-[#C8A661]">
            <CardHeader>
              <CardTitle>Contact The Laundromat Financial Group</CardTitle>
              <CardDescription>Direct support for your funding application</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-6">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-[#C8A661]/10 flex items-center justify-center">
                    <Mail className="h-5 w-5 text-[#C8A661]" />
                  </div>
                  <div>
                    <div className="font-semibold">Nick Kremers</div>
                    <a href="mailto:info@washbizhub.com" className="text-[#C8A661] hover:underline">info@washbizhub.com</a>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-[#C8A661]/10 flex items-center justify-center">
                    <Mail className="h-5 w-5 text-[#C8A661]" />
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Email</div>
                    <a href="mailto:thelaundromater@gmail.com" className="text-[#C8A661] hover:underline">thelaundromater@gmail.com</a>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="bg-gradient-to-r from-[#1e3a5f] to-[#1e3a5f]/90 text-white rounded-lg p-12 text-center">
            <h2 className="text-3xl font-bold mb-4">Ready to Fund Your Laundromat?</h2>
            <p className="mb-8 text-lg max-w-2xl mx-auto">
              Check your fit in 30 seconds, then apply. Up to $500,000 available with no collateral required.
            </p>
            <a href="#prequalify">
              <Button className="bg-[#C8A661] text-white" size="lg" data-testid="button-prequalify-cta">
                See If I Pre-Qualify
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </a>
            <p className="mt-4 text-sm text-white/70">
              Free. No obligation. Won't affect your credit score.
            </p>
          </div>

          <div className="text-center">
            <Link href="/startup-funding">
              <Button variant="outline" data-testid="button-back-to-options">
                ← Compare All Funding Options
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
