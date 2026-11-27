import { useRoute, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { SEO } from "@/components/SEO";
import { EcosystemCTA } from "@/components/EcosystemCTA";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { markLeadCaptured, getClientId } from "@/lib/analytics";
import {
  ArrowLeft, MapPin, Phone, Mail, DollarSign, Package, Tag,
  Calendar, Eye, Clock, TrendingUp, Building2, Wrench,
  ChevronLeft, ChevronRight, ShieldCheck, CheckCircle, ExternalLink,
  Send, Share2, Scale, Zap, Info
} from "lucide-react";
import { useState, lazy, Suspense } from "react";
import { useAuth } from "@/hooks/useAuth";
import { queryClient } from "@/lib/queryClient";
import type { EquipmentListing } from "@shared/schema";
import { ALL_BRAND_SLUGS } from "@/data/equipment-brands";

const EquipmentBrandPage = lazy(() => import("@/pages/equipment-brand"));

const conditionColors: Record<string, { bg: string; text: string; label: string }> = {
  new: { bg: "bg-emerald-500/10", text: "text-emerald-600", label: "New" },
  "like-new": { bg: "bg-green-500/10", text: "text-green-600", label: "Like New" },
  excellent: { bg: "bg-blue-500/10", text: "text-blue-600", label: "Excellent" },
  good: { bg: "bg-[#C8A661]/10", text: "text-[#C8A661]", label: "Good" },
  fair: { bg: "bg-[#C8A661]/10", text: "text-[#C8A661]", label: "Fair" },
  "for-parts": { bg: "bg-gray-500/10", text: "text-gray-600", label: "For Parts" },
};

const categoryLabels: Record<string, string> = {
  washers: "Commercial Washer",
  dryers: "Commercial Dryer",
  stacked: "Stacked Unit",
  "coin-op": "Coin Mechanism",
  "card-systems": "Card System",
  parts: "Parts & Components",
  "water-heaters": "Water Heater",
  "carts-baskets": "Cart/Basket",
  "folding-tables": "Folding Table",
  vending: "Vending Machine",
  signage: "Signage",
  other: "Equipment",
};

export default function EquipmentDetail() {
  const [, params] = useRoute("/equipment/:id");
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showInquiry, setShowInquiry] = useState(false);
  const [inquiryName, setInquiryName] = useState("");
  const [inquiryEmail, setInquiryEmail] = useState("");
  const [inquiryMessage, setInquiryMessage] = useState("");
  const { toast } = useToast();
  const { user } = useAuth();

  if (params?.id && ALL_BRAND_SLUGS.includes(params.id)) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#09152B]" />}>
        <EquipmentBrandPage />
      </Suspense>
    );
  }

  const { data: listing, isLoading, error } = useQuery<EquipmentListing>({
    queryKey: ['/api/equipment-listings', params?.id],
    queryFn: async () => {
      const response = await fetch(`/api/equipment-listings/${params?.id}`);
      if (!response.ok) throw new Error('Failed to fetch listing');
      return response.json();
    },
    enabled: !!params?.id,
  });

  const inquiryMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/equipment-listings/${listing?.id}/inquire`, {
        name: inquiryName,
        email: inquiryEmail,
        message: inquiryMessage,
        clientId: getClientId(),
      });
      if (inquiryEmail) markLeadCaptured(inquiryEmail);
      return res;
    },
    onSuccess: () => {
      toast({ title: "Inquiry Sent", description: "The seller will be notified of your interest." });
      setShowInquiry(false);
      setInquiryName("");
      setInquiryEmail("");
      setInquiryMessage("");
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      return apiRequest("PATCH", `/api/equipment-listings/${listing?.id}/status`, { status: newStatus });
    },
    onSuccess: (_, newStatus) => {
      toast({ title: newStatus === "sold" ? "Marked as Sold" : "Status Updated", description: `Listing is now ${newStatus}.` });
      queryClient.invalidateQueries({ queryKey: ['/api/equipment-listings', params?.id] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const isOwner = user && listing && user.id === listing.userId;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <Skeleton className="h-8 w-32 mb-6" />
          <div className="grid lg:grid-cols-5 gap-8">
            <div className="lg:col-span-3">
              <Skeleton className="aspect-[4/3] rounded-xl" />
            </div>
            <div className="lg:col-span-2 space-y-4">
              <Skeleton className="h-10 w-3/4" />
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-32" />
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="min-h-screen bg-background py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center py-20">
          <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-foreground mb-2">Equipment Not Found</h1>
          <p className="text-muted-foreground mb-6">This listing may have been removed or sold.</p>
          <Link href="/equipment-marketplace">
            <Button data-testid="button-back-to-marketplace">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Marketplace
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const condition = conditionColors[listing.condition] || conditionColors.good;
  const images = listing.images && listing.images.length > 0 ? listing.images : [];
  const hasMultipleImages = images.length > 1;
  const vaultVal = listing.vaultValuation as any;

  const nextImage = () => setCurrentImageIndex((prev) => (prev + 1) % images.length);
  const prevImage = () => setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);

  const shareUrl = `https://washbizhub.com/equipment/${listing.slug || listing.id}`;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": listing.title,
    "description": listing.description?.substring(0, 500),
    "brand": listing.brand ? { "@type": "Brand", "name": listing.brand } : undefined,
    "model": listing.model,
    "image": images[0],
    "offers": {
      "@type": "Offer",
      "price": listing.price,
      "priceCurrency": "USD",
      "availability": listing.status === "active" ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
      "itemCondition": listing.condition === "new" ? "https://schema.org/NewCondition" : "https://schema.org/UsedCondition",
      "seller": { "@type": "Organization", "name": "WashBizHub Marketplace" }
    }
  };

  return (
    <>
      <SEO
        title={listing.seoTitle || `${listing.title} — Used Equipment | WashBizHub`}
        description={listing.seoDescription || `${listing.description?.substring(0, 140)}... ${listing.city}, ${listing.state}.`}
        canonicalUrl={`/equipment/${listing.slug || listing.id}`}
        structuredData={[structuredData]}
        ogType="product"
        keywords={listing.seoKeywords || []}
      />

      <div className="min-h-screen bg-background" data-testid="page-equipment-detail">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <Link href="/equipment-marketplace">
              <Button variant="ghost" size="sm" data-testid="button-back">
                <ArrowLeft className="w-4 h-4 mr-1" /> Marketplace
              </Button>
            </Link>
            <span className="text-muted-foreground">/</span>
            <span className="text-sm text-muted-foreground">{categoryLabels[listing.category] || "Equipment"}</span>
            <span className="text-muted-foreground">/</span>
            <span className="text-sm text-foreground truncate">{listing.title}</span>
          </div>

          {listing.status === "sold" && (
            <div className="mb-6 p-4 rounded-lg bg-amber-500/10 border border-amber-500/20 flex flex-wrap items-center gap-3" data-testid="banner-sold">
              <Badge className="bg-amber-600 text-white">SOLD</Badge>
              <span className="text-sm text-foreground">This equipment has been sold and is no longer available.</span>
            </div>
          )}

          {isOwner && (
            <Card className="mb-6" data-testid="card-owner-actions">
              <CardContent className="p-4 flex flex-wrap items-center gap-3">
                <span className="text-sm font-medium text-muted-foreground">Your Listing:</span>
                {listing.status === "active" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => statusMutation.mutate("sold")}
                    disabled={statusMutation.isPending}
                    data-testid="button-mark-sold"
                  >
                    <CheckCircle className="w-4 h-4 mr-1" /> Mark as Sold
                  </Button>
                )}
                {listing.status === "sold" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => statusMutation.mutate("active")}
                    disabled={statusMutation.isPending}
                    data-testid="button-relist"
                  >
                    Relist
                  </Button>
                )}
                <Link href={`/list-equipment?edit=${listing.id}`}>
                  <Button variant="outline" size="sm" data-testid="button-edit-listing">
                    Edit Listing
                  </Button>
                </Link>
                <Badge variant="secondary">{listing.views || 0} views</Badge>
                <Badge variant="secondary">{listing.inquiries || 0} inquiries</Badge>
              </CardContent>
            </Card>
          )}

          <div className="grid lg:grid-cols-5 gap-8">
            <div className="lg:col-span-3 space-y-4">
              <div className="relative aspect-[4/3] bg-muted rounded-xl overflow-hidden">
                {images.length > 0 ? (
                  <>
                    <img
                      src={images[currentImageIndex]}
                      alt={listing.title}
                      className="w-full h-full object-cover"
                      data-testid="img-equipment-main"
                    />
                    {hasMultipleImages && (
                      <>
                        <button
                          onClick={prevImage}
                          className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center"
                          data-testid="button-prev-image"
                         aria-label="Previous">
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                          onClick={nextImage}
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center"
                          data-testid="button-next-image"
                         aria-label="Next">
                          <ChevronRight className="w-5 h-5" />
                        </button>
                        <div className="absolute bottom-3 right-3 px-2 py-1 rounded-md bg-background/70 backdrop-blur-sm text-xs text-foreground">
                          {currentImageIndex + 1} / {images.length}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2">
                    <Package className="w-20 h-20 text-muted-foreground/20" />
                    <p className="text-sm text-muted-foreground/50">No photos available</p>
                  </div>
                )}

                <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                  <Badge className={`${condition.bg} ${condition.text} border-0`}>
                    {condition.label}
                  </Badge>
                  {listing.vaultVerified && (
                    <Badge className="bg-emerald-500/10 text-emerald-600 border-0">
                      <ShieldCheck className="w-3 h-3 mr-1" /> Vault Verified
                    </Badge>
                  )}
                  {listing.listingTier === "featured" && (
                    <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-0">
                      <Zap className="w-3 h-3 mr-1" /> Featured
                    </Badge>
                  )}
                </div>
              </div>

              {hasMultipleImages && (
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentImageIndex(idx)}
                      className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-colors ${
                        idx === currentImageIndex ? 'border-accent' : 'border-transparent'
                      }`}
                      data-testid={`button-thumbnail-${idx}`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Description</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground whitespace-pre-wrap leading-relaxed" data-testid="text-equipment-description">
                    {listing.description || listing.aiDescription || "No description provided."}
                  </p>
                </CardContent>
              </Card>

              {listing.vaultVerified && vaultVal && (
                <Card className="border-emerald-500/20 bg-emerald-500/5">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-emerald-500" />
                      Equipment Vault Appraisal
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      {vaultVal.valuationEstimate && (
                        <div>
                          <p className="text-xs text-muted-foreground mb-0.5">Fair Market Value</p>
                          <p className="text-lg font-bold text-emerald-600">${Number(vaultVal.valuationEstimate).toLocaleString()}</p>
                        </div>
                      )}
                      {vaultVal.usedMarketRange && (
                        <div>
                          <p className="text-xs text-muted-foreground mb-0.5">Market Range</p>
                          <p className="text-sm font-medium">
                            ${Number(vaultVal.usedMarketRange.low).toLocaleString()} – ${Number(vaultVal.usedMarketRange.high).toLocaleString()}
                          </p>
                        </div>
                      )}
                      {vaultVal.newPriceRange && (
                        <div>
                          <p className="text-xs text-muted-foreground mb-0.5">New Price</p>
                          <p className="text-sm font-medium">${Number(vaultVal.newPriceRange.low).toLocaleString()}</p>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-3 flex items-center gap-1">
                      <Info className="w-3 h-3" />
                      Verified by Equipment Vault — condition-adjusted using CLA standards
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>

            <div className="lg:col-span-2 space-y-4">
              <div className="lg:sticky lg:top-20 space-y-4">
                <Card>
                  <CardContent className="pt-6 space-y-4">
                    <div>
                      {listing.brand && (
                        <p className="text-sm text-muted-foreground font-medium mb-1">
                          {listing.brand} {categoryLabels[listing.category] || "Equipment"}
                        </p>
                      )}
                      <h1 className="text-xl sm:text-2xl font-bold text-foreground leading-tight" data-testid="text-equipment-title">
                        {listing.title}
                      </h1>
                    </div>

                    <div className="flex items-baseline gap-3">
                      <span className="text-3xl font-bold text-accent" data-testid="text-equipment-price">
                        {listing.price && Number(listing.price) > 0
                          ? `$${Number(listing.price).toLocaleString()}`
                          : "Contact for Price"}
                      </span>
                      {listing.negotiable && listing.price && Number(listing.price) > 0 && (
                        <Badge variant="outline" className="text-xs">OBO</Badge>
                      )}
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <MapPin className="w-4 h-4 flex-shrink-0" />
                        <span>{listing.city}, {listing.state} {listing.zipCode}</span>
                      </div>
                      {listing.model && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Tag className="w-4 h-4 flex-shrink-0" />
                          <span>Model: {listing.model}</span>
                        </div>
                      )}
                      {listing.yearManufactured && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Calendar className="w-4 h-4 flex-shrink-0" />
                          <span>Year: {listing.yearManufactured}</span>
                        </div>
                      )}
                      {(listing as any).capacity && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Scale className="w-4 h-4 flex-shrink-0" />
                          <span>Capacity: {(listing as any).capacity}</span>
                        </div>
                      )}
                      {(listing as any).quantity && (listing as any).quantity > 1 && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Package className="w-4 h-4 flex-shrink-0" />
                          <span>{(listing as any).quantity} units available</span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2 pt-2">
                      <Button
                        className="w-full"
                        onClick={() => {
                          if (listing.contactEmail) {
                            window.location.href = `mailto:${listing.contactEmail}?subject=Inquiry: ${listing.title}&body=Hi ${listing.contactName || "there"},\n\nI'm interested in the ${listing.title} listed for ${listing.price ? "$" + Number(listing.price).toLocaleString() : "your asking price"}.\n\nPlease let me know if it's still available.\n\nThanks`;
                          }
                        }}
                        data-testid="button-contact-seller"
                      >
                        <Mail className="w-4 h-4 mr-2" />
                        Contact Seller
                      </Button>

                      {listing.contactPhone && !listing.contactPhone.startsWith('http') && (
                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={() => window.location.href = `tel:${listing.contactPhone}`}
                          data-testid="button-call-seller"
                        >
                          <Phone className="w-4 h-4 mr-2" />
                          Call {listing.contactPhone}
                        </Button>
                      )}

                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full"
                        onClick={() => setShowInquiry(!showInquiry)}
                        data-testid="button-send-inquiry"
                      >
                        <Send className="w-4 h-4 mr-2" />
                        Send Inquiry Message
                      </Button>
                    </div>

                    {showInquiry && (
                      <div className="space-y-3 pt-2 border-t">
                        <Input
                          placeholder="Your name"
                          value={inquiryName}
                          onChange={(e) => setInquiryName(e.target.value)}
                          data-testid="input-inquiry-name"
                        />
                        <Input
                          type="email"
                          placeholder="Your email"
                          value={inquiryEmail}
                          onChange={(e) => setInquiryEmail(e.target.value)}
                          data-testid="input-inquiry-email"
                        />
                        <Textarea
                          placeholder={`Hi, I'm interested in the ${listing.title}...`}
                          value={inquiryMessage}
                          onChange={(e) => setInquiryMessage(e.target.value)}
                          className="min-h-[80px]"
                          data-testid="input-inquiry-message"
                        />
                        <Button
                          className="w-full"
                          onClick={() => inquiryMutation.mutate()}
                          disabled={!inquiryName || !inquiryEmail || !inquiryMessage || inquiryMutation.isPending}
                          data-testid="button-submit-inquiry"
                        >
                          {inquiryMutation.isPending ? "Sending..." : "Send Inquiry"}
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <a href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" target="_blank" rel="noopener noreferrer">
                  <Card className="border-accent/20 hover-elevate cursor-pointer">
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-md bg-accent/10 flex items-center justify-center flex-shrink-0">
                          <TrendingUp className="w-5 h-5 text-accent" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">Need Equipment Financing?</p>
                          <p className="text-xs text-muted-foreground">Get pre-approved through AAdvantage</p>
                        </div>
                        <ExternalLink className="w-4 h-4 ml-auto text-muted-foreground" />
                      </div>
                    </CardContent>
                  </Card>
                </a>

                <Link href={`/machine-scanner`}>
                  <Card className="hover-elevate cursor-pointer">
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-md bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                          <ShieldCheck className="w-5 h-5 text-emerald-500" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">Verify This Equipment</p>
                          <p className="text-xs text-muted-foreground">Get an Equipment Vault appraisal</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>

                <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5" />
                    <span>{listing.views || 0} views</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Listed {new Date(listing.createdAt).toLocaleDateString()}</span>
                  </div>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(shareUrl);
                      toast({ title: "Link Copied", description: "Listing URL copied to clipboard" });
                    }}
                    className="flex items-center gap-1.5 hover:text-foreground transition-colors"
                    data-testid="button-share"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <EcosystemCTA
          context="equipment-detail"
          title="Your Full Equipment Toolkit"
          subtitle="Appraise equipment, get financing, find diagnostics — everything in one place."
        />
      </div>
    </>
  );
}
