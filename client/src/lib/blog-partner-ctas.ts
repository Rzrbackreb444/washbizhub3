export type PartnerRec = {
  key: string;
  iconName: string;
  color: string;
  bgColor: string;
  label: string;
  desc: string;
  url: string;
  cta: string;
  testId: string;
  priority: number;
  cluster: string;
  trackAadvantage?: boolean;
};

export function scorePartnerCtas(ctx: string): PartnerRec[] {
  const scored: PartnerRec[] = [];

  // ── WashBizHub PLATFORM products (own paid features) ─────────────────────
  // These get +10 priority boost so they outrank affiliates when topic matches.

  const cleanbiScore = (ctx.match(/location|site.selection|demograph|neighborhood|market.analysis|competition|foot.traffic|area|locator|map.intelligence|score.a.location|cleanbi/g) || []).length
    + (/laundromat.for.sale|buying.a.laundromat|due.diligence/.test(ctx) ? 2 : 0);
  if (cleanbiScore > 0) {
    scored.push({
      key: "platform-cleanbi", iconName: "MapPin", color: "#22C55E", bgColor: "#22C55E",
      label: "Score any address in 30 seconds",
      desc: "CLEANBI Explorer scores any US address on 17 weighted factors — demographics, competition, traffic, income — and gives an A/B/C grade in seconds. Used by 10K+ buyers and brokers.",
      url: "/cleanbi-explorer",
      cta: "Score a Location Free", testId: "button-platform-cleanbi-cta",
      priority: cleanbiScore + 10, cluster: "platform-cleanbi",
    });
  }

  const vaultScore = (ctx.match(/used.equipment|equipment.value|appraisal|appraise|valuation.equipment|how.much.is.my.washer|machine.worth|buy.used|equipment.cost.estimate|fair.price.machine/g) || []).length
    + ((/equipment|washer|dryer/.test(ctx) && /worth|value|price|cost|appraisal/.test(ctx)) ? 2 : 0);
  if (vaultScore > 0) {
    scored.push({
      key: "platform-vault", iconName: "Wrench", color: "#C8A661", bgColor: "#C8A661",
      label: "Appraise any commercial machine free",
      desc: "Equipment Vault gives verified dealer pricing on 81 models across 15 brands — washers, dryers, coin systems. Get fair-market value, depreciation, and negotiation guidance instantly.",
      url: "/machine-scanner",
      cta: "Appraise Equipment Free", testId: "button-platform-vault-cta",
      priority: vaultScore + 10, cluster: "platform-vault",
    });
  }

  const acquisitionScore = (ctx.match(/due.diligence|buying.a.laundromat|buy.a.laundromat|acquisition|seller.financing|loi|letter.of.intent|business.plan|escrow|close.the.deal|exit.strategy.buy/g) || []).length
    + ((/laundromat.for.sale|broker|deal|listing/.test(ctx) && !/sell.your.laundromat/.test(ctx)) ? 1 : 0);
  if (acquisitionScore > 0) {
    scored.push({
      key: "platform-acquisition", iconName: "FileCheck", color: "#2BB5B2", bgColor: "#2BB5B2",
      label: "Skip $5K consultants — get the Acquisition Bundle",
      desc: "47-point due diligence checklist, AI-generated business plan, full CLEANBI report, and broker negotiation playbook. Used by 100+ first-time buyers. One-time $297.",
      url: "/laundromat-acquisition-system",
      cta: "Get the $297 Bundle", testId: "button-platform-acquisition-cta",
      priority: acquisitionScore + 10, cluster: "platform-acquisition",
    });
  }

  const serviceGuyScore = (ctx.match(/error.code|troubleshoot|repair|diagnose|broken|not.working|maintenance|preventive|service.call|fault|breakdown|fix.my.washer|fix.my.dryer/g) || []).length;
  if (serviceGuyScore > 0) {
    scored.push({
      key: "platform-serviceguy", iconName: "Wrench", color: "#2BB5B2", bgColor: "#2BB5B2",
      label: "Diagnose any error code free",
      desc: "Service Guy AI covers 81 commercial washer/dryer models across 15 brands. Enter an error code or symptom — get cause, fix steps, and parts list in seconds. Free tier available.",
      url: "/service-guy-ai",
      cta: "Diagnose a Machine", testId: "button-platform-serviceguy-cta",
      priority: serviceGuyScore + 10, cluster: "platform-serviceguy",
    });
  }

  // ── Affiliate partner CTAs (existing) ────────────────────────────────────

  const equipmentScore = (ctx.match(/equipment|washer|dryer|speed.queen|dexter|continental|machine|build.out|layout|install|size.wizard|square.foot|retool|upgrade/g) || []).length;
  const atmScore = (ctx.match(/atm|vending|ancillary|passive.income|passive.revenue|coin.operated/g) || []).length + (/revenue|profit|income|roi/.test(ctx) && !/financ|loan|fund/.test(ctx) ? 1 : 0);
  const sbaScore = (ctx.match(/sba|small.business.loan|government.loan/g) || []).length + (/buy.a.laundromat|acqui/.test(ctx) ? 1 : 0);
  const startupCreditScore = (ctx.match(/personal.credit|credit.score|first.laundromat|no.experience|getting.started/g) || []).length + (/startup|how.to.start|new.owner/.test(ctx) && !/equipment|machine|washer/.test(ctx) ? 1 : 0);
  const commercialREScore = (ctx.match(/commercial.real.estate|buy.a.building|mortgage|commercial.property/g) || []).length + (/real.estate/.test(ctx) && /financ|loan|fund/.test(ctx) ? 1 : 0);
  const workingCapitalScore = (ctx.match(/working.capital|bridge.loan|short.term.loan|merchant.cash|fast.fund|quick.fund|emergency.fund/g) || []).length + (/cash.flow/.test(ctx) && /fund|loan|financ/.test(ctx) ? 1 : 0);
  const generalFundingScore = /financ|fund|loan|capital|cost|afford/.test(ctx) && sbaScore === 0 && startupCreditScore === 0 && commercialREScore === 0 && workingCapitalScore === 0 ? 1 : 0;

  const isNonAAdvantageBrand = /speed.queen|huebsch|wascomat|adc|electrolux|alliance/i.test(ctx) && !/dexter|continental.girbau|maytag.commercial/i.test(ctx);

  if (equipmentScore > 0) {
    scored.push(isNonAAdvantageBrand ? {
      key: "equipment", iconName: "WashingMachine", color: "#EC2027", bgColor: "#EC2027",
      label: "Need equipment financing?",
      desc: "ROK Financial connects you with 75+ commercial lenders for equipment financing up to $50M+ — no minimum FICO, 15-second application, same-day pre-approval.",
      url: "https://go.mypartner.io/business-financing/?ref=001Qk00000KW1FBIA1",
      cta: "Get Equipment Financing", testId: "button-equipment-cta",
      priority: equipmentScore, cluster: "equipment",
    } : {
      key: "equipment", iconName: "WashingMachine", color: "#C8A661", bgColor: "#C8A661",
      label: "Need equipment?",
      desc: "Our partner AAdvantage Laundry Systems offers factory-direct pricing on Dexter, Continental Girbau, and Maytag Commercial equipment — including free store layout design and installation support.",
      url: "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry",
      cta: "Get a Free Quote", testId: "button-equipment-cta",
      priority: equipmentScore, cluster: "equipment",
      trackAadvantage: true,
    });
  }

  if (atmScore > 0) {
    scored.push({
      key: "atm", iconName: "DollarSign", color: "#2BB5B2", bgColor: "#2BB5B2",
      label: "Add $300-$800+/month in passive revenue.",
      desc: "ATMDepot offers free ATM placement for laundromats, discounted Genmega machines, free processing, and next-business-day deposits.",
      url: "https://atmdepot.com/laundromat",
      cta: "Learn About ATM Placement", testId: "button-atm-cta",
      priority: atmScore, cluster: "revenue",
    });
  }

  if (sbaScore > 0) {
    scored.push({
      key: "sba", iconName: "Landmark", color: "#51B37F", bgColor: "#51B37F",
      label: "Looking into SBA loans?",
      desc: "South End Capital is a $3.2B direct lender offering preferred SBA 7(a) financing up to $5M — including startup loans, with terms up to 25 years and rates from Prime + 2%.",
      url: "https://southendcapital.com/?rp=RP020811&sub_id=Laundromat",
      cta: "Check SBA Eligibility", testId: "button-sba-cta",
      priority: sbaScore, cluster: "funding",
    });
  }

  if (startupCreditScore > 0) {
    scored.push({
      key: "startup-credit", iconName: "CreditCard", color: "#8B5CF6", bgColor: "#8B5CF6",
      label: "Starting with personal credit?",
      desc: "Preferred Funding Group specializes in startup funding using personal credit — helping new laundromat owners secure $50K-$500K+ without business history.",
      url: "https://preferredfundinggroup.wufoo.com/forms/m13ntdpn1knxetg/",
      cta: "Pre-Qualify Now", testId: "button-startup-credit-cta",
      priority: startupCreditScore, cluster: "funding",
    });
  }

  if (commercialREScore > 0) {
    scored.push({
      key: "commercial-re", iconName: "Building2", color: "#EC2027", bgColor: "#EC2027",
      label: "Need commercial real estate financing?",
      desc: "ROK Financial connects you with 75+ commercial lenders for CRE acquisitions up to $50M+, term loans, and AR financing — no minimum FICO, same-day pre-approval.",
      url: "https://go.mypartner.io/business-financing/?ref=001Qk00000KW1FBIA1",
      cta: "Apply in 15 Seconds", testId: "button-commercial-re-cta",
      priority: commercialREScore, cluster: "funding",
    });
  }

  if (workingCapitalScore > 0) {
    scored.push({
      key: "working-capital", iconName: "Banknote", color: "#1D70BE", bgColor: "#1D70BE",
      label: "Need fast working capital?",
      desc: "Advance Funds Network offers business funding with a simple application, no minimum FICO, and same-day funding available — for working capital, credit lines, and more.",
      url: "https://app.advancefundsnetwork.com/application/fTMyY7nfzjTZZr4gctbHl11FxLJ2?partner=OEO602XAIiZkhill7WmMwJ7NEfB3",
      cta: "Start Application", testId: "button-working-capital-cta",
      priority: workingCapitalScore, cluster: "funding",
    });
  }

  if (generalFundingScore > 0) {
    scored.push({
      key: "general-funding", iconName: "Landmark", color: "#51B37F", bgColor: "#51B37F",
      label: "Exploring financing options?",
      desc: "South End Capital is a $3.2B direct lender and financing marketplace offering SBA loans, equipment financing, commercial real estate, credit lines, and fast capital — all from one platform.",
      url: "https://southendcapital.com/?rp=RP020811&sub_id=Laundromat",
      cta: "See Financing Options", testId: "button-general-funding-cta",
      priority: generalFundingScore, cluster: "funding",
    });
  }

  scored.sort((a, b) => b.priority - a.priority);
  const seen = new Set<string>();
  const limited: PartnerRec[] = [];
  for (const r of scored) {
    if (limited.length >= 3) break;
    if (r.cluster === "funding" && seen.has("funding")) continue;
    seen.add(r.cluster);
    limited.push(r);
  }
  return limited;
}

export function buildPostContext(post: {
  category?: string | null;
  tags?: unknown;
  slug?: string | null;
  title?: string | null;
}): string {
  const cat = (post.category || "").toLowerCase();
  const tagStr = (Array.isArray(post.tags) ? (post.tags as string[]) : []).join(" ").toLowerCase();
  const slugStr = (post.slug || "").toLowerCase();
  const titleStr = (post.title || "").toLowerCase();
  return `${cat} ${tagStr} ${slugStr} ${titleStr}`;
}

export type SidebarCtaConfig = {
  url: string;
  label: string;
  sub: string;
  color: string;
  iconName: string;
  cta: string;
  trackAadvantage?: boolean;
};

export function getSidebarCta(ctx: string): SidebarCtaConfig | null {
  // ── Prefer WashBizHub PLATFORM products when topic matches ──────────────
  const isAcquisition = /due.diligence|buying.a.laundromat|buy.a.laundromat|acquisition|seller.financing|loi|letter.of.intent|escrow/.test(ctx);
  const isLocation = /location|site.selection|demograph|neighborhood|market.analysis|competition|foot.traffic|locator|cleanbi/.test(ctx);
  const isEquipmentValue = /used.equipment|equipment.value|appraisal|appraise|machine.worth|buy.used|fair.price.machine/.test(ctx)
    || (/equipment|washer|dryer/.test(ctx) && /worth|value|appraisal/.test(ctx));
  const isDiagnostic = /error.code|troubleshoot|diagnose|broken|not.working|fix.my.washer|fix.my.dryer|service.call|fault/.test(ctx);

  if (isAcquisition) return { url: "/laundromat-acquisition-system", label: "Acquisition System — $297", sub: "Due diligence + business plan + CLEANBI report", color: "#2BB5B2", iconName: "FileCheck", cta: "Get the Bundle" };
  if (isEquipmentValue) return { url: "/machine-scanner", label: "Equipment Vault — Free Appraisal", sub: "Verified pricing on 81 models", color: "#C8A661", iconName: "Wrench", cta: "Appraise Free" };
  if (isDiagnostic) return { url: "/service-guy-ai", label: "Service Guy AI — Diagnose Free", sub: "81 models, 15 brands, error codes", color: "#2BB5B2", iconName: "Wrench", cta: "Diagnose Now" };
  if (isLocation) return { url: "/cleanbi-explorer", label: "CLEANBI — Score Any Address", sub: "17-factor location grade in 30 sec", color: "#22C55E", iconName: "MapPin", cta: "Score Free" };

  // ── Fall through to affiliate partner CTAs ──────────────────────────────
  const isEquipment = /equipment|washer|dryer|speed.queen|dexter|continental|machine|build.out|retool|upgrade/.test(ctx);
  const isSba = /sba|small.business.loan|government.loan/.test(ctx) || (/buy.a.laundromat|acqui/.test(ctx) && /financ|loan|fund/.test(ctx));
  const isStartupCredit = /personal.credit|credit.score|first.laundromat|no.experience|getting.started/.test(ctx);
  const isCommercialRE = /commercial.real.estate|buy.a.building|mortgage|commercial.property/.test(ctx);
  const isWorkingCapital = /working.capital|bridge.loan|merchant.cash|fast.fund|emergency.fund/.test(ctx);
  const isGeneralFinancing = /financ|fund|loan|capital|cost|afford/.test(ctx);

  if (isEquipment) {
    const isNonAAdvantage = /speed.queen|huebsch|wascomat|adc|electrolux|alliance/i.test(ctx) && !/dexter|continental.girbau|maytag.commercial/i.test(ctx);
    return isNonAAdvantage
      ? { url: "https://go.mypartner.io/business-financing/?ref=001Qk00000KW1FBIA1", label: "Equipment Financing", sub: "ROK Financial — 75+ lenders", color: "#EC2027", iconName: "WashingMachine", cta: "Get Financing" }
      : { url: "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry", label: "Free Equipment Quote", sub: "Factory-direct from AAdvantage", color: "#C8A661", iconName: "WashingMachine", cta: "Get Quote", trackAadvantage: true };
  }

  if (isSba || isStartupCredit || isCommercialRE || isWorkingCapital || isGeneralFinancing) {
    if (isSba) return { url: "https://southendcapital.com/?rp=RP020811&sub_id=Laundromat", label: "SBA Loan Pre-Qualification", sub: "South End Capital — up to $5M", color: "#51B37F", iconName: "Landmark", cta: "Apply Now" };
    if (isStartupCredit) return { url: "https://preferredfundinggroup.wufoo.com/forms/m13ntdpn1knxetg/", label: "Startup Funding Application", sub: "Preferred Funding Group", color: "#8B5CF6", iconName: "CreditCard", cta: "Apply Now" };
    if (isCommercialRE) return { url: "https://go.mypartner.io/business-financing/?ref=001Qk00000KW1FBIA1", label: "Commercial RE up to $50M+", sub: "ROK Financial — 75+ lenders", color: "#EC2027", iconName: "Building2", cta: "Apply Now" };
    if (isWorkingCapital) return { url: "https://app.advancefundsnetwork.com/application/fTMyY7nfzjTZZr4gctbHl11FxLJ2?partner=OEO602XAIiZkhill7WmMwJ7NEfB3", label: "Working Capital Application", sub: "Advance Funds Network", color: "#1D70BE", iconName: "Banknote", cta: "Apply Now" };
    return { url: "https://southendcapital.com/?rp=RP020811&sub_id=Laundromat", label: "Explore Financing Options", sub: "South End Capital — all-in-one", color: "#51B37F", iconName: "Landmark", cta: "Apply Now" };
  }

  return null;
}
