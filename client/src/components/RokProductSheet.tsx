interface RokProductSheetProps {
  productName: string;
  tagline?: string;
  description: string;
  benefits: string[];
  categoryLabel: string;
  categories: string[];
  qualifications: { label: string; value: string }[];
  paperwork: string[];
  applyUrl: string;
  className?: string;
}

export function RokProductSheet({
  productName,
  tagline,
  description,
  benefits,
  categoryLabel,
  categories,
  qualifications,
  paperwork,
  applyUrl,
  className = "",
}: RokProductSheetProps) {
  return (
    <a
      href={applyUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`block rounded-xl overflow-hidden shadow-2xl border border-gray-200 dark:border-gray-700 hover-elevate transition-all ${className}`}
      style={{ fontFamily: "'Arial', sans-serif" }}
    >
      {/* Header */}
      <div className="bg-black text-white p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-xl font-black uppercase leading-tight tracking-wide">{productName}</h3>
            {tagline && <p className="text-[#ff3333] text-xs font-bold uppercase mt-0.5 tracking-wide">{tagline}</p>}
          </div>
          <div className="text-right flex-shrink-0">
            <div className="text-white font-black text-sm leading-none">ROK</div>
            <div className="text-white font-bold text-xs tracking-widest">FINANCIAL</div>
            <div className="text-[#ff3333] text-[8px] tracking-widest mt-0.5">★★★★★</div>
          </div>
        </div>
        <p className="text-gray-300 text-xs mt-2 leading-relaxed">{description}</p>
      </div>

      {/* Benefits */}
      <div className="bg-white dark:bg-gray-900 p-3 border-b border-gray-100 dark:border-gray-800">
        <div className="flex items-center gap-2 mb-2">
          <span className="bg-[#ff3333] text-white text-[9px] font-black uppercase px-2 py-0.5 tracking-widest">Benefits</span>
        </div>
        <ul className="space-y-1">
          {benefits.map((b, i) => (
            <li key={i} className="text-xs text-gray-800 dark:text-gray-200 flex items-start gap-1.5">
              <span className="text-[#ff3333] mt-0.5 flex-shrink-0">●</span>
              <span>{b}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Category Bar */}
      <div className="bg-black text-white">
        <div className="text-center text-[9px] font-black uppercase tracking-widest py-1.5 border-b border-gray-700">
          {categoryLabel}
        </div>
        <div className="flex items-center justify-around px-2 py-2 flex-wrap gap-1">
          {categories.map((cat, i) => (
            <div key={i} className="text-center">
              <div className="text-[9px] text-gray-300 leading-tight text-center">{cat}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Qualifications */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800">
        <div className="text-center text-[9px] font-black uppercase tracking-widest py-1.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
          Qualifications
        </div>
        <div className="grid grid-cols-3 divide-x divide-gray-100 dark:divide-gray-800">
          {qualifications.map((q, i) => (
            <div key={i} className="text-center p-2">
              <div className="text-[#ff3333] text-lg font-black leading-none mb-0.5">
                {i === 0 ? "⏱" : i === 1 ? "$" : "★"}
              </div>
              <div className="text-[9px] font-bold text-gray-900 dark:text-gray-100 leading-tight">{q.value}</div>
              <div className="text-[8px] text-gray-500 dark:text-gray-400 mt-0.5">{q.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Paperwork */}
      <div className="bg-white dark:bg-gray-900 px-3 py-2">
        <span className="text-[9px] font-black uppercase tracking-wider text-gray-900 dark:text-gray-100">Paperwork Needed </span>
        <div className="mt-1 space-y-0.5">
          {paperwork.map((p, i) => (
            <div key={i} className="text-xs text-gray-700 dark:text-gray-300 flex items-center gap-1">
              <span className="text-[#ff3333] text-[8px]">◆</span>
              <span>{p}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="bg-black text-white px-3 py-2 flex items-center justify-between">
        <span className="text-[9px] font-bold text-gray-300">ROK.BIZ</span>
        <span className="text-[9px] font-bold text-gray-300">833-3ROKBIZ</span>
        <span className="text-[9px] font-bold text-gray-300">INFO@ROK.BIZ</span>
      </div>
    </a>
  );
}

export const ROK_PRODUCTS_DATA = {
  sbaLoan: {
    productName: "SBA Loan",
    description: "An SBA loan is a government-backed loan that can be used for starting or expanding a business. The loan has certain requirements for eligibility, such as size standards, providing the ability to repay and a solid business purpose.",
    benefits: ["Refinance Existing Business Debt", "Government-Backed Funds", "Approved in 24–48 Hours", "Up to 25-Year Terms", "Amounts Up To $5 Million"],
    categoryLabel: "Top Industries",
    categories: ["Construction / Contracting", "Hospitality", "Retail", "Healthcare"],
    qualifications: [
      { label: "Years in Business", value: "3+ Years" },
      { label: "Cross Annual Sales", value: "$120,000+" },
      { label: "FICO Score", value: "675+" },
    ],
    paperwork: ["Signed Application", "6 Months Bank Statements", "3 Years Personal / Business Tax Returns", "Previous Year + YTD P&L and Balance Sheet"],
  },
  bridgeLoan: {
    productName: "Bridge Loan",
    description: "Bridge loans offer fast financing solutions for companies that need immediate funding to cover expenses, make purchases, or foster growth. See if a bridge loan is right for your business.",
    benefits: ["No Pre-Payment Penalties", "Same Day Funding", "Flexible Repayment Terms"],
    categoryLabel: "Top Industries",
    categories: ["Manufacturing", "Construction / Contracting", "Retail", "Healthcare"],
    qualifications: [
      { label: "Months in Business", value: "6+ Months" },
      { label: "Monthly Cross Sales", value: "$10,000+" },
      { label: "FICO Score", value: "No Min." },
    ],
    paperwork: ["Signed Application", "6 Months Business Bank Statements"],
  },
  creFinancing: {
    productName: "Commercial Real Estate Financing",
    description: "Commercial real estate is property intended for business use. This includes office buildings, retail locations, warehouses, and industrial facilities. Commercial real estate transactions involve buying, selling, or leasing these properties to support business activities.",
    benefits: ["Potential for Income Generation", "Appreciation", "Hedge Against Inflation", "Tax Advantages"],
    categoryLabel: "Property Types",
    categories: ["Office", "Warehouse", "Retail", "Owner-Occupied Commercial", "CRE Investment"],
    qualifications: [
      { label: "Down Payment", value: "Required" },
      { label: "Property Docs", value: "Necessary" },
      { label: "FICO Score", value: "650+" },
    ],
    paperwork: ["Signed Application", "6 Months Bank Statements", "Property Details and Address"],
  },
  businessLOC: {
    productName: "Business Line of Credit",
    description: "A business line of credit is a flexible financing option that allows businesses to borrow funds as needed. Interest is paid only on the borrowed amount. Once repaid, the credit becomes available again — a revolving form of credit.",
    benefits: ["Same Day Funding", "Cash Flow Management", "Flexible Repayment Terms", "Interest Only Paid on Amount Used", "Amounts Up To $5 Million"],
    categoryLabel: "Top Industries",
    categories: ["Healthcare", "Construction", "Retail", "Manufacturing", "Professional Services"],
    qualifications: [
      { label: "Months in Business", value: "6+ Months" },
      { label: "Monthly Gross Sales", value: "$10,000+" },
      { label: "FICO Score", value: "600+" },
    ],
    paperwork: ["Signed Application", "6 Months Bank Statements"],
  },
  workingCapital: {
    productName: "Working Capital Loan",
    description: "A Working Capital Loan is short-term financing designed to help maintain cash flow and cover a business's everyday operational expenses. Whether navigating seasonal fluctuations or seizing a growth opportunity, a working capital loan provides the necessary funds to keep operations running smoothly.",
    benefits: ["Same Day Funding", "Up To 10-Year Terms", "Amounts Up To $5 Million", "No Collateral Required", "No Use of Funds Limitations"],
    categoryLabel: "Top Industries",
    categories: ["Healthcare", "Restaurants", "Retail", "Auto Repair", "Construction"],
    qualifications: [
      { label: "Months in Business", value: "4+ Months" },
      { label: "Monthly Gross Sales", value: "$10,000+" },
      { label: "FICO Score", value: "No Min." },
    ],
    paperwork: ["Signed Application", "4 Months Bank Statements"],
  },
  smallBusinessLoan: {
    productName: "Small Business Loan",
    description: "A small business loan is any funding option specifically designed for a small business. Small business loans allow existing or newly established companies to borrow money from lenders. Each loan type exists to help entrepreneurs meet different goals.",
    benefits: ["Same Day Funding", "Up To 10-Year Terms", "Amounts Up To $5 Million", "No Use of Funds Limitations"],
    categoryLabel: "Top Industries",
    categories: ["Healthcare", "Restaurants", "Retail", "Auto Repair", "Construction"],
    qualifications: [
      { label: "Months in Business", value: "4+ Months" },
      { label: "Monthly Gross Sales", value: "$10,000+" },
      { label: "FICO Score", value: "660+" },
    ],
    paperwork: ["Signed Application", "4 Months Bank Statements"],
  },
  franchiseFinancing: {
    productName: "Franchise Financing",
    description: "Franchise financing is a way for franchisees to obtain funds to purchase and run a franchise business. Use of funds can include franchise fees, equipment, inventory, working capital, and down payments.",
    benefits: ["Flexible Terms", "Express Funding in As Little As 2 Days", "Up to 10-Year Terms", "Amounts up to $5 Million"],
    categoryLabel: "Top Industries",
    categories: ["Restaurant", "Construction / Contracting", "Professional Services", "Retail"],
    qualifications: [
      { label: "Months in Business", value: "6+ Months" },
      { label: "Monthly Gross Sales", value: "$10,000+" },
      { label: "FICO Score", value: "No Min." },
    ],
    paperwork: ["Signed Application", "4 Months Bank Statements", "Equipment Invoice if applicable"],
  },
};
