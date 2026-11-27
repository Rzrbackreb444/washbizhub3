import { useEffect, useMemo, useState } from "react";
import { useRoute, Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Printer, FileText } from "lucide-react";
import { SEO } from "@/components/SEO";

type DocType = "loi" | "nda" | "apa" | "lease-assignment";

interface FieldDef { key: string; label: string; placeholder?: string; multiline?: boolean; default?: string; }

interface DocSpec { name: string; subtitle: string; fields: FieldDef[]; render: (v: Record<string, string>) => JSX.Element; }

const TODAY = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

const SPECS: Record<DocType, DocSpec> = {
  loi: {
    name: "Letter of Intent",
    subtitle: "Non-binding LOI for the acquisition of a laundromat business.",
    fields: [
      { key: "buyerName", label: "Buyer (legal name)", placeholder: "Acme Holdings, LLC" },
      { key: "buyerAddress", label: "Buyer address", placeholder: "123 Main St, City, ST 00000" },
      { key: "sellerName", label: "Seller (legal name)", placeholder: "Sunny Suds Laundromat, Inc." },
      { key: "sellerAddress", label: "Seller address", placeholder: "456 Wash Ave, City, ST 00000" },
      { key: "businessName", label: "Business name (DBA)", placeholder: "Sunny Suds Laundromat" },
      { key: "businessAddress", label: "Business address" },
      { key: "purchasePrice", label: "Purchase price ($)", placeholder: "425000" },
      { key: "earnestMoney", label: "Earnest money ($)", placeholder: "10000" },
      { key: "diligenceDays", label: "Diligence period (days)", placeholder: "45", default: "45" },
      { key: "exclusivityDays", label: "Exclusivity period (days)", placeholder: "60", default: "60" },
      { key: "closingDays", label: "Target closing (days from acceptance)", placeholder: "90", default: "90" },
      { key: "contingencies", label: "Key contingencies", multiline: true, placeholder: "SBA 7(a) financing approval; satisfactory financial diligence; clean lease assignment; equipment inspection; …" },
    ],
    render: (v) => (
      <>
        <H>Letter of Intent</H>
        <p className="mb-3">Date: {TODAY}</p>
        <p className="mb-4"><strong>From:</strong> {v.buyerName || "[Buyer]"}, {v.buyerAddress || "[Buyer address]"}</p>
        <p className="mb-4"><strong>To:</strong> {v.sellerName || "[Seller]"}, {v.sellerAddress || "[Seller address]"}</p>
        <p className="mb-4">RE: Proposed Acquisition of {v.businessName || "[Business Name]"} located at {v.businessAddress || "[Business address]"} (the "<em>Business</em>")</p>
        <p className="mb-3">Dear Seller,</p>
        <p className="mb-3">This non-binding Letter of Intent ("<em>LOI</em>") sets forth the principal terms upon which {v.buyerName || "[Buyer]"} ("<em>Buyer</em>") proposes to acquire substantially all of the assets of the Business from {v.sellerName || "[Seller]"} ("<em>Seller</em>"). This LOI is intended to facilitate negotiation of a definitive Asset Purchase Agreement ("<em>APA</em>") and is not legally binding except for sections noted below.</p>
        <Sec n="1. Purchase Price">Total cash consideration of <strong>${v.purchasePrice || "[Purchase Price]"}</strong>, payable at closing, subject to customary working-capital and inventory adjustments.</Sec>
        <Sec n="2. Earnest Money">Buyer shall deposit <strong>${v.earnestMoney || "[Earnest Money]"}</strong> with a mutually agreed escrow agent within five (5) business days of execution, refundable during the diligence period.</Sec>
        <Sec n="3. Assets Included">All operating assets of the Business: equipment, inventory, supplies, customer records, telephone numbers, websites, social accounts, transferable permits, and goodwill. Excluded: cash on hand, accounts receivable as of closing, and Seller's personal property.</Sec>
        <Sec n="4. Due Diligence">A diligence period of <strong>{v.diligenceDays || "45"} days</strong> from execution. Seller shall provide: 3 years of financials, tax returns, equipment service history, lease, payroll, vendor contracts, utility bills, and any environmental reports.</Sec>
        <Sec n="5. Exclusivity (binding)">For <strong>{v.exclusivityDays || "60"} days</strong> from execution, Seller shall not solicit, entertain, or negotiate any other offer for the Business. This Section 5 is legally binding.</Sec>
        <Sec n="6. Closing">Target closing within <strong>{v.closingDays || "90"} days</strong> of acceptance, subject to satisfaction of contingencies.</Sec>
        <Sec n="7. Contingencies">{v.contingencies || "SBA 7(a) financing; satisfactory diligence; clean lease assignment; equipment inspection."}</Sec>
        <Sec n="8. Confidentiality (binding)">All information shared in connection with this transaction is confidential. The parties shall execute a Mutual NDA concurrently. This Section 8 is legally binding.</Sec>
        <Sec n="9. Expenses">Each party bears its own legal, accounting, and advisory fees.</Sec>
        <Sec n="10. Non-Binding">Except for Sections 5 and 8, this LOI is non-binding and creates no obligation to proceed. A binding obligation arises only upon execution of the APA.</Sec>
        <SignatureBlock buyerName={v.buyerName} sellerName={v.sellerName} />
      </>
    ),
  },
  nda: {
    name: "Mutual Non-Disclosure Agreement",
    subtitle: "Mutual NDA covering financials, customer data, and operating playbooks.",
    fields: [
      { key: "partyA", label: "Party A (legal name)" },
      { key: "partyAAddress", label: "Party A address" },
      { key: "partyB", label: "Party B (legal name)" },
      { key: "partyBAddress", label: "Party B address" },
      { key: "purpose", label: "Purpose of disclosure", multiline: true, placeholder: "Evaluation of a potential acquisition of the Laundromat business operated by Party B." },
      { key: "termYears", label: "Confidentiality term (years)", default: "3", placeholder: "3" },
      { key: "governingState", label: "Governing law (state)", placeholder: "Texas" },
    ],
    render: (v) => (
      <>
        <H>Mutual Non-Disclosure Agreement</H>
        <p className="mb-3">Effective Date: {TODAY}</p>
        <p className="mb-4">This Mutual Non-Disclosure Agreement ("<em>Agreement</em>") is entered into by and between <strong>{v.partyA || "[Party A]"}</strong> ({v.partyAAddress || "[Party A address]"}) and <strong>{v.partyB || "[Party B]"}</strong> ({v.partyBAddress || "[Party B address]"}), each a "Party" and together the "Parties".</p>
        <Sec n="1. Purpose">{v.purpose || "Evaluation of a potential business transaction between the Parties."} (the "<em>Purpose</em>").</Sec>
        <Sec n="2. Confidential Information">"Confidential Information" means any non-public information disclosed in writing, orally, or by inspection, including financial statements, customer lists, supplier terms, equipment data, pricing, marketing strategies, employee information, source code, and trade secrets.</Sec>
        <Sec n="3. Obligations">Each Party shall (a) use Confidential Information solely for the Purpose; (b) protect it with the same care as its own confidential information (and not less than reasonable care); (c) limit access to its employees, advisors, and lenders with a need to know who are bound by similar obligations.</Sec>
        <Sec n="4. Exclusions">Obligations do not apply to information that (a) is or becomes public other than through breach; (b) was known prior without obligation; (c) is independently developed; or (d) is rightfully received from a third party.</Sec>
        <Sec n="5. Required Disclosure">If compelled by law, the Receiving Party shall give prompt notice and reasonable cooperation to seek a protective order.</Sec>
        <Sec n="6. Term">Obligations survive for <strong>{v.termYears || "3"} year(s)</strong> from disclosure; for trade secrets, for as long as they remain trade secrets under applicable law.</Sec>
        <Sec n="7. No License">No license or assignment of intellectual property is granted by this Agreement.</Sec>
        <Sec n="8. Remedies">Breach may cause irreparable harm; the non-breaching Party may seek injunctive relief in addition to damages and reasonable attorneys' fees.</Sec>
        <Sec n="9. Governing Law">This Agreement is governed by the laws of the State of {v.governingState || "[State]"}, without regard to conflicts of laws.</Sec>
        <Sec n="10. Entire Agreement">This is the entire agreement on its subject and supersedes prior understandings. Modifications must be in writing signed by both Parties.</Sec>
        <SignatureBlock buyerName={v.partyA} sellerName={v.partyB} buyerLabel="Party A" sellerLabel="Party B" />
      </>
    ),
  },
  apa: {
    name: "Asset Purchase Agreement",
    subtitle: "Definitive APA template for an asset-based laundromat acquisition.",
    fields: [
      { key: "buyerName", label: "Buyer" },
      { key: "sellerName", label: "Seller" },
      { key: "businessName", label: "Business name" },
      { key: "businessAddress", label: "Business address" },
      { key: "purchasePrice", label: "Purchase price ($)" },
      { key: "depositAmount", label: "Deposit at signing ($)" },
      { key: "closingDate", label: "Target closing date" },
      { key: "nonCompeteYears", label: "Seller non-compete (years)", default: "3" },
      { key: "nonCompeteRadiusMiles", label: "Non-compete radius (miles)", default: "5" },
      { key: "trainingDays", label: "Seller transition / training period (days)", default: "30" },
      { key: "governingState", label: "Governing law (state)" },
    ],
    render: (v) => (
      <>
        <H>Asset Purchase Agreement</H>
        <p className="mb-3">Effective Date: {TODAY}</p>
        <p className="mb-4">This Asset Purchase Agreement ("<em>Agreement</em>") is by and between <strong>{v.sellerName || "[Seller]"}</strong> ("<em>Seller</em>") and <strong>{v.buyerName || "[Buyer]"}</strong> ("<em>Buyer</em>") for the purchase of the assets of <strong>{v.businessName || "[Business]"}</strong> located at {v.businessAddress || "[Address]"} (the "<em>Business</em>").</p>
        <Sec n="1. Purchase and Sale of Assets">Seller shall sell, convey, and assign to Buyer, free and clear of all liens, all of the assets used in the operation of the Business, including: (a) tangible personal property and equipment; (b) inventory and supplies; (c) customer lists and records; (d) phone numbers, domain names, social media accounts; (e) all transferable permits and licenses; (f) goodwill; and (g) the right to use the trade name (the "<em>Assets</em>"). Excluded: cash, accounts receivable as of Closing, and Seller's personal items.</Sec>
        <Sec n="2. Excluded Liabilities">Buyer assumes no liabilities of Seller other than those expressly assumed under a separate Assignment and Assumption Agreement. Seller retains all pre-Closing liabilities, taxes, employee obligations, and litigation.</Sec>
        <Sec n="3. Purchase Price">Total purchase price of <strong>${v.purchasePrice || "[Purchase Price]"}</strong>, payable: (a) deposit of <strong>${v.depositAmount || "[Deposit]"}</strong> at signing into escrow; (b) balance at Closing by wire transfer.</Sec>
        <Sec n="4. Allocation">The Purchase Price shall be allocated among the Assets per IRS Form 8594, to be agreed prior to Closing.</Sec>
        <Sec n="5. Closing">Closing shall occur on or about <strong>{v.closingDate || "[Closing Date]"}</strong> at a mutually agreed location, subject to satisfaction or waiver of the conditions in Sections 8 and 9.</Sec>
        <Sec n="6. Seller's Representations and Warranties">Seller represents and warrants that: (a) it is duly organized and has full authority; (b) the Assets are owned free and clear; (c) the financial statements delivered are true and correct in all material respects; (d) all taxes are paid through Closing; (e) the Business is in compliance with applicable laws; (f) there is no litigation, threatened or pending; (g) all material contracts have been disclosed; (h) all equipment is in good operating condition; (i) the lease is in good standing.</Sec>
        <Sec n="7. Buyer's Representations and Warranties">Buyer represents that: (a) it is duly organized; (b) it has authority to execute this Agreement; (c) it has sufficient funds (or financing commitment) to close.</Sec>
        <Sec n="8. Conditions to Buyer's Obligation">(a) Reps and warranties true at Closing; (b) lease assignment and landlord consent obtained; (c) financing approval; (d) no material adverse change; (e) all consents obtained.</Sec>
        <Sec n="9. Conditions to Seller's Obligation">(a) Reps and warranties true at Closing; (b) Buyer has paid the Purchase Price; (c) all closing deliverables executed.</Sec>
        <Sec n="10. Indemnification">Each Party shall indemnify the other for breaches of representations, warranties, and covenants. Survival period: 18 months for general reps; statute of limitations for tax and fundamental reps. Cap: 100% of Purchase Price for fundamental reps; 15% for general reps.</Sec>
        <Sec n="11. Non-Compete">For <strong>{v.nonCompeteYears || "3"} years</strong> following Closing, Seller and its principals shall not own, operate, consult for, or invest in any laundromat or coin-laundry business within a <strong>{v.nonCompeteRadiusMiles || "5"}-mile radius</strong> of the Business location.</Sec>
        <Sec n="12. Transition Services">Seller shall provide on-site training and transition support for <strong>{v.trainingDays || "30"} days</strong> post-Closing at no additional cost.</Sec>
        <Sec n="13. Governing Law; Disputes">This Agreement is governed by the laws of {v.governingState || "[State]"}. Disputes shall be resolved by binding arbitration in {v.governingState || "[State]"} under JAMS rules.</Sec>
        <Sec n="14. Entire Agreement">This Agreement, together with the schedules and ancillary documents, constitutes the entire agreement and supersedes all prior negotiations.</Sec>
        <SignatureBlock buyerName={v.buyerName} sellerName={v.sellerName} />
      </>
    ),
  },
  "lease-assignment": {
    name: "Lease Assignment & Consent",
    subtitle: "Assignment of an existing commercial lease, with landlord consent and Seller release.",
    fields: [
      { key: "landlordName", label: "Landlord (legal name)" },
      { key: "tenantName", label: "Current Tenant (Assignor / Seller)" },
      { key: "assigneeName", label: "New Tenant (Assignee / Buyer)" },
      { key: "premisesAddress", label: "Premises address" },
      { key: "leaseDate", label: "Original lease date", placeholder: "March 15, 2019" },
      { key: "assignmentDate", label: "Effective date of assignment", placeholder: "Closing date" },
      { key: "remainingTerm", label: "Remaining lease term (months)" },
      { key: "rentPerMonth", label: "Current monthly rent ($)" },
      { key: "securityDeposit", label: "Security deposit on file ($)" },
    ],
    render: (v) => (
      <>
        <H>Assignment of Lease, Consent of Landlord, and Release</H>
        <p className="mb-3">Date: {TODAY}</p>
        <p className="mb-4">This Assignment is made among <strong>{v.landlordName || "[Landlord]"}</strong> ("<em>Landlord</em>"), <strong>{v.tenantName || "[Assignor]"}</strong> ("<em>Assignor</em>"), and <strong>{v.assigneeName || "[Assignee]"}</strong> ("<em>Assignee</em>"), with respect to the Lease dated {v.leaseDate || "[Lease Date]"} for the premises at {v.premisesAddress || "[Premises]"} (the "<em>Lease</em>").</p>
        <Sec n="1. Assignment">Effective <strong>{v.assignmentDate || "[Effective Date]"}</strong> (the "Effective Date"), Assignor assigns and transfers to Assignee all right, title, and interest of Assignor in and under the Lease, including the remaining term of <strong>{v.remainingTerm || "[Months]"} months</strong>, all options, and all security deposits.</Sec>
        <Sec n="2. Assumption">Assignee accepts the assignment and agrees to assume and perform all obligations of the Tenant under the Lease accruing from and after the Effective Date, including monthly rent of <strong>${v.rentPerMonth || "[Rent]"}</strong> and all other charges, taxes, and obligations.</Sec>
        <Sec n="3. Security Deposit">Landlord acknowledges holding a security deposit of <strong>${v.securityDeposit || "[Deposit]"}</strong>, which shall be credited to Assignee from and after the Effective Date.</Sec>
        <Sec n="4. Landlord Consent">Landlord hereby consents to the assignment under Section 1 and confirms that (a) the Lease is in full force and effect, (b) Assignor is not in default, and (c) no rent or other amount is past due as of the Effective Date.</Sec>
        <Sec n="5. Release of Assignor">Effective on the Effective Date, Landlord releases Assignor and its principals, guarantors, and affiliates from all liabilities and obligations under the Lease arising on or after the Effective Date.</Sec>
        <Sec n="6. Estoppel">Landlord further confirms: there are no pending claims or notices of default; there have been no oral modifications; the Lease attached as Exhibit A is the complete and current Lease.</Sec>
        <Sec n="7. Continuing Obligations">Assignor remains responsible for any obligation accruing prior to the Effective Date.</Sec>
        <Sec n="8. Counterparts; Electronic Signatures">May be executed in counterparts; electronic signatures have the same effect as originals.</Sec>
        <div className="mt-8 grid sm:grid-cols-3 gap-6">
          <SigBlock label="Landlord" name={v.landlordName} />
          <SigBlock label="Assignor (Seller)" name={v.tenantName} />
          <SigBlock label="Assignee (Buyer)" name={v.assigneeName} />
        </div>
      </>
    ),
  },
};

function H({ children }: { children: React.ReactNode }) {
  return <h1 className="text-2xl font-bold uppercase tracking-wider text-center mb-6 text-black">{children}</h1>;
}
function Sec({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <div className="mb-3">
      <p className="leading-relaxed"><strong>{n}.</strong> {children}</p>
    </div>
  );
}
function SignatureBlock({ buyerName, sellerName, buyerLabel = "Buyer", sellerLabel = "Seller" }: { buyerName?: string; sellerName?: string; buyerLabel?: string; sellerLabel?: string }) {
  return (
    <div className="mt-10 grid sm:grid-cols-2 gap-8">
      <SigBlock label={buyerLabel} name={buyerName} />
      <SigBlock label={sellerLabel} name={sellerName} />
    </div>
  );
}
function SigBlock({ label, name }: { label: string; name?: string }) {
  return (
    <div>
      <div className="border-b border-black pb-1 mb-1 min-h-[24px]">&nbsp;</div>
      <div className="text-xs">{label}: {name || "_____________________"}</div>
      <div className="text-xs mt-3">Signature: ________________________</div>
      <div className="text-xs mt-2">Print name: ________________________</div>
      <div className="text-xs mt-2">Title: ________________________</div>
      <div className="text-xs mt-2">Date: ________________________</div>
    </div>
  );
}

export default function LegalDocPage() {
  const [, params] = useRoute("/legal-doc/:type");
  const type = (params?.type || "loi") as DocType;
  const spec = SPECS[type];

  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!spec) return;
    const init: Record<string, string> = {};
    spec.fields.forEach((f) => { init[f.key] = f.default || ""; });
    setValues(init);
  }, [type]);

  const filled = useMemo(() => spec?.render(values), [values, type]);

  if (!spec) {
    return (
      <div className="min-h-screen bg-[#0A1628] text-white flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-white/70 mb-4">Unknown document type.</p>
          <Link href="/acquisition-legal-pack"><Button data-testid="link-pack">Back to Legal Pack</Button></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A1628] text-white print:bg-white print:text-black">
      <SEO
        title={`${spec.name} Template — Laundromat Acquisition | WashBizHub`}
        description={spec.subtitle}
        canonicalUrl={`https://washbizhub.com/legal-doc/${type}`}
      />

      <header className="border-b border-white/10 px-4 py-3 flex items-center justify-between sticky top-0 bg-[#0A1628] z-40 print:hidden">
        <Link href="/acquisition-legal-pack">
          <Button variant="ghost" size="sm" className="text-white/70" data-testid="link-back">
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
        </Link>
        <div className="flex items-center gap-2 text-xs text-white/60">
          <FileText className="h-3 w-3" /> Template — not legal advice
        </div>
        <Button onClick={() => window.print()} className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90" size="sm" data-testid="button-print">
          <Printer className="h-4 w-4 mr-1.5" /> Print / Save PDF
        </Button>
      </header>

      <div className="max-w-6xl mx-auto p-4 sm:p-6 grid lg:grid-cols-[360px_1fr] gap-6 print:block print:p-0 print:max-w-none">
        <Card className="bg-[#0d1e3a] border-[#C8A661]/30 lg:sticky lg:top-20 self-start max-h-[calc(100vh-7rem)] overflow-y-auto print:hidden">
          <CardContent className="p-4">
            <Badge className="no-default-hover-elevate no-default-active-elevate border-0 bg-[#C8A661]/15 text-[#C8A661] mb-2">{spec.name}</Badge>
            <p className="text-xs text-white/60 mb-4">{spec.subtitle}</p>
            <div className="space-y-3">
              {spec.fields.map((f) => (
                <div key={f.key}>
                  <Label className="text-xs text-white/75">{f.label}</Label>
                  {f.multiline ? (
                    <Textarea
                      value={values[f.key] || ""}
                      onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                      placeholder={f.placeholder}
                      rows={3}
                      className="bg-[#0A1628] border-white/20 text-white mt-1 text-sm"
                      data-testid={`input-${f.key}`}
                    />
                  ) : (
                    <Input
                      value={values[f.key] || ""}
                      onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                      placeholder={f.placeholder}
                      className="bg-[#0A1628] border-white/20 text-white mt-1 text-sm"
                      data-testid={`input-${f.key}`}
                    />
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="bg-white text-black shadow-lg p-8 sm:p-12 print:shadow-none print:p-12" data-testid="legal-document">
          {filled}
          <div className="mt-12 pt-6 border-t border-gray-300 text-xs text-gray-500 leading-relaxed print:break-before-avoid">
            <strong>Disclaimer.</strong> This document is a template provided by WashBizHub for informational purposes only and does not constitute legal advice. Laws vary by jurisdiction. You must have a licensed attorney in your jurisdiction review and customize this document before signing or relying on it.
          </div>
        </div>
      </div>
    </div>
  );
}
