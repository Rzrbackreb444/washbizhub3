import { Link } from "wouter";
import { ChevronRight } from "lucide-react";
import { SEO } from "@/components/SEO";
import { Breadcrumb } from "@/components/Breadcrumb";
import { PremiumCalculatorEngine, PremiumCalculatorConfig } from "@/components/PremiumCalculatorEngine";
import { CalculatorDisclaimer } from "@/components/LegalDisclaimer";
import { EcosystemCTA } from "@/components/EcosystemCTA";

const config: PremiumCalculatorConfig = {
  id: "startup-cost-estimator",
  name: "Laundromat Startup Cost Estimator",
  description: "Get a detailed breakdown of every dollar you need to open a laundromat — equipment, build-out, permits, marketing, working capital, and contingency buffer. Industry average: $200K–$500K total.",
  category: "Startup & Feasibility",
  inputs: [
    {
      name: "washerCount",
      label: "Number of Washers",
      type: "slider",
      defaultValue: 20,
      min: 5,
      max: 60,
      step: 1,
      tooltip: "Front-load commercial washers. Industry avg: 15–30 for a mid-size store."
    },
    {
      name: "avgWasherCost",
      label: "Avg. Washer Cost (Each)",
      type: "slider",
      defaultValue: 8500,
      min: 4000,
      max: 18000,
      step: 500,
      prefix: "$",
      tooltip: "New Dexter/Continental front-load: $7K–$12K. Stack units: $5K–$9K. Used equipment: $2K–$5K."
    },
    {
      name: "dryerCount",
      label: "Number of Dryers",
      type: "slider",
      defaultValue: 24,
      min: 5,
      max: 70,
      step: 1,
      tooltip: "Typically 20% more dryers than washers. Stack dryers common for space efficiency."
    },
    {
      name: "avgDryerCost",
      label: "Avg. Dryer Cost (Each)",
      type: "slider",
      defaultValue: 5500,
      min: 2500,
      max: 12000,
      step: 500,
      prefix: "$",
      tooltip: "New single-pocket dryers: $4K–$8K. Stack dryers: $3K–$6K. Used: $1.5K–$4K."
    },
    {
      name: "buildOutCostPerSqft",
      label: "Build-Out / Renovation Cost per Sq Ft",
      type: "slider",
      defaultValue: 75,
      min: 20,
      max: 200,
      step: 5,
      prefix: "$",
      tooltip: "Light refresh: $20–$50/sqft. Full gut renovation: $80–$150/sqft. New construction: $150–$200/sqft."
    },
    {
      name: "squareFootage",
      label: "Store Square Footage",
      type: "slider",
      defaultValue: 2000,
      min: 500,
      max: 8000,
      step: 100,
      suffix: " sqft",
      tooltip: "Small: 800–1,200 sqft. Mid-size: 1,500–3,000 sqft. Large: 3,000–6,000 sqft."
    },
    {
      name: "securityDeposit",
      label: "Lease Security Deposit",
      type: "slider",
      defaultValue: 10000,
      min: 2000,
      max: 50000,
      step: 1000,
      prefix: "$",
      tooltip: "Typically 2–3 months rent. Factor in first + last month rent too."
    },
    {
      name: "legalAccountingFees",
      label: "Legal & Accounting Fees",
      type: "slider",
      defaultValue: 5000,
      min: 1000,
      max: 20000,
      step: 500,
      prefix: "$",
      tooltip: "Lease review, business formation, accountant setup. Budget $3K–$8K minimum."
    },
    {
      name: "permitsLicenses",
      label: "Permits & Licenses",
      type: "slider",
      defaultValue: 3500,
      min: 500,
      max: 15000,
      step: 250,
      prefix: "$",
      tooltip: "Business license, fire inspection, health permit, wastewater, zoning. Urban markets avg $3K–$8K."
    },
    {
      name: "signageMarketing",
      label: "Signage & Grand Opening Marketing",
      type: "slider",
      defaultValue: 8000,
      min: 1000,
      max: 30000,
      step: 500,
      prefix: "$",
      tooltip: "Exterior/interior signage, launch ads, flyers, Google Ads. Budget at least $5K for visibility."
    },
    {
      name: "initialInventory",
      label: "Initial Supplies & Inventory",
      type: "slider",
      defaultValue: 3000,
      min: 500,
      max: 10000,
      step: 250,
      prefix: "$",
      tooltip: "Detergent vending products, change machines, laundry bags, cleaning supplies."
    },
    {
      name: "workingCapitalMonths",
      label: "Working Capital Reserve (Months)",
      type: "slider",
      defaultValue: 3,
      min: 1,
      max: 6,
      step: 1,
      suffix: " months",
      tooltip: "Cash to cover expenses while building customer base. Lenders often require 3–6 months."
    },
    {
      name: "monthlyOperatingExpenses",
      label: "Estimated Monthly Operating Expenses",
      type: "slider",
      defaultValue: 12000,
      min: 3000,
      max: 40000,
      step: 500,
      prefix: "$",
      tooltip: "Rent + utilities + labor + insurance + maintenance. This determines your working capital needs."
    }
  ],
  outputs: [
    {
      name: "equipmentCost",
      label: "Total Equipment Cost",
      format: "currency",
      decimals: 0,
      highlight: true,
      color: "#C8A661",
      description: "All washers + dryers. Typically the largest single startup expense."
    },
    {
      name: "buildOutCost",
      label: "Build-Out & Renovation",
      format: "currency",
      decimals: 0,
      description: "Construction, plumbing, electrical, flooring, HVAC modifications."
    },
    {
      name: "workingCapital",
      label: "Working Capital Reserve",
      format: "currency",
      decimals: 0,
      description: "Operating expenses × months of runway before breakeven."
    },
    {
      name: "softCosts",
      label: "Soft Costs (Legal, Permits, Marketing)",
      format: "currency",
      decimals: 0,
      description: "Legal/accounting + permits/licenses + signage + marketing + inventory."
    },
    {
      name: "subtotal",
      label: "Subtotal Before Contingency",
      format: "currency",
      decimals: 0,
      description: "Sum of all line items before the 15% contingency buffer."
    },
    {
      name: "contingencyBuffer",
      label: "Contingency Buffer (15%)",
      format: "currency",
      decimals: 0,
      description: "Industry-standard 15% buffer. Most operators exceed their initial budget — this prevents going back to investors."
    },
    {
      name: "totalStartupCost",
      label: "Total Startup Investment",
      format: "currency",
      decimals: 0,
      highlight: true,
      color: "#22C55E",
      description: "Complete startup cost including all expenses + contingency. Industry range: $200K–$500K."
    },
    {
      name: "recommendedDownPayment",
      label: "Recommended SBA Down Payment (10%)",
      format: "currency",
      decimals: 0,
      description: "SBA loans typically require 10% down. Have this plus working capital in cash."
    },
    {
      name: "costPerMachine",
      label: "Total Investment Per Machine",
      format: "currency",
      decimals: 0,
      description: "Total startup cost ÷ total machines. Benchmark: $5K–$12K per machine is typical."
    }
  ],
  formulas: {
    equipmentCost: "(washerCount * avgWasherCost) + (dryerCount * avgDryerCost)",
    buildOutCost: "squareFootage * buildOutCostPerSqft",
    workingCapital: "workingCapitalMonths * monthlyOperatingExpenses",
    softCosts: "legalAccountingFees + permitsLicenses + signageMarketing + initialInventory + securityDeposit",
    subtotal: "equipmentCost + buildOutCost + workingCapital + softCosts",
    contingencyBuffer: "subtotal * 0.15",
    totalStartupCost: "subtotal + contingencyBuffer",
    recommendedDownPayment: "totalStartupCost * 0.10",
    costPerMachine: "totalStartupCost / (washerCount + dryerCount)"
  },
  charts: [
    {
      type: "pie",
      title: "Startup Cost Breakdown",
      dataKeys: ["equipmentCost", "buildOutCost", "workingCapital", "softCosts", "contingencyBuffer"],
      labels: ["Equipment", "Build-Out", "Working Capital", "Soft Costs", "Contingency"],
      colors: ["#C8A661", "#1e3a5f", "#22C55E", "#8B5CF6", "#F59E0B"]
    }
  ],
  tips: [
    "Equipment is typically 40–60% of startup costs. Consider used equipment from reputable dealers to reduce this — many are 30–50% off new price with 2–3 year remaining life.",
    "The 15% contingency is non-negotiable. Build-out projects consistently run 15–25% over budget due to code compliance surprises, especially plumbing and electrical.",
    "SBA 7(a) loans can finance up to 90% of startup costs. You need the 10% down plus 3–6 months working capital in cash. Most lenders want $50K–$100K liquid.",
    "Wastewater permits take 60–90 days in many municipalities. Apply day one — this is the most common cause of project delays.",
    "Used equipment saves money but adds risk. Get a third-party inspection from a qualified laundry technician ($500–$1,500) before any major used equipment purchase.",
    "A store with strong existing equipment in a good lease saves $100K–$200K vs. ground-up. That's why acquisition often beats startup for first-time operators."
  ],
  premiumFeatures: {
    pdfExport: true,
    emailResults: true,
    sheetsExport: true
  }
};

export default function StartupCostEstimator() {
  return (
    <>
      <SEO
        title="Laundromat Startup Cost Estimator (Free)"
        description="Estimate total laundromat startup costs: equipment, buildout, permits, deposits, and working capital. Get a realistic 2026 budget in under 60 seconds."
        canonicalUrl="/startup-cost-estimator"
        keywords={[
          "laundromat startup cost",
          "how much does it cost to start a laundromat",
          "laundromat startup cost calculator",
          "opening a laundromat cost",
          "laundromat equipment cost",
          "laundromat build out cost",
          "laundromat business startup",
          "coin laundry startup cost 2025"
        ]}
        faqs={[
          {
            question: "How much does it cost to open a laundromat from scratch?",
            answer: "A new laundromat typically costs $200,000 to $500,000 depending on location, size, and equipment quality. Major costs include commercial washers and dryers ($100K–$300K), leasehold improvements ($50K–$150K), plumbing and electrical ($20K–$60K), permits, and working capital."
          },
          {
            question: "Is it cheaper to buy an existing laundromat or build new?",
            answer: "Buying an existing laundromat usually saves $100,000–$200,000 compared to building from scratch because the plumbing, electrical, and ventilation infrastructure is already in place. However, you may inherit older equipment that needs replacement sooner."
          },
          {
            question: "How long does it take for a new laundromat to break even?",
            answer: "Most new laundromats reach break-even within 18 to 36 months. Factors that accelerate payback include high-traffic locations, competitive pricing, extended hours, and wash-dry-fold services that boost per-visit revenue."
          },
          {
            question: "What ongoing costs should new laundromat owners budget for?",
            answer: "Monthly operating costs typically include rent ($3,000–$8,000), utilities ($2,000–$5,000), insurance ($200–$500), maintenance reserves (5–8% of revenue), supplies, and labor if offering attended services. Utilities are usually the second-largest expense after rent."
          },
          {
            question: "Do I need special permits to open a laundromat?",
            answer: "Yes. Most cities require a business license, zoning approval for commercial laundry use, plumbing and electrical permits, a fire inspection, and sometimes a wastewater discharge permit. Costs range from $2,000 to $10,000 depending on your municipality."
          }
        ]}
      />
      <div className="bg-muted/30 border-b">
        <div className="mx-auto max-w-7xl px-6 py-3">
          <Breadcrumb items={[
            { name: "Home", url: "/" },
            { name: "Calculators", url: "/calculators" },
            { name: "Startup Cost Estimator", url: "/startup-cost-estimator" }
          ]} />
        </div>
      </div>
      <PremiumCalculatorEngine config={config} />
      <div className="max-w-4xl mx-auto px-6 py-4">
        <Link href="/methodology#clean">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400/70" data-testid="link-numbers-framework">
            N in C.L.E.A.N.: Numbers Don't Lie <ChevronRight className="h-3 w-3" />
          </div>
        </Link>
      </div>
      <div className="max-w-4xl mx-auto px-6 py-4">
        <CalculatorDisclaimer />
      </div>
      <EcosystemCTA context="calculator" title="Related Laundromat Tools" subtitle="Score locations, analyze deals, get equipment quotes, and more — all free." />
    </>
  );
}
