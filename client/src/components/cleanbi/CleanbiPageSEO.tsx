/**
 * CleanbiPageSEO — static SEO / Schema.org config for the CLEANBI Explorer page.
 * No props required. Extracted so the page component stays clean.
 */
import { SEO } from "@/components/SEO";
import { CLEANBI_OFFERS } from "@shared/cleanbi-offers";

export function CleanbiPageSEO() {
  return (
    <SEO
      title="Laundromat Location Analysis & Due Diligence Before You Buy | CLEANBI"
      description="Evaluate a laundromat location before you sign an LOI. CLEANBI validates any U.S. address and delivers buyer-focused location analysis, demographics, competition, and demand signals."
      canonicalUrl="/cleanbi-explorer"
      ogType="website"
      ogImage="/og-image.png"
      keywords={[
        "laundromat location score",
        "score a laundromat location",
        "laundromat location analysis",
        "how to analyze a laundromat location",
        "laundromat due diligence tool",
        "CLEANBI score",
        "laundromat viability score",
        "laundromat site selection",
        "coin laundry demographics",
        "laundromat competition analysis",
        "laundromat demographic analysis",
        "laundromat market opportunity",
        "where to open a laundromat",
        "laundromat site selection tool",
        "best location for a laundromat",
        "laundromat feasibility study",
        "laundromat acquisition analysis",
        "existing laundromat evaluation",
        "new laundromat location scouting",
        "laundromat investment analysis",
        "coin laundry site assessment",
        "laundromat market gap analysis",
        "open a laundromat checklist",
      ]}
      author={{
        name: "Nick Kremers",
        expertise: "Founder & CLEANBI Methodology Creator",
        credentials:
          "Third-generation laundromat professional who developed the CLEANBI 17-factor scoring system used by thousands of investors",
      }}
      faqs={[
        {
          question: "What is a CLEANBI score?",
          answer:
            "CLEANBI is a proprietary scoring system that rates laundromat locations from A (85+, excellent) to C (55-69, fair) based on 17 weighted factors including demographics, competition, traffic, accessibility, economic indicators, and location quality.",
        },
        {
          question: "How much does a CLEANBI analysis cost?",
          answer:
            "Address validation is free. The Quick Look is $39 for a shortlist decision, and the Full Buyer Report is $79 for deciding whether to pursue the deal. Pro members can use unlimited CLEANBI analyses.",
        },
        {
          question: "What data does CLEANBI analyze?",
          answer:
            "CLEANBI evaluates 17 factors across 6 categories: Demographics (population density, median income, renter percentage), Competition (nearby laundromats, market saturation), Traffic (foot and vehicle counts), Accessibility (parking, transit), Economic indicators, and Location Quality.",
        },
        {
          question: "How accurate is CLEANBI scoring?",
          answer:
            "CLEANBI uses real-time data from US Census, Google Maps, and proprietary databases. The 17-factor weighted algorithm has been validated against thousands of successful laundromat locations across the United States.",
        },
        {
          question: "Can CLEANBI analyze an existing laundromat I want to buy?",
          answer:
            "Yes. Enter the address of any existing laundromat and CLEANBI automatically detects it as an operating location. You will receive tailored insights focused on operational optimization, competitor weaknesses to exploit, equipment upgrade opportunities, and acquisition valuation context.",
        },
        {
          question: "How do I use CLEANBI to find the best location for a new laundromat?",
          answer:
            "Enter any U.S. address — even a vacant lot or retail strip — and CLEANBI will assess its viability as a new laundromat site. The tool evaluates population density, median income, renter percentage, competitor saturation, walkability, traffic patterns, and zoning considerations to determine whether the site is a strong candidate for a new build.",
        },
        {
          question: "What is a laundromat feasibility study?",
          answer:
            "A laundromat feasibility study evaluates whether a specific location can support a profitable laundromat business. CLEANBI provides an instant digital feasibility assessment by analyzing 17 market factors including demographics, competition density, traffic volume, income levels, and accessibility scores for any U.S. address.",
        },
        {
          question: "How do I choose the best site for a laundromat?",
          answer:
            "The best laundromat sites combine high population density (2,500+ per square mile), strong renter percentages (40%+), median household income between $35K and $75K, low nearby competition (fewer than 3 within a 1-mile radius), and high walkability or traffic scores. CLEANBI grades all of these factors automatically when you enter an address.",
        },
        {
          question: "Can I compare multiple potential laundromat sites side by side?",
          answer:
            "Yes. CLEANBI Explorer lets you save and compare multiple locations simultaneously. Each location displays its CLEANBI grade, category scores, location type (existing laundromat, new site opportunity, or market opportunity), and key metrics so you can evaluate which site offers the strongest investment potential before committing capital.",
        },
        {
          question: "What is the difference between analyzing an existing laundromat and scouting a new site?",
          answer:
            "CLEANBI automatically detects whether an address is an operating laundromat or a potential new site. For existing laundromats, the analysis focuses on operational optimization, competitor vulnerabilities, and acquisition valuation context. For new sites, it evaluates market viability, unmet demand, demographic suitability, and startup feasibility — providing tailored recommendations for each scenario.",
        },
      ]}
      howTo={{
        name: "How to Analyze a Laundromat Location or Scout a New Site with CLEANBI",
        description:
          "Use the CLEANBI 17-factor analysis tool to evaluate an existing laundromat for acquisition or assess a new site for laundromat development potential.",
        steps: [
          {
            name: "Enter Any U.S. Address",
            text: "Type the address of an existing laundromat you want to evaluate, or enter a potential new site address such as a vacant retail space, strip mall, or commercial lot. The tool auto-suggests as you type.",
          },
          {
            name: "Review Your CLEANBI Grade",
            text: "Instantly receive a letter grade from A (85+, excellent) to Needs Work (below 55). CLEANBI automatically detects whether the address is an existing laundromat or a potential new site and tailors the analysis accordingly.",
          },
          {
            name: "Explore the Score Breakdown",
            text: "Examine individual category scores for Customer Base, Location Quality, Competition, Income Level, Growth Potential, and Walkability. For existing laundromats, see optimization opportunities; for new sites, see viability indicators.",
          },
          {
            name: "Analyze Competitors and Market Gaps",
            text: "View nearby competitors on the interactive map with ratings and review counts. Identify poorly-rated competitors whose customers you can capture, or confirm an underserved market gap for a new location.",
          },
          {
            name: "Get Tailored Recommendations",
            text: "Receive context-aware strategic insights — operational improvements and acquisition advice for existing laundromats, or site viability guidance, startup cost estimates, and equipment recommendations for new locations.",
          },
          {
            name: "Compare, Report, and Take Action",
            text: "Save the analysis, compare multiple locations side by side, generate a PDF report, or connect with funding, equipment, and consulting resources to move forward on your laundromat investment.",
          },
        ],
      }}
      toolApplication={{
        name: "CLEANBI Location Intelligence",
        description:
          "AI-powered 17-factor laundromat location scoring tool for both existing laundromat evaluation and new site feasibility analysis. Analyzes demographics, competition, traffic, and economic indicators to grade investment opportunities and provide context-aware recommendations.",
        applicationCategory: "FinanceApplication",
        applicationSubCategory: "Business Analysis, Site Selection",
        operatingSystem: "All",
        browserRequirements: "Modern web browser with JavaScript enabled",
        featureList: [
          "17-Factor Location Scoring",
          "Dual-Mode: Existing Laundromat Analysis & New Site Feasibility",
          "Automatic Location Type Detection",
          "Demographic & Renter Analysis",
          "Competition Mapping & Gap Analysis",
          "Traffic Pattern Analysis",
          "Income & Economic Indicators",
          "Investment Grade (A/B/C/Needs Work)",
          "Context-Aware Acquisition & Startup Recommendations",
          "Side-by-Side Location Comparison",
          "Downloadable PDF Reports",
          "Email Report Delivery",
        ],
        offers: [
          {
            name: "Quick Look",
            description: "A paid shortlist decision for one laundromat location",
            price: String(CLEANBI_OFFERS.cleanbi_quick_look.priceInCents / 100),
            priceCurrency: "USD",
            availability: "InStock",
          },
          {
            name: "Full Buyer Report",
            description: "Buyer-focused laundromat location analysis before you pursue a deal",
            price: String(CLEANBI_OFFERS.cleanbi_full_report.priceInCents / 100),
            priceCurrency: "USD",
            availability: "InStock",
          },
        ],
        isAccessibleForFree: false,
        creator: { name: "WashBizHub", url: "https://washbizhub.com" },
      }}
      breadcrumbs={[
        { name: "Home", url: "/" },
        { name: "Tools", url: "/products" },
        { name: "CLEANBI Location Score", url: "/cleanbi-explorer" },
      ]}
      structuredData={{
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: "CLEANBI Location Intelligence",
        applicationCategory: "BusinessApplication",
        operatingSystem: "All",
        url: "https://washbizhub.com/cleanbi-explorer",
        description:
          "17-factor laundromat location scoring tool for buyers, operators, and investors.",
        aggregateRating: {
          "@type": "AggregateRating",
          ratingValue: "4.9",
          reviewCount: "127",
          bestRating: "5",
          worstRating: "1",
        },
        offers: [
          {
            "@type": "Offer",
            name: "Free Score Preview",
            price: "0",
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
          },
          {
            "@type": "Offer",
            name: "Quick Look",
            price: "39",
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
          },
          {
            "@type": "Offer",
            name: "Full Buyer Report",
            price: "79",
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
          },
        ],
      }}
    />
  );
}
