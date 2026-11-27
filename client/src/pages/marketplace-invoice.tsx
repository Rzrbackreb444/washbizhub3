import { useEffect, useState } from "react";
import { useRoute } from "wouter";
import { Loader2, Printer, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

interface InvoiceData {
  ok: boolean;
  invoiceNumber: string;
  issuedDate: string;
  listing: {
    id: string | number;
    title: string;
    description?: string;
    priceCents: number;
    location?: string;
    sellerName?: string;
    sellerEmail?: string;
  };
  buyer?: { name?: string; email?: string };
  notes?: string;
}

const fmt = (cents: number) => `$${(cents / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function MarketplaceInvoicePage() {
  const [, params] = useRoute("/marketplace/invoice/:listingId");
  const listingId = params?.listingId || "";
  const [data, setData] = useState<InvoiceData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!listingId) return;
    fetch(`/api/marketplace/invoice/${encodeURIComponent(listingId)}`)
      .then((r) => r.json())
      .then((j) => (j.ok ? setData(j) : setError(j.error || "Could not load invoice")))
      .catch((e) => setError(e?.message || "Network error"));
  }, [listingId]);

  if (!data && !error) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#0A1628]" />
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-gray-700 mb-4">{error || "Invoice not available."}</p>
          <Link href="/equipment-marketplace">
            <Button data-testid="link-marketplace">Back to Marketplace</Button>
          </Link>
        </div>
      </div>
    );
  }

  const subtotal = data.listing.priceCents;
  const platformFee = Math.round(subtotal * 0.025);
  const total = subtotal;

  return (
    <div className="min-h-screen bg-gray-100 print:bg-white">
      <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between print:hidden">
        <Link href="/equipment-marketplace">
          <Button variant="ghost" size="sm" data-testid="link-back">
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
        </Link>
        <Button onClick={() => window.print()} className="bg-[#0A1628] text-white" data-testid="button-print-invoice">
          <Printer className="h-4 w-4 mr-1.5" /> Print / Save as PDF
        </Button>
      </header>

      <main className="max-w-3xl mx-auto p-4 sm:p-8">
        <div className="bg-white shadow-sm print:shadow-none p-8 sm:p-10">
          <div className="flex items-start justify-between mb-8 pb-6 border-b border-gray-200">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 bg-[#0A1628] text-[#C8A661] rounded flex items-center justify-center font-bold">W</div>
                <div>
                  <div className="font-bold text-[#0A1628]">WashBizHub</div>
                  <div className="text-xs uppercase tracking-wider text-[#C8A661]">Equipment Marketplace</div>
                </div>
              </div>
              <div className="text-xs text-gray-500">washbizhub.com/equipment-marketplace</div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-[#0A1628]" style={{ fontFamily: "Bebas Neue, sans-serif", letterSpacing: 1 }}>INVOICE</div>
              <div className="text-xs text-gray-500 mt-1" data-testid="text-invoice-number">#{data.invoiceNumber}</div>
              <div className="text-xs text-gray-500" data-testid="text-invoice-date">{new Date(data.issuedDate).toLocaleDateString()}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 mb-8">
            <div>
              <div className="text-xs uppercase tracking-wider text-gray-500 font-semibold mb-1">Seller</div>
              <div className="text-sm font-bold text-[#0A1628]">{data.listing.sellerName || "Marketplace Seller"}</div>
              {data.listing.sellerEmail && <div className="text-xs text-gray-600">{data.listing.sellerEmail}</div>}
              {data.listing.location && <div className="text-xs text-gray-600">{data.listing.location}</div>}
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-gray-500 font-semibold mb-1">Buyer</div>
              <div className="text-sm font-bold text-[#0A1628]">{data.buyer?.name || "____________________"}</div>
              {data.buyer?.email ? (
                <div className="text-xs text-gray-600">{data.buyer.email}</div>
              ) : (
                <div className="text-xs text-gray-400">(buyer fills in upon purchase)</div>
              )}
            </div>
          </div>

          <table className="w-full text-sm mb-8">
            <thead>
              <tr className="border-b-2 border-gray-200">
                <th className="text-left py-2 text-xs uppercase tracking-wider text-gray-500 font-semibold">Description</th>
                <th className="text-right py-2 text-xs uppercase tracking-wider text-gray-500 font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-gray-100">
                <td className="py-3 align-top">
                  <div className="font-semibold text-[#0A1628]" data-testid="text-item-title">{data.listing.title}</div>
                  {data.listing.description && (
                    <div className="text-xs text-gray-600 mt-1 max-w-md">{data.listing.description}</div>
                  )}
                </td>
                <td className="py-3 text-right font-semibold" data-testid="text-item-price">{fmt(subtotal)}</td>
              </tr>
            </tbody>
          </table>

          <div className="ml-auto max-w-xs space-y-1.5 text-sm">
            <div className="flex justify-between text-gray-700">
              <span>Subtotal</span>
              <span>{fmt(subtotal)}</span>
            </div>
            <div className="flex justify-between text-xs text-gray-500">
              <span>Platform fee (informational, 2.5%)</span>
              <span>{fmt(platformFee)}</span>
            </div>
            <div className="flex justify-between border-t-2 border-[#0A1628] pt-2 mt-2 text-lg font-bold text-[#0A1628]">
              <span>Total Due</span>
              <span data-testid="text-total">{fmt(total)}</span>
            </div>
          </div>

          {data.notes && (
            <div className="mt-8 pt-6 border-t border-gray-200">
              <div className="text-xs uppercase tracking-wider text-gray-500 font-semibold mb-1">Notes</div>
              <p className="text-xs text-gray-700 whitespace-pre-wrap">{data.notes}</p>
            </div>
          )}

          <div className="mt-10 pt-6 border-t border-gray-200 text-xs text-gray-500 leading-relaxed">
            This invoice is a record of a private peer-to-peer transaction facilitated by the WashBizHub Equipment Marketplace. WashBizHub is not party to this transaction; payment, delivery, and warranties are between buyer and seller. Retain this invoice for your records.
          </div>
        </div>
      </main>
    </div>
  );
}
