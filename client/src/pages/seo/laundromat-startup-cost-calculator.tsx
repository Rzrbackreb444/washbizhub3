import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Link } from "wouter";
import {
  Calculator, DollarSign, Building2, MapPin, Wrench,
  TrendingUp, CheckCircle2, ArrowRight, Star, Users, Shield,
  Banknote, FileText, Zap
} from "lucide-react";
import { Helmet } from "react-helmet-async";
import ExitIntentModal from "@/components/ExitIntentModal";
import { trackPartnerClick } from "@/lib/track-click";

const AADVANTAGE_LINK = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

const COST_TIERS: Record<string, { label: string; multiplier: number }> = {
  low: { label: "Low Cost (Midwest, South)", multiplier: 0.85 },
  medium: { label: "Average Cost (Southeast, Mountain West)", multiplier: 1.0 },
  high: { label: "High Cost (Northeast, West Coast)", multiplier: 1.25 },
  very_high: { label: "Very High Cost (NYC, SF, LA)", multiplier: 1.55 },
};

const STORE_SIZES: Record<string, { label: string; sqft: number; machines: number; lease: [number, number]; buildout: [number, number]; equipment: [number, number]; plumbing: [number, number]; payment: [number, number]; permits: [number, number]; signage: [number, number]; working: [number, number] }> = {
  small: {
    label: "Small (1,500 sq ft)",
    sqft: 1500,
    machines: 18,
    lease: [6000, 11000],
    buildout: [35000, 65000],
    equipment: [100000, 165000],
    plumbing: [18000, 35000],
    payment: [5000, 10000],
    permits: [1500, 4000],
    signage: [2000, 5000],
    working: [10000, 20000],
  },
  medium: {
    label: "Medium (3,000 sq ft)",
    sqft: 3000,
    machines: 32,
    lease: [12000, 22000],
    buildout: [65000, 130000],
    equipment: [200000, 350000],
    plumbing: [35000, 60000],
    payment: [10000, 18000],
    permits: [3000, 7000],
    signage: [3000, 8000],
    working: [15000, 30000],
  },
  large: {
    label: "Large (5,000+ sq ft)",
    sqft: 5000,
    machines: 50,
    lease: [20000, 36000],
    buildout: [130000, 220000],
    equipment: [350000, 570000],
    plumbing: [60000, 95000],
    payment: [18000, 25000],
    permits: [5000, 12000],
    signage: [5000, 12000],
    working: [20000, 40000],
  },
};

const CITY_OPTIONS = [
  { value: "houston", label: "Houston, TX", tier: "low" },
  { value: "chicago", label: "Chicago, IL", tier: "high" },
  { value: "los-angeles", label: "Los Angeles, CA", tier: "very_high" },
  { value: "dallas", label: "Dallas, TX", tier: "medium" },
  { value: "atlanta", label: "Atlanta, GA", tier: "medium" },
  { value: "miami", label: "Miami, FL", tier: "high" },
  { value: "phoenix", label: "Phoenix, AZ", tier: "medium" },
  { value: "philadelphia", label: "Philadelphia, PA", tier: "high" },
  { value: "denver", label: "Denver, CO", tier: "medium" },
  { value: "seattle", label: "Seattle, WA", tier: "high" },
  { value: "detroit", label: "Detroit, MI", tier: "low" },
  { value: "nashville", label: "Nashville, TN", tier: "medium" },
  { value: "las-vegas", label: "Las Vegas, NV", tier: "medium" },
  { value: "san-diego", label: "San Diego, CA", tier: "high" },
  { value: "minneapolis", label: "Minneapolis, MN", tier: "medium" },
  { value: "austin", label: "Austin, TX", tier: "medium" },
  { value: "tampa", label: "Tampa, FL", tier: "medium" },
  { value: "portland", label: "Portland, OR", tier: "high" },
  { value: "new-york", label: "New York, NY", tier: "very_high" },
  { value: "san-francisco", label: "San Francisco, CA", tier: "very_high" },
  { value: "washington-dc", label: "Washington, DC", tier: "very_high" },
  { value: "new-orleans", label: "New Orleans, LA", tier: "low" },
  { value: "orlando", label: "Orlando, FL", tier: "medium" },
  { value: "pittsburgh", label: "Pittsburgh, PA", tier: "medium" },
  { value: "salt-lake-city", label: "Salt Lake City, UT", tier: "medium" },
  { value: "san-jose", label: "San Jose, CA", tier: "very_high" },
  { value: "boise", label: "Boise, ID", tier: "low" },
  { value: "omaha", label: "Omaha, NE", tier: "low" },
  { value: "other-low", label: "Other City (Low Cost Area)", tier: "low" },
  { value: "other-medium", label: "Other City (Average Cost Area)", tier: "medium" },
  { value: "other-high", label: "Other City (High Cost Area)", tier: "high" },
];

function formatCurrency(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

const FAQ_ITEMS = [
  {
    q: "How much does it cost to open a laundromat in 2026?",
    a: "The total cost to open a laundromat in 2026 ranges from $180,000 to $1,000,000+ depending on location, store size, and equipment choices. A typical 3,000 sq ft store with new Dexter equipment costs between $350,000 and $620,000. The three largest cost components are equipment (40-50%), build-out/renovation (20-25%), and lease deposits (5-8%)."
  },
  {
    q: "What is the biggest startup cost for a laundromat?",
    a: "Commercial laundry equipment is the single largest startup cost, typically accounting for 40-50% of total investment. A medium-sized store needs $200,000-$350,000 in washers and dryers. Working with a factory-direct distributor like AAdvantage Laundry Systems can save 10-20% versus retail equipment pricing."
  },
  {
    q: "Can I start a laundromat with $100,000?",
    a: "While $100,000 cash may not cover the full startup cost, it can serve as a strong down payment. SBA loans typically require 10-20% down, meaning $100,000 could leverage $500,000-$1,000,000 in total financing. Many successful laundromat owners start with $50,000-$150,000 in personal capital combined with SBA or equipment financing."
  },
  {
    q: "How long does it take to break even on a laundromat?",
    a: "Most laundromats reach break-even within 12-18 months of opening and achieve full investment payback in 3-5 years. Factors that accelerate payback include choosing high-renter neighborhoods, implementing card/app payment systems, and adding profitable services like wash-dry-fold."
  },
  {
    q: "Are laundromats profitable in 2026?",
    a: "Yes, laundromats remain one of the most profitable small business investments with average ROIs of 20-35% annually. The $7.1 billion U.S. coin laundry industry benefits from recession-resistant demand, low labor requirements, and predictable cash flow. Well-located stores with modern equipment typically generate $15,000-$45,000+ in monthly revenue."
  },
  {
    q: "What equipment do I need to start a laundromat?",
    a: "A typical 3,000 sq ft laundromat needs 8-10 front-load washers (20-30 lb), 2-4 large-capacity washers (40-60 lb), 10-12 stack dryers, a change machine or card payment system, folding tables, seating, and a water heater. Dexter Laundry equipment is the industry standard, offering DexterLive remote monitoring and high G-force extraction."
  },
];

export default function LaundromatStartupCostCalculator() {
  const [city, setCity] = useState("");
  const [storeSize, setStoreSize] = useState("medium");
  const [newEquipment, setNewEquipment] = useState(true);
  const [wdfService, setWdfService] = useState(false);
  const [calculated, setCalculated] = useState(false);

  const cityTier = useMemo(() => {
    const found = CITY_OPTIONS.find(c => c.value === city);
    return found ? found.tier : "medium";
  }, [city]);

  const results = useMemo(() => {
    const size = STORE_SIZES[storeSize];
    const tier = COST_TIERS[cityTier];
    const m = tier.multiplier;
    const equipMultiplier = newEquipment ? 1.0 : 0.55;

    const categories = [
      { name: "Lease (First/Last/Deposit)", low: Math.round(size.lease[0] * m), high: Math.round(size.lease[1] * m) },
      { name: "Build-out & Renovation", low: Math.round(size.buildout[0] * m), high: Math.round(size.buildout[1] * m) },
      { name: "Equipment (Dexter)", low: Math.round(size.equipment[0] * m * equipMultiplier), high: Math.round(size.equipment[1] * m * equipMultiplier) },
      { name: "Plumbing & Electrical", low: Math.round(size.plumbing[0] * m), high: Math.round(size.plumbing[1] * m) },
      { name: "Payment Systems", low: size.payment[0], high: size.payment[1] },
      { name: "Permits & Licenses", low: Math.round(size.permits[0] * m), high: Math.round(size.permits[1] * m) },
      { name: "Signage & Marketing", low: size.signage[0], high: size.signage[1] },
      { name: "Working Capital (3 months)", low: Math.round(size.working[0] * m), high: Math.round(size.working[1] * m) },
    ];

    if (wdfService) {
      categories.push({ name: "WDF Setup (Tables, POS, Supplies)", low: 5000, high: 15000 });
    }

    const totalLow = categories.reduce((s, c) => s + c.low, 0);
    const totalHigh = categories.reduce((s, c) => s + c.high, 0);

    const monthlyRevLow = Math.round(size.sqft * (wdfService ? 6.5 : 5) * m * 0.9);
    const monthlyRevHigh = Math.round(size.sqft * (wdfService ? 9 : 7.5) * m * 1.05);
    const monthlyExpenses = Math.round((monthlyRevLow + monthlyRevHigh) / 2 * 0.55);
    const monthlyProfit = Math.round((monthlyRevLow + monthlyRevHigh) / 2 - monthlyExpenses);
    const annualProfit = monthlyProfit * 12;
    const midInvestment = (totalLow + totalHigh) / 2;
    const roi = Math.round((annualProfit / midInvestment) * 100);
    const paybackYears = Math.round((midInvestment / annualProfit) * 10) / 10;

    return { categories, totalLow, totalHigh, monthlyRevLow, monthlyRevHigh, monthlyProfit, annualProfit, roi, paybackYears };
  }, [storeSize, cityTier, newEquipment, wdfService]);

  const cityLabel = CITY_OPTIONS.find(c => c.value === city)?.label || "Your City";

  return (
    <>
      <Helmet>
        <title>Laundromat Startup Cost Calculator (2026) | How Much to Open a Laundromat</title>
        <meta name="description" content="Free laundromat startup cost calculator for 2026. Calculate exact costs for equipment, build-out, permits, and more by city and store size. Get a custom estimate in 60 seconds." />
        <meta property="og:title" content="Laundromat Startup Cost Calculator (2026) — WashBizHub" />
        <meta property="og:description" content="Calculate exactly how much it costs to open a laundromat in your city. Free interactive tool with equipment, build-out, and financing estimates." />
        <meta property="og:type" content="website" />
        <link rel="canonical" href="https://washbizhub.com/laundromat-startup-cost-calculator" />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          "name": "Laundromat Startup Cost Calculator",
          "url": "https://washbizhub.com/laundromat-startup-cost-calculator",
          "applicationCategory": "BusinessApplication",
          "operatingSystem": "Web",
          "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
          "author": { "@type": "Person", "name": "Nick Kremers", "jobTitle": "Third-Generation Laundromat Professional" },
          "publisher": { "@type": "Organization", "name": "WashBizHub", "url": "https://washbizhub.com" },
          "description": "Free interactive calculator to estimate laundromat startup costs by city and store size."
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "mainEntity": FAQ_ITEMS.map(f => ({
            "@type": "Question",
            "name": f.q,
            "acceptedAnswer": { "@type": "Answer", "text": f.a }
          }))
        })}</script>
      </Helmet>

      <div className="min-h-screen bg-[#09152B]">
        <div className="bg-gradient-to-b from-[#0d1b36] to-[#09152B] border-b border-white/5">
          <div className="max-w-5xl mx-auto px-4 py-12 sm:py-16 text-center">
            <Badge variant="outline" className="border-[#C8A661]/30 text-[#C8A661] mb-4" data-testid="badge-calculator-type">
              <Calculator className="w-3 h-3 mr-1" /> Free Interactive Tool
            </Badge>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4" data-testid="text-page-title">
              Laundromat Startup Cost Calculator
            </h1>
            <p className="text-white/60 text-lg max-w-2xl mx-auto mb-6">
              Calculate exactly how much it costs to open a laundromat in your city.
              Get a detailed cost breakdown in 60 seconds — completely free.
            </p>
            <div className="flex items-center justify-center gap-4 flex-wrap text-xs text-white/40">
              <span className="flex items-center gap-1"><Star className="w-3 h-3 text-[#C8A661]" /> Updated for 2026</span>
              <span className="flex items-center gap-1"><Users className="w-3 h-3" /> Used by 80,000+ community</span>
              <span className="flex items-center gap-1"><Shield className="w-3 h-3" /> No signup required</span>
            </div>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12">
          <div className="grid lg:grid-cols-5 gap-8">
            <div className="lg:col-span-2">
              <Card className="bg-white/[0.03] border-white/10 sticky top-4">
                <CardHeader>
                  <CardTitle className="text-white text-lg flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-[#C8A661]" /> Your Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div>
                    <Label className="text-white/70 text-sm mb-2 block">Select Your City</Label>
                    <Select value={city} onValueChange={(v) => { setCity(v); setCalculated(false); }}>
                      <SelectTrigger className="bg-white/5 border-white/10 text-white" data-testid="select-city">
                        <SelectValue placeholder="Choose a city..." />
                      </SelectTrigger>
                      <SelectContent>
                        {CITY_OPTIONS.map(c => (
                          <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="text-white/70 text-sm mb-2 block">Store Size</Label>
                    <div className="grid grid-cols-3 gap-2">
                      {Object.entries(STORE_SIZES).map(([key, val]) => (
                        <button
                          key={key}
                          onClick={() => { setStoreSize(key); setCalculated(false); }}
                          className={`px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                            storeSize === key
                              ? "bg-[#C8A661] text-[#09152B]"
                              : "bg-white/5 text-white/60 hover:bg-white/10"
                          }`}
                          data-testid={`button-size-${key}`}
                        >
                          {key.charAt(0).toUpperCase() + key.slice(1)}
                          <span className="block text-xs opacity-70 mt-0.5">{val.sqft.toLocaleString()} sq ft</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <Label className="text-white/70 text-sm mb-2 block">Equipment</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => { setNewEquipment(true); setCalculated(false); }}
                        className={`px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                          newEquipment ? "bg-[#C8A661] text-[#09152B]" : "bg-white/5 text-white/60 hover:bg-white/10"
                        }`}
                        data-testid="button-new-equipment"
                      >
                        New Equipment
                      </button>
                      <button
                        onClick={() => { setNewEquipment(false); setCalculated(false); }}
                        className={`px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                          !newEquipment ? "bg-[#C8A661] text-[#09152B]" : "bg-white/5 text-white/60 hover:bg-white/10"
                        }`}
                        data-testid="button-used-equipment"
                      >
                        Used Equipment
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <Label className="text-white/70 text-sm">Add Wash-Dry-Fold Service?</Label>
                    <button
                      onClick={() => { setWdfService(!wdfService); setCalculated(false); }}
                      className={`w-11 h-6 rounded-full transition-colors relative ${wdfService ? "bg-[#C8A661]" : "bg-white/10"}`}
                      data-testid="toggle-wdf"
                    >
                      <span className={`block w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${wdfService ? "translate-x-6" : "translate-x-1"}`} />
                    </button>
                  </div>

                  <Button
                    className="w-full bg-[#C8A661] text-[#09152B] font-bold text-base"
                    onClick={() => setCalculated(true)}
                    disabled={!city}
                    data-testid="button-calculate"
                  >
                    <Calculator className="w-4 h-4 mr-2" />
                    Calculate My Costs
                  </Button>
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-3">
              {!calculated ? (
                <Card className="bg-white/[0.03] border-white/10">
                  <CardContent className="py-16 text-center">
                    <Calculator className="w-16 h-16 text-[#C8A661]/30 mx-auto mb-4" />
                    <h3 className="text-white/50 text-lg mb-2">Select your city and store size</h3>
                    <p className="text-white/30 text-sm">Your personalized cost breakdown will appear here</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-6" data-testid="results-section">
                  <Card className="bg-white/[0.03] border-[#C8A661]/20">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-white flex items-center gap-2">
                        <DollarSign className="w-5 h-5 text-[#C8A661]" />
                        {cityLabel} — {STORE_SIZES[storeSize].label}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-4 mb-6">
                        <div className="bg-[#C8A661]/10 rounded-lg p-4 text-center">
                          <p className="text-[#C8A661] text-xs font-medium mb-1">Total Investment (Low)</p>
                          <p className="text-white text-2xl font-bold" data-testid="text-total-low">{formatCurrency(results.totalLow)}</p>
                        </div>
                        <div className="bg-[#C8A661]/10 rounded-lg p-4 text-center">
                          <p className="text-[#C8A661] text-xs font-medium mb-1">Total Investment (High)</p>
                          <p className="text-white text-2xl font-bold" data-testid="text-total-high">{formatCurrency(results.totalHigh)}</p>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {results.categories.map((cat, i) => {
                          const maxVal = results.totalHigh;
                          const pct = Math.round((cat.high / maxVal) * 100);
                          return (
                            <div key={i} className="group">
                              <div className="flex items-center justify-between text-sm mb-1">
                                <span className="text-white/70">{cat.name}</span>
                                <span className="text-white font-medium">{formatCurrency(cat.low)} — {formatCurrency(cat.high)}</span>
                              </div>
                              <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                                <div className="h-full bg-gradient-to-r from-[#C8A661] to-[#C8A661]/60 rounded-full" style={{ width: `${pct}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>

                  <div className="grid sm:grid-cols-4 gap-3">
                    <Card className="bg-white/[0.03] border-white/10">
                      <CardContent className="p-4 text-center">
                        <TrendingUp className="w-5 h-5 text-green-400 mx-auto mb-1" />
                        <p className="text-xs text-white/50">Monthly Revenue</p>
                        <p className="text-white font-bold" data-testid="text-monthly-revenue">
                          {formatCurrency(results.monthlyRevLow)}-{formatCurrency(results.monthlyRevHigh)}
                        </p>
                      </CardContent>
                    </Card>
                    <Card className="bg-white/[0.03] border-white/10">
                      <CardContent className="p-4 text-center">
                        <Banknote className="w-5 h-5 text-[#C8A661] mx-auto mb-1" />
                        <p className="text-xs text-white/50">Monthly Profit</p>
                        <p className="text-white font-bold" data-testid="text-monthly-profit">{formatCurrency(results.monthlyProfit)}</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-white/[0.03] border-white/10">
                      <CardContent className="p-4 text-center">
                        <TrendingUp className="w-5 h-5 text-[#22C55E] mx-auto mb-1" />
                        <p className="text-xs text-white/50">Est. ROI</p>
                        <p className="text-white font-bold" data-testid="text-roi">{results.roi}%</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-white/[0.03] border-white/10">
                      <CardContent className="p-4 text-center">
                        <Zap className="w-5 h-5 text-yellow-400 mx-auto mb-1" />
                        <p className="text-xs text-white/50">Payback</p>
                        <p className="text-white font-bold" data-testid="text-payback">{results.paybackYears} years</p>
                      </CardContent>
                    </Card>
                  </div>

                  <Card className="bg-gradient-to-br from-[#C8A661]/20 to-[#16213e] border-[#C8A661]" data-testid="card-cleanbi-funnel">
                    <CardContent className="p-6">
                      <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-2">Next Step — Before You Spend a Dollar</p>
                      <h3 className="text-white text-xl font-bold mb-3">Will this location actually make money?</h3>
                      <p className="text-white/70 text-sm mb-4">
                        These numbers assume a strong site. Before you commit {formatCurrency(results.totalLow)}+, run a free
                        <strong className="text-white"> 17-factor CLEANBI location score</strong> — the same analysis brokers and consultants
                        charge thousands for. Know if the address can support this build <em>before</em> you sign a lease.
                      </p>
                      <Link href="/cleanbi">
                        <Button className="bg-[#C8A661] text-[#09152B] font-bold w-full sm:w-auto" data-testid="button-cleanbi-funnel">
                          <MapPin className="w-4 h-4 mr-2" /> Score My Location Free <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      </Link>
                      <p className="text-white/30 text-xs mt-3">Free, no signup. Instant 0–100 score with competition, demand & demographics.</p>
                    </CardContent>
                  </Card>

                  <Card className="bg-gradient-to-br from-[#1a1a2e] to-[#16213e] border-[#C8A661]">
                    <CardContent className="p-6">
                      <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-2">Preferred Equipment Partner</p>
                      <h3 className="text-white text-xl font-bold mb-3">Get Your Free {cityLabel} Equipment Quote</h3>
                      <p className="text-white/60 text-sm mb-4">
                        AAdvantage Laundry Systems provides <strong className="text-white">factory-direct Dexter pricing</strong>, professional
                        store layout and design, full installation, and ongoing service support.
                      </p>
                      <div className="grid grid-cols-2 gap-2 mb-4">
                        {["Factory-direct Dexter pricing", "Custom floor plan included", "Full installation support", "DexterLive monitoring setup"].map((b, i) => (
                          <div key={i} className="flex items-center gap-2 text-white/70 text-xs">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#C8A661] flex-shrink-0" /> {b}
                          </div>
                        ))}
                      </div>
                      <a href={AADVANTAGE_LINK} target="_blank" rel="noopener">
                        <Button className="bg-[#C8A661] text-[#09152B] font-bold w-full sm:w-auto" data-testid="button-equipment-quote">
                          Request Your Free Equipment Quote <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      </a>
                      <p className="text-white/30 text-xs mt-3">No obligation. Includes custom floor plan and ROI projections.</p>
                    </CardContent>
                  </Card>

                  <Card className="bg-gradient-to-br from-[#1a1a2e] to-[#16213e] border-[#C8A661]">
                    <CardContent className="p-6">
                      <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-2">Need Financing?</p>
                      <h3 className="text-white text-xl font-bold mb-3">Find Your Best Funding Option</h3>
                      <p className="text-white/60 text-sm mb-4">
                        Answer a few quick questions and get <strong className="text-white">matched with the right financing partners</strong> —
                        SBA loans, personal credit funding, business capital, equipment financing, and more.
                      </p>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Link href="/funding-wizard">
                          <Button className="bg-[#C8A661] text-[#09152B] font-bold" data-testid="button-funding-wizard">
                            Launch Funding Wizard <ArrowRight className="w-4 h-4 ml-2" />
                          </Button>
                        </Link>
                        <Link href="/sba-readiness">
                          <Button variant="outline" className="border-[#C8A661]/30 text-[#C8A661]" data-testid="button-sba-quiz">
                            Check SBA Readiness <ArrowRight className="w-4 h-4 ml-2" />
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/[0.03] border-white/10">
                    <CardContent className="p-6">
                      <p className="text-[#C8A661] text-xs font-bold uppercase tracking-widest mb-2">Add Revenue Stream</p>
                      <h3 className="text-white text-lg font-bold mb-3">Add an ATM to Your Laundromat</h3>
                      <p className="text-white/60 text-sm mb-4">
                        ATMDepot.com provides <strong className="text-white">free ATM placement</strong> for laundromats —
                        earn passive income from every transaction while keeping customers in-store longer.
                      </p>
                      <a href="https://www.atmdepot.com" target="_blank" rel="noopener" onClick={() => trackPartnerClick('atm_depot', 'startup-cost-calculator')}>
                        <Button variant="outline" className="border-white/20 text-white/70" data-testid="button-atm">
                          Learn About Free ATM Placement <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      </a>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          </div>

          <div className="mt-16 max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold text-white mb-2 text-center">How Much Does It Cost to Open a Laundromat?</h2>
            <p className="text-white/50 text-center mb-8">Expert breakdown from Nick Kremers, third-generation laundromat professional</p>

            <div className="prose prose-invert max-w-none text-white/70 space-y-4 text-sm leading-relaxed">
              <p>Opening a laundromat in 2026 typically costs between <strong className="text-white">$180,000 and $1,000,000+</strong> depending on your market, store size, and whether you purchase new or used equipment. As a third-generation laundromat professional who has helped hundreds of owners through the startup process, I can tell you that the single biggest factor in your total investment is <strong className="text-white">equipment selection</strong>.</p>

              <p>New commercial laundry equipment from manufacturers like <strong className="text-white">Dexter Laundry</strong> represents 40-50% of your total startup cost. Working with a factory-direct distributor like AAdvantage Laundry Systems saves owners 10-20% versus buying through retail channels, and includes professional store layout design, installation, and DexterLive remote monitoring setup.</p>

              <p>The second-largest cost is build-out and renovation, which varies dramatically by market. A store in Houston or Detroit might cost $65,000-$130,000 to build out, while the same store in New York or San Francisco could run $100,000-$200,000+. This calculator accounts for these regional cost differences.</p>

              <h3 className="text-white text-lg font-bold mt-8">Financing Your Laundromat Startup</h3>
              <p>Most new laundromat owners use a combination of personal capital and financing. The most common options include:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong className="text-white">SBA 7(a) Loans:</strong> 10-20% down, up to $5 million, 10-25 year terms</li>
                <li><strong className="text-white">Equipment Financing:</strong> The equipment itself serves as collateral, often requiring minimal down payment</li>
                <li><strong className="text-white">Conventional Business Loans:</strong> Higher rates but faster approval</li>
                <li><strong className="text-white">Seller Financing:</strong> Available when purchasing existing laundromats</li>
              </ul>
            </div>
          </div>

          <div className="mt-16 max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold text-white mb-8 text-center">Frequently Asked Questions</h2>
            <div className="space-y-4" itemScope itemType="https://schema.org/FAQPage">
              {FAQ_ITEMS.map((faq, i) => (
                <div key={i} className="bg-white/[0.03] rounded-lg p-5 border border-white/5" itemScope itemType="https://schema.org/Question" data-testid={`faq-item-${i}`}>
                  <h3 className="text-white font-semibold text-sm mb-2" itemProp="name">{faq.q}</h3>
                  <div itemProp="acceptedAnswer" itemScope itemType="https://schema.org/Answer">
                    <p className="text-white/50 text-sm leading-relaxed" itemProp="text">{faq.a}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-16 max-w-3xl mx-auto">
            <h2 className="text-xl font-bold text-white mb-4 text-center">Explore Our City-Specific Startup Guides</h2>
            <p className="text-white/50 text-sm text-center mb-6">Detailed market analysis, neighborhood rankings, and cost breakdowns for each city:</p>
            <div className="flex flex-wrap justify-center gap-2">
              {[
                { slug: "houston-texas", label: "Houston" }, { slug: "chicago-illinois", label: "Chicago" },
                { slug: "los-angeles-california", label: "Los Angeles" }, { slug: "dallas-texas", label: "Dallas" },
                { slug: "atlanta-georgia", label: "Atlanta" }, { slug: "miami-florida", label: "Miami" },
                { slug: "phoenix-arizona", label: "Phoenix" }, { slug: "denver-colorado", label: "Denver" },
                { slug: "seattle-washington", label: "Seattle" }, { slug: "nashville-tennessee", label: "Nashville" },
                { slug: "las-vegas-nevada", label: "Las Vegas" }, { slug: "austin-texas", label: "Austin" },
                { slug: "new-york-city", label: "New York" }, { slug: "san-francisco-california", label: "San Francisco" },
                { slug: "washington-dc", label: "Washington DC" }, { slug: "orlando-florida", label: "Orlando" },
              ].map(c => (
                <Link key={c.slug} href={`/blog/how-to-start-laundromat-${c.slug}-2026`}>
                  <Badge variant="outline" className="border-[#C8A661]/20 text-[#C8A661] cursor-pointer text-xs">
                    {c.label}
                  </Badge>
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-12 text-center">
            <p className="text-white/30 text-xs">
              Calculator developed by Nick Kremers, third-generation laundromat professional and founder of WashBizHub.
              Data based on analysis of 500+ laundromat startups across the United States.
            </p>
          </div>
        </div>
      </div>
      <ExitIntentModal variant="startup_checklist" />
    </>
  );
}
