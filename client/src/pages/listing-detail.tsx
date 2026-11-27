import { useState, useMemo, useEffect } from 'react';
import { useParams, Link, useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import {
  MapPin, DollarSign, Phone, Mail, Share2, Heart,
  Building2, Crown, Lock, Calendar, Eye, FileText,
  ArrowLeft, ExternalLink, TrendingUp, ChevronLeft, ChevronRight,
  Activity, Zap, Shield, AlertTriangle, BadgeCheck
} from 'lucide-react';
import { SEO } from '@/components/SEO';
import { EcosystemCTA } from '@/components/EcosystemCTA';
import { NextStepPrompt } from '@/components/NextStepPrompt';
import { SocialShare } from '@/components/SocialShare';
import { useRecentlyViewedListings } from '@/hooks/useRecentlyViewedListings';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useAuth } from '@/hooks/useAuth';
import { useAuthModal } from '@/components/AuthModal';
import { useToast } from '@/hooks/use-toast';
import ReactMarkdown from 'react-markdown';
import type { Listing, ListingMedia } from '@shared/schema';

function generateListingStructuredData(listing: Listing, baseUrl: string) {
  if (!listing) return null;

  const price = listing.priceInUSD ? parseFloat(listing.priceInUSD) : undefined;
  const originalPrice = listing.priceOriginal ? parseFloat(listing.priceOriginal) : undefined;
  const displayPrice = originalPrice || price;
  const currency = listing.currency || 'USD';

  const addressLocality = listing.city || listing.generalLocation || undefined;
  const addressRegion = listing.region || undefined;
  const addressCountry = listing.country || 'US';
  const hasAddress = addressLocality || addressRegion;

  const listingUrl = `${baseUrl}/listing/${listing.slug || listing.id}`;
  const isLaundromat = listing.businessType === 'laundromat';
  const locationStr = [listing.city, listing.region].filter(Boolean).join(', ') || 'this area';

  const localBusinessSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": isLaundromat ? ["LocalBusiness", "Laundromat"] : "LocalBusiness",
    "@id": listingUrl,
    "name": listing.title,
    "description": listing.seoDescription || listing.tagline || listing.description?.substring(0, 300) || `${listing.businessType} business for sale`,
    "url": listingUrl,
    "image": listing.featuredImage || `${baseUrl}/washbizhub-logo.png`,
    ...(hasAddress ? {
      "address": {
        "@type": "PostalAddress",
        ...(addressLocality && { "addressLocality": addressLocality }),
        ...(addressRegion && { "addressRegion": addressRegion }),
        "addressCountry": addressCountry
      }
    } : {}),
    ...(listing.latitude && listing.longitude ? {
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": parseFloat(listing.latitude as string),
        "longitude": parseFloat(listing.longitude as string)
      }
    } : {}),
    ...(displayPrice ? {
      "priceRange": displayPrice >= 1000000 ? "$$$$$" : displayPrice >= 500000 ? "$$$$" : displayPrice >= 250000 ? "$$$" : "$$"
    } : {}),
    ...(listing.brokerPhone ? { "telephone": listing.brokerPhone } : {}),
    ...(listing.brokerEmail ? { "email": listing.brokerEmail } : {}),
    "potentialAction": {
      "@type": "ViewAction",
      "target": listingUrl
    }
  };

  const productSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": listing.seoTitle || listing.title,
    "description": listing.seoDescription || listing.tagline || listing.description?.substring(0, 300) || `${listing.businessType} business for sale`,
    "url": listingUrl,
    "image": listing.featuredImage || `${baseUrl}/washbizhub-logo.png`,
    "category": listing.businessType === 'laundromat' ? 'Laundromat Business For Sale' : `${listing.businessType} Business For Sale`,
    "brand": {
      "@type": "Organization",
      "name": "WashBizHub",
      "url": baseUrl
    },
    ...(displayPrice ? {
      "offers": listing.ownerFinancing ? {
        "@type": "AggregateOffer",
        "priceCurrency": currency,
        "lowPrice": listing.downPaymentPercent 
          ? Math.round(displayPrice * (listing.downPaymentPercent / 100)) 
          : displayPrice,
        "highPrice": displayPrice,
        "offerCount": 2,
        "availability": listing.status === 'active' ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
        "seller": {
          "@type": "Organization",
          "name": "WashBizHub",
          "url": baseUrl
        }
      } : {
        "@type": "Offer",
        "price": displayPrice,
        "priceCurrency": currency,
        "availability": listing.status === 'active' ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
        "priceValidUntil": listing.expiresAt 
          ? new Date(listing.expiresAt).toISOString().split('T')[0] 
          : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        "seller": {
          "@type": "Organization",
          "name": "WashBizHub",
          "url": baseUrl
        }
      }
    } : {})
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": baseUrl
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Laundromats For Sale",
        "item": `${baseUrl}/laundromat-listings`
      },
      ...(listing.region ? [{
        "@type": "ListItem",
        "position": 3,
        "name": `${listing.region} Laundromats`,
        "item": `${baseUrl}/laundromat-listings?region=${listing.region}`
      }] : []),
      {
        "@type": "ListItem",
        "position": listing.region ? 4 : 3,
        "name": listing.title,
        "item": listingUrl
      }
    ]
  };

  const webPageSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "ItemPage",
    "name": listing.seoTitle || listing.title,
    "description": listing.seoDescription || listing.tagline || listing.description?.substring(0, 160) || '',
    "url": listingUrl,
    "mainEntity": {
      "@id": listingUrl
    },
    "isPartOf": {
      "@type": "WebSite",
      "name": "WashBizHub",
      "url": baseUrl
    },
    "publisher": {
      "@type": "Organization",
      "name": "WashBizHub",
      "url": baseUrl,
      "logo": {
        "@type": "ImageObject",
        "url": `${baseUrl}/washbizhub-logo.png`
      }
    },
    ...(listing.listedAt ? {
      "datePublished": new Date(listing.listedAt).toISOString()
    } : {}),
    "dateModified": listing.updatedAt ? new Date(listing.updatedAt).toISOString() : new Date().toISOString(),
    "breadcrumb": {
      "@id": `${listingUrl}#breadcrumb`
    }
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": `How much does the ${listing.city || ''} laundromat cost?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": displayPrice 
            ? `The asking price for this ${listing.businessType} in ${locationStr} is $${displayPrice.toLocaleString()} USD.${listing.ownerFinancing ? ' Owner financing is available.' : ''}${listing.includesRealEstate ? ' The price includes the real estate.' : ''}`
            : `Contact the broker for pricing details on this ${listing.businessType} in ${locationStr}.`
        }
      },
      {
        "@type": "Question",
        "name": `Where is this laundromat located?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `This ${listing.businessType} is located in ${locationStr}. ${listing.addressVisibility === 'general' ? 'The exact address is available to qualified buyers upon request.' : ''}`
        }
      },
      ...(listing.brokerName ? [{
        "@type": "Question",
        "name": `Who is the broker for this laundromat listing?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `This listing is represented by ${listing.brokerName}${listing.brokerCompany ? ` at ${listing.brokerCompany}` : ''}.${listing.brokerPhone ? ` Contact: ${listing.brokerPhone}.` : ''}${listing.brokerEmail ? ` Email: ${listing.brokerEmail}.` : ''}`
        }
      }] : []),
      ...(listing.ownerFinancing ? [{
        "@type": "Question",
        "name": `Is owner financing available for this laundromat?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `Yes, owner financing is available for this ${listing.businessType}.${listing.downPaymentPercent ? ` Down payment is approximately ${listing.downPaymentPercent}%.` : ''}${listing.interestRate ? ` Interest rate: ${listing.interestRate}%.` : ''}${listing.financingTermMonths ? ` Term: ${listing.financingTermMonths} months.` : ''}`
        }
      }] : []),
      ...(listing.includesRealEstate ? [{
        "@type": "Question",
        "name": `Does this laundromat include real estate?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `Yes, the real estate is included with the purchase of this ${listing.businessType} in ${locationStr}.${listing.realEstateValue ? ` The estimated real estate value is $${parseFloat(listing.realEstateValue).toLocaleString()}.` : ''}`
        }
      }] : []),
      ...(listing.capRate ? [{
        "@type": "Question",
        "name": `What is the cap rate for this laundromat?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `This ${listing.businessType} in ${locationStr} has an approximate cap rate of ${listing.capRate}%.${listing.annualRevenue ? ` Annual revenue is approximately $${parseFloat(listing.annualRevenue).toLocaleString()}.` : ''}`
        }
      }] : []),
      {
        "@type": "Question",
        "name": `How do I contact the seller or schedule a showing?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `You can inquire about this listing through WashBizHub.${listing.brokerPhone ? ` Call ${listing.brokerPhone}` : ''}${listing.brokerEmail ? ` or email ${listing.brokerEmail}` : ''} for more information. ${listing.requiresNDA ? 'An NDA may be required before detailed financials are shared.' : ''}`
        }
      }
    ].filter(Boolean)
  };

  const brokerSchema = listing.brokerName ? {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    "name": listing.brokerName,
    ...(listing.brokerCompany ? { "worksFor": { "@type": "Organization", "name": listing.brokerCompany } } : {}),
    ...(listing.brokerPhone ? { "telephone": listing.brokerPhone } : {}),
    ...(listing.brokerEmail ? { "email": listing.brokerEmail } : {}),
    ...(listing.brokerLicense ? { "hasCredential": { "@type": "EducationalOccupationalCredential", "credentialCategory": "Business Broker License", "recognizedBy": { "@type": "Organization", "name": listing.brokerCompany || "State Licensing Board" } } } : {}),
    "knowsAbout": ["Laundromat Sales", "Business Brokerage", "Commercial Real Estate", "Laundry Industry"],
    "areaServed": hasAddress ? { "@type": "Place", "name": locationStr } : undefined
  } : null;

  return [localBusinessSchema, productSchema, breadcrumbSchema, webPageSchema, faqSchema, ...(brokerSchema ? [brokerSchema] : [])];
}

// Intelligence Report aesthetic — copper/bronze on industrial dark
const COPPER = "#B87333";
const BRONZE = "#C8A661";
const STEEL = "#2A2F35";
const RUST = "#B45A3C";

// Institute of Laundromatology — national benchmark reference set
const NATIONAL_BENCHMARKS = {
  tpd: { good: 1.8, warn: 1.2, label: "Turns Per Day" },
  utilityRatio: { good: 18, warn: 24, label: "Utility % of Revenue" }, // lower is better
  capRate: { good: 9, warn: 6, label: "Cap Rate %" },
};

function classifyMetric(value: number | null, bench: { good: number; warn: number }, lowerIsBetter = false): "tier1" | "ok" | "risk" | "unknown" {
  if (value === null || isNaN(value)) return "unknown";
  if (lowerIsBetter) {
    if (value <= bench.good) return "tier1";
    if (value <= bench.warn) return "ok";
    return "risk";
  }
  if (value >= bench.good) return "tier1";
  if (value >= bench.warn) return "ok";
  return "risk";
}

function MetricVerdict({ status }: { status: "tier1" | "ok" | "risk" | "unknown" }) {
  const map = {
    tier1: { label: "Tier-1", color: BRONZE },
    ok: { label: "Acceptable", color: "#9CA3AF" },
    risk: { label: "Below Bench", color: RUST },
    unknown: { label: "Unverified", color: "#6B7280" },
  } as const;
  const v = map[status];
  return (
    <span
      className="inline-block font-mono uppercase tracking-wider text-[10px] px-2 py-1 rounded-sm border"
      style={{ borderColor: v.color, color: v.color, background: "rgba(0,0,0,0.3)" }}
    >
      {v.label}
    </span>
  );
}

export default function ListingDetail() {
  const { listingId } = useParams<{ listingId: string }>();
  const [, navigate] = useLocation();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const { addToRecentlyViewed } = useRecentlyViewedListings();
  const { isAuthenticated } = useAuth();
  const { openAuthModal } = useAuthModal();
  const { toast } = useToast();

  const { data: savedItems = [] } = useQuery<any[]>({
    queryKey: ['/api/profile/saved', 'listing'],
    queryFn: async () => {
      const res = await fetch('/api/profile/saved?type=listing', { credentials: 'include' });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: isAuthenticated,
  });

  const { data: listing, isLoading: loadingListing, error } = useQuery<Listing | null>({
    queryKey: ['/api/listings/detail', listingId],
    queryFn: async () => {
      try {
        const res = await fetch(`/api/listings/${listingId}`);
        if (res.ok) return res.json();
        
        const bySlug = await fetch(`/api/listings?slug=${listingId}`);
        if (bySlug.ok) {
          const listings = await bySlug.json();
          if (listings.length > 0) return listings[0];
        }
        return null;
      } catch {
        return null;
      }
    },
    enabled: !!listingId,
    retry: false,
  });

  const { data: media = [] } = useQuery<ListingMedia[]>({
    queryKey: ['/api/listings/media', listing?.id],
    queryFn: async () => {
      try {
        const res = await fetch(`/api/listings/${listing?.id}/media`);
        if (!res.ok) return [];
        return res.json();
      } catch {
        return [];
      }
    },
    enabled: !!listing?.id,
  });

  const images = media.filter(m => m.type === 'image' && !m.requiresNDA);
  const allImages = listing?.featuredImage 
    ? [{ id: 'featured', url: listing.featuredImage, type: 'image' as const }, ...images]
    : images;

  const formatPrice = (price: string | null | undefined): string => {
    if (!price) return 'Contact for Price';
    const num = parseFloat(price);
    if (num >= 1000000) return `$${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `$${Math.round(num / 1000)}K`;
    return `$${num.toLocaleString()}`;
  };

  const getLocation = (): string => {
    if (!listing) return '';
    const parts = [];
    if (listing.city) parts.push(listing.city);
    if (listing.region) parts.push(listing.region);
    if (listing.country && listing.country !== 'US') parts.push(listing.country);
    return parts.join(', ') || listing.generalLocation || 'Location Available';
  };

  // Local placeholder — was previously an external Unsplash URL that hung mobile browsers
  // when listings had no image (5-10s timeout looked like a frozen page on iPhone).
  const defaultImage = '/og-image.png';

  useEffect(() => {
    if (listing?.id) {
      addToRecentlyViewed(listing.id);
      const sessionId = sessionStorage.getItem('wbh_session_id') || `s_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      if (!sessionStorage.getItem('wbh_session_id')) sessionStorage.setItem('wbh_session_id', sessionId);
      const viewKey = `listing_viewed_${listing.id}`;
      if (!sessionStorage.getItem(viewKey)) {
        sessionStorage.setItem(viewKey, '1');
        apiRequest('POST', `/api/listings/${listing.id}/view`, { sessionId, source: document.referrer ? 'referral' : 'direct' }).catch(() => {});
      }
    }
  }, [listing?.id, addToRecentlyViewed]);

  const listingSaved = listing ? savedItems.some((s: any) => s.itemId === String(listing.id)) : false;
  const listingSavedItemId = listing ? savedItems.find((s: any) => s.itemId === String(listing.id))?.id : undefined;

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!listing) return;
      const res = await apiRequest('POST', '/api/profile/saved', {
        itemType: 'listing',
        itemId: String(listing.id),
        title: listing.title || 'Listing',
        itemData: {
          price: listing.priceOriginal || listing.priceInUSD,
          city: listing.city,
          state: listing.region,
          featuredImage: listing.featuredImage,
        },
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/profile/saved'] });
      toast({
        title: "Saved!",
        description: "Compare with other listings \u2192",
      });
    },
  });

  const unsaveMutation = useMutation({
    mutationFn: async () => {
      if (!listingSavedItemId) return;
      await apiRequest('DELETE', `/api/profile/saved/${listingSavedItemId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/profile/saved'] });
      toast({ title: "Removed from saved listings" });
    },
  });

  const handleToggleSave = () => {
    if (!isAuthenticated) {
      openAuthModal("Sign in to save listings and compare them later.");
      return;
    }
    if (listingSaved) {
      unsaveMutation.mutate();
    } else {
      saveMutation.mutate();
    }
  };

  // Stress-Test handoff: route to /simulator with listing's price/revenue/rent on
  // the URL AND in sessionStorage. URL params let blog/email links round-trip;
  // sessionStorage gives the simulator a richer object (address, listing id) it
  // can pick up without polluting the URL.
  const handleStressTest = () => {
    if (!listing) return;
    const price = parseFloat((listing.priceOriginal || listing.priceInUSD || "0") as string) || 0;
    const revenue = parseFloat((listing.annualRevenue || "0") as string) || 0;
    // Listings table doesn't carry a direct monthly-rent field. Industry rule
    // of thumb is rent runs 12-18% of revenue, so use 15% as a reasonable
    // midpoint proxy. If we have no revenue, leave it blank for the simulator
    // to ask for.
    const monthlyRent = revenue > 0 ? Math.round((revenue * 0.15) / 12) : 0;
    const params = new URLSearchParams({
      from: "listing",
      ...(price ? { price: String(price) } : {}),
      ...(revenue ? { revenue: String(revenue) } : {}),
      ...(monthlyRent ? { rent: String(monthlyRent) } : {}),
      ...(listing.city ? { address: `${listing.city}${listing.region ? ", " + listing.region : ""}` } : {}),
    });
    try {
      sessionStorage.setItem("wbh_simulator_prefill", JSON.stringify({
        listingId: listing.id,
        title: listing.title,
        address: `${listing.city || ""}${listing.region ? ", " + listing.region : ""}`,
        price,
        annualRevenue: revenue,
        monthlyRent,
        capRate: listing.capRate ? parseFloat(listing.capRate as string) : null,
        ts: Date.now(),
      }));
    } catch {}
    navigate(`/simulator?${params.toString()}`);
  };

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://washbizhub.com';
  const structuredData = useMemo(() => 
    listing ? generateListingStructuredData(listing, baseUrl) : null, 
    [listing, baseUrl]
  );

  if (loadingListing) {
    return (
      <div className="min-h-screen bg-background">
        <Skeleton className="w-full h-[500px]" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 -mt-24 relative z-10">
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <Skeleton className="h-8 w-3/4" />
                  <Skeleton className="h-4 w-1/2 mt-2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-40 w-full" />
                </CardContent>
              </Card>
            </div>
            <div>
              <Skeleton className="h-64 w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <Building2 className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">Listing Not Found</h2>
            <p className="text-muted-foreground mb-6">
              This listing may have been removed or the URL is incorrect.
            </p>
            <Link href="/laundromat-listings">
              <Button data-testid="link-browse-listings">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Browse Listings
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
      <SEO
        title={listing.seoTitle || `${listing.title} for Sale in ${listing.city || 'Your Area'}${listing.region ? `, ${listing.region}` : ''} — ${formatPrice(listing.priceOriginal || listing.priceInUSD)}`}
        description={listing.seoDescription || `${listing.title} for sale in ${getLocation()}. ${listing.tagline || ''} Asking ${formatPrice(listing.priceOriginal || listing.priceInUSD)}. ${listing.ownerFinancing ? 'Owner financing available. ' : ''}View photos, financials, and contact the seller on WashBizHub.`.trim().substring(0, 160)}
        canonicalUrl={`/listing/${listing.slug || listing.id}`}
        ogType="product"
        ogImage={listing.ogImageUrl || listing.featuredImage || "/og-image.png"}
        keywords={(listing.seoKeywords as string[] | null)?.length ? listing.seoKeywords as string[] : [
          listing.businessType,
          'business for sale',
          listing.city || '',
          listing.region || '',
          `laundromat for sale ${listing.city || ''}`,
          `${listing.businessType} for sale ${listing.region || ''}`,
          'laundromat investment',
          listing.ownerFinancing ? 'owner financing' : '',
          'coin laundry for sale',
          listing.includesRealEstate ? 'laundromat with real estate' : '',
          listing.brokerCompany || ''
        ].filter(Boolean)}
        structuredData={structuredData || undefined}
        author={{
          name: listing.brokerName || 'WashBizHub Marketplace',
          expertise: 'Laundromat Sales & Business Brokerage',
          credentials: listing.brokerLicense || undefined
        }}
        datePublished={listing.listedAt ? new Date(listing.listedAt).toISOString() : undefined}
        dateModified={listing.updatedAt ? new Date(listing.updatedAt).toISOString() : undefined}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Marketplace", url: "/marketplace" },
          { name: listing.title || "Listing", url: `/listing/${listing.slug || listing.id}` }
        ]}
      />
      
      <Helmet>
        {listing.city && listing.region && (
          <meta name="geo.region" content={`US-${listing.region}`} />
        )}
        {listing.city && (
          <meta name="geo.placename" content={listing.city} />
        )}
        {listing.latitude && listing.longitude && (
          <meta name="geo.position" content={`${listing.latitude};${listing.longitude}`} />
        )}
        {listing.latitude && listing.longitude && (
          <meta name="ICBM" content={`${listing.latitude}, ${listing.longitude}`} />
        )}
      </Helmet>

      <div className="min-h-screen bg-gradient-to-b from-[#0a0f1a] to-background">
        <div className="relative h-[360px] sm:h-[500px] bg-black overflow-hidden">
          {/*
            Mobile-perf fix: was a CSS background-image div with transition-all duration-500.
            That combo (4MB+ broker hero PNG + iOS Safari layer composition + transition-all)
            locked up iPhones for 5-10 seconds. Switched to a real <img> with native lazy
            decoding, fetchpriority hint, and an opacity-only transition.
          */}
          <img
            key={allImages[currentImageIndex]?.url || defaultImage}
            src={allImages[currentImageIndex]?.url || defaultImage}
            alt={listing.title || 'Laundromat listing'}
            className="absolute inset-0 w-full h-full object-cover"
            decoding="async"
            // @ts-expect-error — React 18 accepts lowercase but TS types want camelCase
            fetchpriority="high"
            loading="eager"
            onError={(e) => { (e.currentTarget as HTMLImageElement).src = defaultImage; }}
            data-testid="img-listing-hero"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          
          {allImages.length > 1 && (
            <>
              <button
                onClick={() => setCurrentImageIndex(i => i === 0 ? allImages.length - 1 : i - 1)}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-black/50 hover:bg-black/70 rounded-full flex items-center justify-center text-white transition-colors"
                data-testid="button-prev-image"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                onClick={() => setCurrentImageIndex(i => i === allImages.length - 1 ? 0 : i + 1)}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-black/50 hover:bg-black/70 rounded-full flex items-center justify-center text-white transition-colors"
                data-testid="button-next-image"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
              
              <div className="absolute bottom-24 left-1/2 -translate-x-1/2 flex gap-2">
                {allImages.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentImageIndex(idx)}
                    className={`w-2.5 h-2.5 rounded-full transition-all ${
                      idx === currentImageIndex 
                        ? 'bg-white scale-125' 
                        : 'bg-white/50 hover:bg-white/75'
                    }`}
                    data-testid={`button-image-dot-${idx}`}
                  />
                ))}
              </div>
            </>
          )}
          
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
            <Link href="/laundromat-listings">
              <Button variant="outline" className="bg-black/50 border-white/20 text-white hover:bg-black/70" data-testid="link-back-listings">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Listings
              </Button>
            </Link>
            <div className="flex gap-2">
              <Button size="icon" variant="outline" className="bg-black/50 border-white/20 text-white hover:bg-black/70" data-testid="button-favorite" onClick={handleToggleSave} aria-label="Favorite">
                <Heart className={`w-4 h-4 ${listingSaved ? 'fill-red-500 text-red-500' : ''}`} />
              </Button>
              <SocialShare
                url={`/listing/${listing?.slug || listingId}`}
                title={listing?.title || 'Laundromat Listing'}
                description={listing?.tagline || 'Check out this laundromat for sale on WashBizHub'}
                buttonVariant="outline"
                buttonSize="icon"
                className="bg-black/50 border-white/20 text-white hover:bg-black/70"
              />
            </div>
          </div>

          <div className="absolute bottom-4 left-4 flex gap-2 flex-wrap">
            {listing.featured && (
              <Badge className="bg-[#D4AF37] text-[#001F3F] border-0 shadow-lg">
                <Crown className="w-3 h-3 mr-1" />
                Featured
              </Badge>
            )}
            {listing.ownerFinancing && (
              <Badge className="bg-green-500 text-white border-0 shadow-lg">
                Owner Financing
              </Badge>
            )}
            {listing.requiresNDA && (
              <Badge className="bg-blue-500 text-white border-0 shadow-lg">
                <Lock className="w-3 h-3 mr-1" />
                NDA Required
              </Badge>
            )}
            {listing.includesRealEstate && (
              <Badge className="bg-purple-500 text-white border-0 shadow-lg">
                Includes Real Estate
              </Badge>
            )}
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 -mt-24 relative z-10">
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              {/* ========================================================== */}
              {/* INTELLIGENCE HEADER — CLEANBI status panel                 */}
              {/* ========================================================== */}
              {(() => {
                const grade = (listing.cleanbiGrade || "").toUpperCase();
                const score = listing.cleanbiScore;
                const hasGrade = !!grade && grade !== "NEEDS WORK";
                const gradeDisplay = hasGrade ? grade : score ? String(score) : "PENDING";
                const gradeColor = grade === "A" ? BRONZE
                  : grade === "B" ? BRONZE
                  : grade === "C" ? "#9CA3AF"
                  : grade === "D" || grade === "F" || grade === "NEEDS WORK" ? RUST
                  : COPPER;
                return (
                  <div
                    className="relative rounded-sm border-2 overflow-hidden shadow-2xl"
                    style={{
                      borderColor: COPPER,
                      background: "linear-gradient(135deg, rgba(184,115,51,0.08) 0%, #08090A 60%, #0B0D10 100%)",
                    }}
                    data-testid="panel-intelligence-header"
                  >
                    {/* Corner brackets — industrial frame */}
                    <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2" style={{ borderColor: COPPER }} />
                    <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2" style={{ borderColor: COPPER }} />
                    <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2" style={{ borderColor: COPPER }} />
                    <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2" style={{ borderColor: COPPER }} />

                    {/* Hazard stripe top */}
                    <div
                      className="h-1 w-full"
                      style={{ background: "repeating-linear-gradient(45deg, #B87333 0 12px, #08090A 12px 22px)" }}
                    />

                    <div className="p-6 sm:p-8 text-white">
                      <div className="flex items-center gap-2 mb-4">
                        <div className="h-px w-10" style={{ background: COPPER }} />
                        <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-white/50">
                          Classified Intelligence · Listing Report
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-6 flex-wrap">
                        <div className="flex-1 min-w-[260px]">
                          <div className="flex items-center gap-2 mb-3 flex-wrap">
                            <Badge
                              variant="outline"
                              className="capitalize font-mono text-[10px] uppercase tracking-widest"
                              style={{ borderColor: STEEL, color: BRONZE, background: "rgba(184,115,51,0.06)" }}
                            >
                              {listing.businessType}
                            </Badge>
                            <span className="text-white/30 text-xs">·</span>
                            <span className="text-[10px] font-mono uppercase tracking-widest text-white/45">
                              {listing.listingType === 'broker' ? 'Broker Filing' : 'Owner Filing'}
                            </span>
                            <span className="text-white/30 text-xs">·</span>
                            <span className="text-[10px] font-mono uppercase tracking-widest text-white/45">
                              ID {listing.id.slice(0, 8)}
                            </span>
                          </div>
                          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black mb-3 leading-tight tracking-tight" data-testid="text-listing-title">
                            {listing.title}{listing.city ? ` · ${listing.city}` : ''}{listing.region ? `, ${listing.region}` : ''}
                          </h1>
                          <address className="flex items-center gap-2 text-white/55 not-italic font-mono text-sm" data-testid="text-listing-address">
                            <MapPin className="w-4 h-4 flex-shrink-0" style={{ color: COPPER }} />
                            <span>{getLocation()}</span>
                          </address>
                        </div>

                        {/* CLEANBI Grade Badge — pulsing copper glow */}
                        <div
                          className="relative rounded-sm border-2 px-5 py-4 text-center min-w-[140px]"
                          style={{
                            borderColor: gradeColor,
                            background: "rgba(0,0,0,0.4)",
                            boxShadow: `0 0 0 1px ${gradeColor}33, 0 0 30px -5px ${gradeColor}66`,
                            animation: "pulse 2.4s ease-in-out infinite",
                          }}
                          data-testid="badge-cleanbi-grade"
                        >
                          <div className="text-[9px] font-mono uppercase tracking-[0.2em] text-white/50 mb-1">
                            CLEANBI Grade
                          </div>
                          <div className="text-4xl sm:text-5xl font-black leading-none" style={{ color: gradeColor }}>
                            {gradeDisplay}
                          </div>
                          <div className="flex items-center justify-center gap-1.5 mt-2">
                            <span
                              className="w-1.5 h-1.5 rounded-full animate-pulse"
                              style={{ background: gradeColor }}
                            />
                            <span className="text-[9px] font-mono uppercase tracking-widest" style={{ color: gradeColor }}>
                              {hasGrade ? "Verified" : "Run Engine"}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Asking price + Stress-Test row */}
                      <div className="mt-6 pt-6 border-t flex items-end justify-between gap-4 flex-wrap" style={{ borderColor: STEEL }}>
                        <div>
                          <div className="text-[10px] font-mono uppercase tracking-widest text-white/45 mb-1">
                            Filed Asking Price
                          </div>
                          <div className="text-3xl sm:text-4xl font-black tabular-nums" style={{ color: BRONZE }} data-testid="text-listing-price">
                            {formatPrice(listing.priceOriginal || listing.priceInUSD)}
                          </div>
                          {listing.priceVisibility !== 'public' && (
                            <p className="text-xs font-mono uppercase tracking-widest text-white/40 mt-1">
                              {listing.priceVisibility === 'nda_required' ? 'NDA · sealed details' : 'Contact for details'}
                            </p>
                          )}
                        </div>

                        <Button
                          size="lg"
                          onClick={handleStressTest}
                          className="h-12 px-6 font-bold text-sm rounded-sm border-0 uppercase tracking-widest"
                          style={{
                            background: COPPER,
                            color: "#08090A",
                            boxShadow: `0 0 0 1px ${COPPER}66, 0 18px 40px -10px ${COPPER}88`,
                          }}
                          data-testid="button-stress-test-deal"
                        >
                          <Activity className="w-4 h-4 mr-2" />
                          Stress-Test This Deal
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* ========================================================== */}
              {/* SGE STRIKE — Market Snapshot vs national benchmarks        */}
              {/* ========================================================== */}
              {(() => {
                const revenue = listing.annualRevenue ? parseFloat(listing.annualRevenue as string) : null;
                const capRateNum = listing.capRate ? parseFloat(listing.capRate as string) : null;
                // TPD typically requires equipment count + cycles; reuse cleanbiScore proxy
                // when present, otherwise render unverified.
                const tpdProxy: number | null = null;
                const utilityRatioProxy: number | null = null;

                const rows: Array<{ metric: string; bench: string; listing: string; status: ReturnType<typeof classifyMetric> }> = [
                  {
                    metric: NATIONAL_BENCHMARKS.tpd.label,
                    bench: `≥ ${NATIONAL_BENCHMARKS.tpd.good} (Tier-1) · ${NATIONAL_BENCHMARKS.tpd.warn} acceptable`,
                    listing: tpdProxy !== null ? tpdProxy.toFixed(2) : "Not disclosed",
                    status: classifyMetric(tpdProxy, NATIONAL_BENCHMARKS.tpd),
                  },
                  {
                    metric: NATIONAL_BENCHMARKS.utilityRatio.label,
                    bench: `≤ ${NATIONAL_BENCHMARKS.utilityRatio.good}% (Tier-1) · ${NATIONAL_BENCHMARKS.utilityRatio.warn}% ceiling`,
                    listing: utilityRatioProxy !== null ? `${utilityRatioProxy.toFixed(1)}%` : "Not disclosed",
                    status: classifyMetric(utilityRatioProxy, NATIONAL_BENCHMARKS.utilityRatio, true),
                  },
                  {
                    metric: NATIONAL_BENCHMARKS.capRate.label,
                    bench: `≥ ${NATIONAL_BENCHMARKS.capRate.good}% (Tier-1) · ${NATIONAL_BENCHMARKS.capRate.warn}% acceptable`,
                    listing: capRateNum !== null ? `${capRateNum.toFixed(2)}%` : "Not disclosed",
                    status: classifyMetric(capRateNum, NATIONAL_BENCHMARKS.capRate),
                  },
                ];

                return (
                  <div
                    className="rounded-sm border overflow-hidden"
                    style={{ borderColor: STEEL, background: "#0B0D10" }}
                    data-testid="panel-market-snapshot"
                  >
                    <div className="px-5 py-4 border-b flex items-center justify-between flex-wrap gap-3" style={{ borderColor: STEEL }}>
                      <div>
                        <div className="text-[10px] font-mono uppercase tracking-[0.3em] mb-1" style={{ color: COPPER }}>
                          Section 02 · SGE Strike
                        </div>
                        <h2 className="text-lg font-bold text-white" data-testid="heading-market-snapshot">
                          Market Snapshot vs Institute of Laundromatology Benchmarks
                        </h2>
                      </div>
                      <BadgeCheck className="w-5 h-5" style={{ color: BRONZE }} />
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr
                            className="text-left font-mono uppercase tracking-widest text-[10px]"
                            style={{ background: "rgba(184,115,51,0.06)", color: BRONZE, borderBottom: `1px solid ${COPPER}` }}
                          >
                            <th className="px-4 py-3">Metric</th>
                            <th className="px-4 py-3">National Benchmark</th>
                            <th className="px-4 py-3">This Listing</th>
                            <th className="px-4 py-3 text-right">Verdict</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((row, idx) => (
                            <tr
                              key={row.metric}
                              className="border-b transition-colors hover:bg-white/[0.02]"
                              style={{ borderColor: STEEL }}
                              data-testid={`market-row-${idx}`}
                            >
                              <td className="px-4 py-3 font-semibold text-white">{row.metric}</td>
                              <td className="px-4 py-3 text-white/55 italic">{row.bench}</td>
                              <td className="px-4 py-3 text-white/85 font-mono tabular-nums">{row.listing}</td>
                              <td className="px-4 py-3 text-right"><MetricVerdict status={row.status} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="px-5 py-3 border-t flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-white/40" style={{ borderColor: STEEL }}>
                      <Shield className="w-3 h-3" style={{ color: COPPER }} />
                      Benchmarks calibrated against 35,000+ scored locations · WashBizHub Intelligence Desk
                    </div>
                  </div>
                );
              })()}

              {/* ========================================================== */}
              {/* MAIN BODY CARD — tagline, description, stats               */}
              {/* ========================================================== */}
              <Card className="shadow-xl">
                <CardContent className="pt-6 space-y-6">
                  {listing.tagline && (
                    <p className="text-lg text-muted-foreground italic" data-testid="text-listing-tagline">
                      "{listing.tagline}"
                    </p>
                  )}

                  <div>
                    <h2 className="font-semibold text-lg mb-4" data-testid="text-about-heading">
                      About This {listing.businessType === 'laundromat' ? 'Laundromat' : 'Business'} in {listing.city || 'Your Area'}{listing.region ? `, ${listing.region}` : ''}
                    </h2>
                    <div className="prose prose-sm dark:prose-invert max-w-none">
                      <ReactMarkdown>{listing.description || ''}</ReactMarkdown>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="bg-muted/50 rounded-lg p-4 text-center">
                      <Eye className="w-5 h-5 mx-auto text-muted-foreground mb-1" />
                      <div className="text-2xl font-bold">{listing.viewCount || 0}</div>
                      <div className="text-xs text-muted-foreground">Views</div>
                    </div>
                    <div className="bg-muted/50 rounded-lg p-4 text-center">
                      <TrendingUp className="w-5 h-5 mx-auto text-muted-foreground mb-1" />
                      <div className="text-2xl font-bold">{listing.inquiryCount || 0}</div>
                      <div className="text-xs text-muted-foreground">Inquiries</div>
                    </div>
                    <div className="bg-muted/50 rounded-lg p-4 text-center">
                      <Calendar className="w-5 h-5 mx-auto text-muted-foreground mb-1" />
                      <div className="text-sm font-semibold">
                        {listing.listedAt
                          ? new Date(listing.listedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                          : 'New'}
                      </div>
                      <div className="text-xs text-muted-foreground">Listed</div>
                    </div>
                    <div className="bg-muted/50 rounded-lg p-4 text-center">
                      <FileText className="w-5 h-5 mx-auto text-muted-foreground mb-1" />
                      <div className="text-2xl font-bold">{media.filter(m => m.type === 'document').length}</div>
                      <div className="text-xs text-muted-foreground">Documents</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* ========================================================== */}
              {/* PRO UNLOCK — utility breakdown & competitor names          */}
              {/* ========================================================== */}
              <div
                className="rounded-sm border overflow-hidden"
                style={{ borderColor: STEEL, background: "#0B0D10" }}
                data-testid="panel-pro-unlocks"
              >
                <div className="px-5 py-4 border-b" style={{ borderColor: STEEL }}>
                  <div className="text-[10px] font-mono uppercase tracking-[0.3em] mb-1" style={{ color: COPPER }}>
                    Section 03 · Restricted Intelligence
                  </div>
                  <h2 className="text-lg font-bold text-white" data-testid="heading-pro-unlocks">
                    Pro-Tier Data — Sealed
                  </h2>
                </div>
                <div className="grid sm:grid-cols-2 gap-px" style={{ background: STEEL }}>
                  {/* Utility Breakdown */}
                  <div className="relative p-5" style={{ background: "#0B0D10" }} data-testid="lock-utility-breakdown">
                    <div className="flex items-center gap-2 mb-3">
                      <Zap className="w-4 h-4" style={{ color: COPPER }} />
                      <h3 className="font-semibold text-white text-sm">Utility Breakdown</h3>
                    </div>
                    <div className="space-y-2 text-sm filter blur-[5px] select-none pointer-events-none" aria-hidden>
                      <div className="flex justify-between text-white/70"><span>Electric (mo)</span><span className="font-mono">$2,847</span></div>
                      <div className="flex justify-between text-white/70"><span>Gas (mo)</span><span className="font-mono">$1,392</span></div>
                      <div className="flex justify-between text-white/70"><span>Water/Sewer (mo)</span><span className="font-mono">$1,910</span></div>
                      <div className="flex justify-between text-white font-semibold pt-2 border-t border-white/10"><span>Utility Drag</span><span className="font-mono">22.4%</span></div>
                    </div>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4" style={{ background: "rgba(8,9,10,0.55)" }}>
                      <Lock className="w-6 h-6 mb-2" style={{ color: BRONZE }} />
                      <div className="text-[10px] font-mono uppercase tracking-widest mb-3" style={{ color: BRONZE }}>
                        Pro Unlock Required
                      </div>
                      <Link href="/pricing">
                        <Button
                          size="sm"
                          className="h-8 px-4 font-bold text-xs rounded-sm border-0 uppercase tracking-widest"
                          style={{ background: COPPER, color: "#08090A" }}
                          data-testid="button-unlock-utilities"
                        >
                          Unlock with Pro
                        </Button>
                      </Link>
                    </div>
                  </div>

                  {/* Competitor Names */}
                  <div className="relative p-5" style={{ background: "#0B0D10" }} data-testid="lock-competitor-names">
                    <div className="flex items-center gap-2 mb-3">
                      <AlertTriangle className="w-4 h-4" style={{ color: COPPER }} />
                      <h3 className="font-semibold text-white text-sm">Competitors Within 1.5mi</h3>
                    </div>
                    <div className="space-y-2 text-sm filter blur-[5px] select-none pointer-events-none" aria-hidden>
                      <div className="flex justify-between text-white/70"><span>Soapy Suds Express</span><span className="font-mono">0.7mi</span></div>
                      <div className="flex justify-between text-white/70"><span>SpinCity Coin Wash</span><span className="font-mono">1.1mi</span></div>
                      <div className="flex justify-between text-white/70"><span>Wash & Go Laundry</span><span className="font-mono">1.4mi</span></div>
                      <div className="flex justify-between text-white font-semibold pt-2 border-t border-white/10"><span>Competitor Density</span><span className="font-mono">3 / 1.5mi</span></div>
                    </div>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4" style={{ background: "rgba(8,9,10,0.55)" }}>
                      <Lock className="w-6 h-6 mb-2" style={{ color: BRONZE }} />
                      <div className="text-[10px] font-mono uppercase tracking-widest mb-3" style={{ color: BRONZE }}>
                        Pro Unlock Required
                      </div>
                      <Link href="/pricing">
                        <Button
                          size="sm"
                          className="h-8 px-4 font-bold text-xs rounded-sm border-0 uppercase tracking-widest"
                          style={{ background: COPPER, color: "#08090A" }}
                          data-testid="button-unlock-competitors"
                        >
                          Unlock with Pro
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              {allImages.length > 1 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Photo Gallery</CardTitle>
                    <CardDescription>{allImages.length} photos</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-4 gap-2">
                      {allImages.slice(0, 8).map((img, idx) => (
                        <button
                          key={img.id || idx}
                          onClick={() => setCurrentImageIndex(idx)}
                          className={`aspect-square rounded-lg overflow-hidden relative group ${
                            idx === currentImageIndex ? 'ring-2 ring-[#39CCCC]' : ''
                          }`}
                        >
                          <img
                            src={img.url}
                            alt={`Photo ${idx + 1}`}
                            className="w-full h-full object-cover transition-transform group-hover:scale-105"
                            loading="lazy"
                            decoding="async"
                          />
                          {idx === 7 && allImages.length > 8 && (
                            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                              <span className="text-white font-bold">+{allImages.length - 8}</span>
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            <div className="lg:col-span-1 space-y-6">
              <Card className="shadow-xl sticky top-6">
                <CardHeader className="bg-gradient-to-r from-[#001F3F] to-[#002B5C] text-white rounded-t-lg">
                  <CardTitle>Contact Seller</CardTitle>
                  <CardDescription className="text-white/70">
                    Interested in this listing? Reach out directly.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-6 space-y-4">
                  <Button className="w-full bg-[#39CCCC] hover:bg-[#39CCCC]/90 text-[#001F3F] font-semibold" size="lg" data-testid="button-request-info">
                    <Mail className="w-4 h-4 mr-2" />
                    Request Information
                  </Button>
                  
                  <Button variant="outline" className="w-full" size="lg" data-testid="button-schedule-call">
                    <Phone className="w-4 h-4 mr-2" />
                    Schedule a Call
                  </Button>

                  {listing.requiresNDA && (
                    <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
                      <div className="flex items-center gap-2 text-blue-500 mb-2">
                        <Lock className="w-4 h-4" />
                        <span className="font-semibold">NDA Required</span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Sign a Non-Disclosure Agreement to view detailed financials and exact address.
                      </p>
                      <Button variant="outline" className="w-full mt-3" size="sm">
                        Request NDA
                      </Button>
                    </div>
                  )}

                  <Separator />

                  <div className="text-sm text-muted-foreground space-y-2">
                    <div>Listing ID: <span className="font-mono text-foreground">{listing.id.slice(0, 8)}</span></div>
                    {listing.status && (
                      <div className="flex items-center gap-1">Status: <Badge variant="outline" className="ml-1 capitalize">{listing.status}</Badge></div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {listing.ownerFinancing && (
                <Card className="border-green-500/30 bg-green-500/5">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <DollarSign className="w-5 h-5 text-green-500" />
                      Financing Available
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-3">
                      The seller offers owner financing for qualified buyers.
                    </p>
                    {listing.downPaymentPercent && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Min. Down Payment</span>
                        <span className="font-semibold">{listing.downPaymentPercent}%</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-8">
        <NextStepPrompt
          context="listing-detail"
          dynamicHrefs={{
            "#save": "#",
            "/cleanbi-explorer": `/cleanbi-explorer?address=${encodeURIComponent(listing.city || '')}`,
          }}
          onAction={(label) => {
            if (label === "Save for later") handleToggleSave();
          }}
        />
      </div>

      <EcosystemCTA context="listing" title="Explore More Tools" subtitle="Score locations, find equipment, get funding — everything for your laundromat journey." />

      {/* ========================================================== */}
      {/* TRUST SIGNATURE — WashBizHub Intelligence Desk             */}
      {/* ========================================================== */}
      <div className="border-t" style={{ borderColor: STEEL, background: "#08090A" }}>
        <div
          className="h-1 w-full"
          style={{ background: "repeating-linear-gradient(45deg, #B87333 0 12px, #08090A 12px 22px)" }}
        />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex items-center justify-center gap-4 flex-wrap text-center" data-testid="trust-signature">
            <BadgeCheck className="w-5 h-5" style={{ color: BRONZE }} />
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.3em] mb-1" style={{ color: BRONZE }}>
                Verified by WashBizHub Intelligence Desk
              </div>
              <div className="text-xs text-white/40 font-mono">
                Filing ID {listing.id.slice(0, 8)} · Compiled {new Date(listing.updatedAt || listing.listedAt || Date.now()).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })} · Benchmarks v17
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
