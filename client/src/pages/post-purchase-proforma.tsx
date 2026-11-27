import { SEO } from "@/components/SEO";
import { Breadcrumb } from "@/components/Breadcrumb";
import { PremiumCalculatorEngine, PremiumCalculatorConfig } from "@/components/PremiumCalculatorEngine";
import { CalculatorDisclaimer } from "@/components/LegalDisclaimer";

const config: PremiumCalculatorConfig = {
  id: "post-purchase-proforma",
  name: "Post-Purchase Proforma & Cash Flow Projector",
  description: "Model your laundromat's 5-year financial trajectory after acquisition — including debt service, inflation, revenue growth, and after-debt cash flow. The tool serious buyers use to catch red flags before closing.",
  category: "Acquisition & Due Diligence",
  inputs: [
    {
      name: "annualGrossRevenue",
      label: "Annual Gross Revenue (Current)",
      type: "slider",
      defaultValue: 180000,
      min: 40000,
      max: 600000,
      step: 5000,
      prefix: "$",
      tooltip: "Verified revenue from seller's tax returns, utility bills, and POS data. Never use unverified 'owner claims'."
    },
    {
      name: "annualOperatingExpenses",
      label: "Annual Operating Expenses",
      type: "slider",
      defaultValue: 100000,
      min: 20000,
      max: 350000,
      step: 5000,
      prefix: "$",
      tooltip: "All operating costs: rent, utilities, labor, maintenance, insurance, supplies. Benchmark: 50–65% of revenue."
    },
    {
      name: "loanAmount",
      label: "Acquisition Loan Amount",
      type: "slider",
      defaultValue: 225000,
      min: 0,
      max: 1000000,
      step: 10000,
      prefix: "$",
      tooltip: "Total borrowed for acquisition. For SBA: typically 80–90% of purchase price."
    },
    {
      name: "annualInterestRate",
      label: "Loan Interest Rate",
      type: "slider",
      defaultValue: 7.5,
      min: 4,
      max: 14,
      step: 0.25,
      suffix: "%",
      tooltip: "SBA 7(a) current prime-based rates: ~7–9%. Seller financing: 5–8%. Conventional: 6–10%."
    },
    {
      name: "loanTermYears",
      label: "Loan Term (Years)",
      type: "slider",
      defaultValue: 10,
      min: 5,
      max: 25,
      step: 1,
      suffix: " years",
      tooltip: "SBA loans: typically 10 years for business acquisition. Equipment financing: 5–7 years."
    },
    {
      name: "annualRevenueGrowth",
      label: "Annual Revenue Growth Rate",
      type: "slider",
      defaultValue: 5,
      min: 0,
      max: 20,
      step: 0.5,
      suffix: "%",
      tooltip: "Conservative: 3–5%. With improvements (WDF, pricing, marketing): 8–12%. Distressed store turnaround: 15–20%."
    },
    {
      name: "annualExpenseInflation",
      label: "Annual Expense Inflation Rate",
      type: "slider",
      defaultValue: 4,
      min: 0,
      max: 10,
      step: 0.5,
      suffix: "%",
      tooltip: "Utilities typically inflate 3–6%/yr. Labor 3–5%. Rent per lease escalation clauses. Use 4% as baseline."
    },
    {
      name: "downPayment",
      label: "Down Payment / Cash Invested",
      type: "slider",
      defaultValue: 50000,
      min: 5000,
      max: 500000,
      step: 5000,
      prefix: "$",
      tooltip: "Your total cash out of pocket (down payment + closing costs + initial improvements)."
    }
  ],
  outputs: [
    {
      name: "annualNOI",
      label: "Year 1 NOI (Net Operating Income)",
      format: "currency",
      decimals: 0,
      highlight: true,
      description: "Gross revenue minus all operating expenses, before debt service."
    },
    {
      name: "annualDebtService",
      label: "Annual Debt Service (Loan Payments)",
      format: "currency",
      decimals: 0,
      description: "Principal + interest payments per year."
    },
    {
      name: "year1AfterDebtCashFlow",
      label: "Year 1 After-Debt Cash Flow",
      format: "currency",
      decimals: 0,
      highlight: true,
      color: "#22C55E",
      description: "What you actually pocket after all expenses AND loan payments."
    },
    {
      name: "dscr",
      label: "DSCR (Debt Service Coverage Ratio)",
      format: "number",
      decimals: 2,
      highlight: true,
      color: "#C8A661",
      description: "NOI ÷ Debt Service. Must be 1.25x+ for lender approval. 1.5x+ is healthy."
    },
    {
      name: "cashOnCash",
      label: "Cash-on-Cash Return (Year 1)",
      format: "percentage",
      decimals: 1,
      highlight: true,
      description: "After-debt cash flow ÷ cash invested. Target: 15–35% for a good laundromat deal."
    },
    {
      name: "year3AfterDebtCashFlow",
      label: "Year 3 Projected Cash Flow",
      format: "currency",
      decimals: 0,
      description: "After-debt cash flow with growth and inflation applied for 3 years."
    },
    {
      name: "year5AfterDebtCashFlow",
      label: "Year 5 Projected Cash Flow",
      format: "currency",
      decimals: 0,
      description: "After-debt cash flow with 5 years of compound growth and expense inflation."
    },
    {
      name: "fiveYearTotalCashFlow",
      label: "5-Year Cumulative After-Debt Cash Flow",
      format: "currency",
      decimals: 0,
      highlight: true,
      color: "#22C55E",
      description: "Total cash in your pocket over 5 years after all expenses and debt payments."
    },
    {
      name: "operatingExpenseRatio",
      label: "Operating Expense Ratio",
      format: "percentage",
      decimals: 1,
      description: "Expenses as % of revenue. Red flag if above 65%. Healthy: 50–60%."
    }
  ],
  formulas: {
    annualNOI: "annualGrossRevenue - annualOperatingExpenses",
    annualDebtService: "loanAmount > 0 ? loanAmount * ((annualInterestRate/100/12) * Math.pow(1 + annualInterestRate/100/12, loanTermYears*12)) / (Math.pow(1 + annualInterestRate/100/12, loanTermYears*12) - 1) * 12 : 0",
    year1AfterDebtCashFlow: "annualNOI - annualDebtService",
    dscr: "annualDebtService > 0 ? annualNOI / annualDebtService : 0",
    cashOnCash: "downPayment > 0 ? (year1AfterDebtCashFlow / downPayment) * 100 : 0",
    operatingExpenseRatio: "(annualOperatingExpenses / annualGrossRevenue) * 100",
    year3Revenue: "annualGrossRevenue * Math.pow(1 + annualRevenueGrowth/100, 3)",
    year3Expenses: "annualOperatingExpenses * Math.pow(1 + annualExpenseInflation/100, 3)",
    year3AfterDebtCashFlow: "(year3Revenue - year3Expenses) - annualDebtService",
    year5Revenue: "annualGrossRevenue * Math.pow(1 + annualRevenueGrowth/100, 5)",
    year5Expenses: "annualOperatingExpenses * Math.pow(1 + annualExpenseInflation/100, 5)",
    year5AfterDebtCashFlow: "(year5Revenue - year5Expenses) - annualDebtService",
    year2AfterDebt: "(annualGrossRevenue * Math.pow(1 + annualRevenueGrowth/100, 2) - annualOperatingExpenses * Math.pow(1 + annualExpenseInflation/100, 2)) - annualDebtService",
    year4AfterDebt: "(annualGrossRevenue * Math.pow(1 + annualRevenueGrowth/100, 4) - annualOperatingExpenses * Math.pow(1 + annualExpenseInflation/100, 4)) - annualDebtService",
    fiveYearTotalCashFlow: "year1AfterDebtCashFlow + year2AfterDebt + year3AfterDebtCashFlow + year4AfterDebt + year5AfterDebtCashFlow"
  },
  charts: [
    {
      type: "bar",
      title: "5-Year After-Debt Cash Flow Projection",
      dataKeys: ["year1AfterDebtCashFlow", "year2AfterDebt", "year3AfterDebtCashFlow", "year4AfterDebt", "year5AfterDebtCashFlow"],
      labels: ["Year 1", "Year 2", "Year 3", "Year 4", "Year 5"],
      colors: ["#C8A661", "#C8A661", "#22C55E", "#22C55E", "#22C55E"]
    }
  ],
  tips: [
    "DSCR below 1.0 means the business cannot service its debt from operations — walk away. DSCR of 1.25x–1.5x is lender-ready. Above 1.5x is strong.",
    "Cash-on-cash return below 10% is a mediocre deal for the risk involved. Target 20–35% for a well-priced laundromat. Top deals hit 40–50%.",
    "If expenses are above 65% of revenue, the store is either overpriced, poorly managed, or in a declining market. Dig into every expense line.",
    "Revenue growth assumptions above 5% need a specific plan: WDF launch, pricing adjustment, marketing campaign, or equipment upgrade. Don't project growth without a driver.",
    "Ask for 3 years of tax returns AND 12 months of utility bills. The utility bills validate revenue claims — machines use water proportional to usage.",
    "Seller financing often beats bank financing on DSCR because rates are lower and flexible. Always ask if the seller will finance 20–40% of the deal."
  ],
  premiumFeatures: {
    pdfExport: true,
    emailResults: true,
    sheetsExport: true,
    advancedCharts: true
  }
};

export default function PostPurchaseProforma() {
  return (
    <>
      <SEO
        title="Post-Purchase Pro Forma — Cash Flow Projector"
        description="Project your laundromat's cash flow after purchase. Model scenarios with rent increases, equipment upgrades, and year-by-year growth projections."
        canonicalUrl="/post-purchase-proforma"
        keywords={[
          "laundromat proforma",
          "laundromat cash flow projection",
          "laundromat DSCR calculator",
          "laundromat acquisition analysis",
          "laundromat post purchase analysis",
          "laundromat 5 year projection",
          "cash on cash return laundromat",
          "laundromat debt service coverage"
        ]}
      />
      <div className="bg-muted/30 border-b">
        <div className="mx-auto max-w-7xl px-6 py-3">
          <Breadcrumb items={[
            { name: "Home", url: "/" },
            { name: "Calculators", url: "/calculators" },
            { name: "Post-Purchase Proforma", url: "/post-purchase-proforma" }
          ]} />
        </div>
      </div>
      <PremiumCalculatorEngine config={config} />
      <div className="max-w-4xl mx-auto px-6 py-8">
        <CalculatorDisclaimer />
      </div>
    </>
  );
}
