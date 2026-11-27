import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SEO } from "@/components/SEO";
import { Link } from "wouter";
import { FileText, ShieldCheck, Scale, Building, Sparkles, ArrowRight } from "lucide-react";

const DOCS = [
  {
    type: "loi",
    name: "Letter of Intent (LOI)",
    icon: FileText,
    desc: "Set the deal terms — purchase price, structure, exclusivity, due-diligence period, and closing timeline.",
  },
  {
    type: "nda",
    name: "Mutual Non-Disclosure Agreement",
    icon: ShieldCheck,
    desc: "Protect confidential financials, customer data, and operating playbooks during diligence.",
  },
  {
    type: "apa",
    name: "Asset Purchase Agreement",
    icon: Scale,
    desc: "Definitive agreement template covering purchased assets, excluded liabilities, reps & warranties, and indemnification.",
  },
  {
    type: "lease-assignment",
    name: "Lease Assignment & Consent",
    icon: Building,
    desc: "Transfer the existing commercial lease from seller to buyer with landlord consent and release language.",
  },
];

export default function AcquisitionLegalPackPage() {
  return (
    <div className="min-h-screen bg-[#0A1628] text-white">
      <SEO
        title="Acquisition Legal Pack — LOI, NDA, APA, Lease Assignment | WashBizHub"
        description="Free attorney-style templates for laundromat acquisitions. Letter of Intent, Mutual NDA, Asset Purchase Agreement, Lease Assignment. Fill, print, sign."
        canonicalUrl="https://washbizhub.com/acquisition-legal-pack"
      />

      <section className="border-b border-[#C8A661]/30 px-4 sm:px-6 py-12">
        <div className="max-w-3xl mx-auto text-center">
          <Badge className="no-default-hover-elevate no-default-active-elevate border-0 bg-[#C8A661]/15 text-[#C8A661] mb-3">
            <Sparkles className="h-3 w-3 mr-1" /> Included with Acquisition Bundle
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-bold mb-3" style={{ fontFamily: "Bebas Neue, sans-serif", letterSpacing: 1 }}>
            Acquisition Legal Pack
          </h1>
          <p className="text-sm sm:text-base text-white/75 max-w-2xl mx-auto">
            The four documents you need to make an offer, do diligence, and close on a laundromat. Fill the variables, print to PDF, hand to your attorney for the final review.
          </p>
          <p className="text-xs text-white/50 mt-3 max-w-xl mx-auto">
            These are templates, not legal advice. Always have a licensed attorney in your jurisdiction review before signing.
          </p>
        </div>
      </section>

      <section className="py-10 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto grid sm:grid-cols-2 gap-4">
          {DOCS.map((d) => (
            <Card key={d.type} className="bg-[#0d1e3a] border-white/10 hover-elevate">
              <CardContent className="p-5">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-10 h-10 rounded-md bg-[#C8A661]/15 text-[#C8A661] flex items-center justify-center shrink-0">
                    <d.icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-base font-bold">{d.name}</div>
                  </div>
                </div>
                <p className="text-sm text-white/70 mb-4">{d.desc}</p>
                <Link href={`/legal-doc/${d.type}`}>
                  <Button className="w-full bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90" data-testid={`button-open-${d.type}`}>
                    Open Template <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="max-w-3xl mx-auto mt-10">
          <Card className="bg-gradient-to-br from-[#0d1e3a] to-[#0A1628] border-[#C8A661]/40">
            <CardContent className="p-6 text-center">
              <div className="text-sm font-bold text-[#C8A661] uppercase tracking-wider mb-1">Want them all in one bundle?</div>
              <h2 className="text-xl font-bold mb-2">The Laundromat Acquisition System — $297</h2>
              <p className="text-sm text-white/70 mb-4">Includes the legal pack, the AI-generated business plan, the diligence checklist, and one CLEANBI report.</p>
              <Link href="/laundromat-acquisition-system">
                <Button className="bg-[#C8A661] text-[#0A1628]" data-testid="link-bundle">View the Bundle</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
