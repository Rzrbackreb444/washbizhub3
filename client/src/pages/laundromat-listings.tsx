import { useState } from "react";
import { useLocation, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import heroBg from "@assets/AdobeStock_799929779_1765740738395.webp";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { 
  Store, MapPin, Search, Plus, Target, CheckCircle2, ArrowRight, Home, Loader2, Bell
} from "lucide-react";
import { SEO } from "@/components/SEO";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const listingsStructuredData = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  "name": "Laundromats For Sale",
  "description": "Browse laundromats for sale across the United States. Simple classifieds with CLEANBI location scores.",
  "url": "https://washbizhub.com/laundromat-listings",
  "itemListOrder": "Descending"
};

const GRADE_COLORS: Record<string, string> = {
  "A": "#22C55E",
  "B": "#A3E635",
  "C": "#FBBF24",
  "Needs Work": "#C8A661"
};

const US_STATES = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA", "HI", "ID", "IL", "IN", "IA", 
  "KS", "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ", 
  "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC", "SD", "TN", "TX", "UT", "VT", 
  "VA", "WA", "WV", "WI", "WY"
];

interface LaundroListing {
  id: string;
  title: string;
  location: string;
  state: string;
  address?: string;
  price: number;
  annualRevenue: number;
  monthlyProfit: number;
  featured: boolean;
  verified: boolean;
  cleanbiScore: number | null;
  cleanbiGrade: string | null;
  includesRealEstate: boolean;
  machineCount?: number;
  sqft?: number;
  images: string[];
  description: string;
  createdAt: string;
}

function getGradeFromScore(score: number): string {
  if (score >= 85) return "A";
  if (score >= 70) return "B";
  if (score >= 55) return "C";
  return "Needs Work";
}

export default function LaundromatListings() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedState, setSelectedState] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("featured");
  const [cleanbiLoadingId, setCleanbiLoadingId] = useState<string | null>(null);
  const [alertEmail, setAlertEmail] = useState("");
  const [alertPopoverOpen, setAlertPopoverOpen] = useState(false);
  const { toast } = useToast();

  const alertMutation = useMutation({
    mutationFn: async (email: string) => {
      const criteria: Record<string, string> = {};
      if (searchQuery) criteria.searchQuery = searchQuery;
      if (selectedState !== "all") criteria.state = selectedState;
      await apiRequest("POST", "/api/alerts", {
        email,
        alertType: "listing",
        criteria,
      });
    },
    onSuccess: () => {
      toast({
        title: "Alerts Enabled",
        description: "You will be notified when new listings match your search.",
      });
      setAlertEmail("");
      setAlertPopoverOpen(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create alert. Please try again.",
        variant: "destructive",
      });
    },
  });

  const { data: allListingsData = [], isLoading, isError } = useQuery<any[]>({
    queryKey: ['/api/listings?status=active'],
    staleTime: 60000,
  });

  const transformListing = (l: any): LaundroListing => ({
    id: l.id?.toString() || l.slug || "unknown",
    title: l.title || "Untitled Listing",
    location: l.city || "Unknown",
    state: l.region || "",
    address: l.exactAddress || `${l.city || ""}, ${l.region || ""}`,
    price: parseFloat(l.priceInUSD || l.priceOriginal || "0"),
    annualRevenue: l.financials?.annualRevenue ? parseFloat(l.financials.annualRevenue) : 0,
    monthlyProfit: l.financials?.cashFlow ? parseFloat(l.financials.cashFlow) / 12 : 0,
    featured: l.subscriptionTier === 'diamond' || l.subscriptionTier === 'showcase' || l.featured || l.carouselFeatured,
    verified: true,
    cleanbiScore: l.cleanbiScore || null,
    cleanbiGrade: l.cleanbiGrade || (l.cleanbiScore ? getGradeFromScore(l.cleanbiScore) : null),
    includesRealEstate: l.includesRealEstate || false,
    machineCount: l.machineCount || undefined,
    sqft: l.squareFeet || undefined,
    images: l.featuredImage ? [l.featuredImage] : l.images || [],
    description: l.tagline || l.description || "",
    createdAt: l.createdAt || new Date().toISOString(),
  });

  const listings: LaundroListing[] = allListingsData.map(transformListing);

  const filteredListings = listings
    .filter((l) => {
      const matchesSearch = l.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        l.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
        l.state.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesState = selectedState === "all" || l.state === selectedState;
      return matchesSearch && matchesState;
    })
    .sort((a, b) => {
      if (sortBy === "featured") return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
      if (sortBy === "price-low") return a.price - b.price;
      if (sortBy === "price-high") return b.price - a.price;
      if (sortBy === "score") return (b.cleanbiScore ?? 0) - (a.cleanbiScore ?? 0);
      return 0;
    });

  return (
    <>
      <SEO
        title="Laundromats for Sale — Verified Listings 2026"
        description="Browse laundromats and coin laundry businesses for sale across the US. CLEANBI location scores, verified financials, and direct broker contact. Updated daily."
        canonicalUrl="/laundromat-listings"
        ogType="website"
        keywords={[
          "laundromat for sale", "buy laundromat", "laundromat business for sale",
          "coin laundry for sale", "laundromat listings", "laundromat investment"
        ]}
        structuredData={[listingsStructuredData]}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Classifieds", url: "/laundromat-listings" }
        ]}
      />

      <div className="min-h-screen bg-white">
        {/* Hero */}
        <div className="relative overflow-hidden min-h-[300px] flex items-center" style={{ background: "linear-gradient(135deg, #EFF5FA 0%, #FAFCFE 50%, #F0F7FF 100%)" }}>
          <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 w-full">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
              <div>
                <div className="text-[#2BB5B2] text-xs font-bold tracking-widest uppercase mb-2">WashBizHub Marketplace</div>
                <h1 className="text-4xl sm:text-5xl font-black text-[#1D3461] tracking-tight leading-none" data-testid="heading-classifieds" style={{ fontFamily: 'Bebas Neue, Impact, sans-serif' }}>
                  Laundromats<br />for Sale
                </h1>
                <p className="text-[#1D3461]/55 text-sm mt-3">
                  {listings.length} listings across the US — CLEANBI scored &amp; verified
                </p>
              </div>
              <div className="flex gap-3 flex-wrap">
                <Link href="/list-your-laundromat">
                  <Button className="font-bold" style={{ background: "#C8A661", color: "#1D3461" }} data-testid="button-post-listing">
                    <Plus className="h-4 w-4 mr-2" /> Post a Listing
                  </Button>
                </Link>
                <Link href="/cleanbi-explorer">
                  <Button variant="outline" className="border-[#1D3461]/40 text-[#1D3461]" data-testid="link-cleanbi-header">
                    <Target className="h-4 w-4 mr-2" /> Score a Location
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="border-b border-gray-200 bg-gray-50">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
            <div className="flex gap-2 sm:gap-3 flex-wrap">
              <div className="flex-1 basis-full sm:basis-0 sm:min-w-[200px] relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search city or keyword..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 border-gray-300 dark:border-gray-700"
                  data-testid="input-listings-search"
                  aria-label="Search laundromat listings by city, state, or keyword"
                />
              </div>
              <Select value={selectedState} onValueChange={setSelectedState}>
                <SelectTrigger className="w-24 sm:w-28 border-gray-300 dark:border-gray-700" data-testid="select-state">
                  <SelectValue placeholder="State" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All States</SelectItem>
                  {US_STATES.map(state => (
                    <SelectItem key={state} value={state}>{state}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-28 sm:w-36 border-gray-300 dark:border-gray-700" data-testid="select-sort">
                  <SelectValue placeholder="Sort" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="featured">Featured</SelectItem>
                  <SelectItem value="price-low">Price: Low</SelectItem>
                  <SelectItem value="price-high">Price: High</SelectItem>
                  <SelectItem value="score">CLEANBI Score</SelectItem>
                </SelectContent>
              </Select>
              <Popover open={alertPopoverOpen} onOpenChange={setAlertPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="icon" className="border-gray-300 dark:border-gray-700" data-testid="button-get-alerts" aria-label="Notifications">
                    <Bell className="h-4 w-4" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-72" align="end">
                  <div className="space-y-3">
                    <div>
                      <h4 className="font-semibold text-sm" data-testid="text-alert-heading">Get New Listing Alerts</h4>
                      <p className="text-xs text-muted-foreground mt-1">
                        {selectedState !== "all" || searchQuery
                          ? "Get notified when listings match your current filters."
                          : "Get notified when new listings are posted."}
                      </p>
                    </div>
                    <Input
                      type="email"
                      placeholder="your@email.com"
                      value={alertEmail}
                      onChange={(e) => setAlertEmail(e.target.value)}
                      data-testid="input-alert-email"
                    />
                    <Button
                      className="w-full font-semibold"
                      style={{ background: "#2BB5B2", color: "white" }}
                      disabled={!alertEmail || alertMutation.isPending}
                      onClick={() => alertMutation.mutate(alertEmail)}
                      data-testid="button-submit-alert"
                    >
                      {alertMutation.isPending ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Bell className="h-4 w-4 mr-2" />
                      )}
                      Enable Alerts
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
            {(searchQuery || selectedState !== "all") && (
              <p className="text-xs text-gray-500 mt-2" data-testid="text-results-count">
                Showing {filteredListings.length} of {listings.length} listings
                {selectedState !== "all" && ` in ${selectedState}`}
              </p>
            )}
          </div>
        </div>

        {/* Listings */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
          {isLoading ? (
            <div className="text-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-gray-400 mx-auto mb-3" />
              <p className="text-sm text-gray-500">Loading listings...</p>
            </div>
          ) : isError ? (
            <div className="text-center py-16" data-testid="listings-error-state">
              <Store className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-1">Unable to load listings</h3>
              <p className="text-sm text-gray-500 mb-4">Check your connection and try again.</p>
              <Button variant="outline" onClick={() => window.location.reload()} data-testid="button-listings-retry">
                Retry
              </Button>
            </div>
          ) : filteredListings.length === 0 ? (
            <div className="text-center py-16">
              <Store className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-1">No listings found</h3>
              <p className="text-sm text-gray-500 mb-4">Try adjusting your search or filters</p>
              <Button variant="outline" onClick={() => { setSearchQuery(""); setSelectedState("all"); }} data-testid="button-clear-filters">
                Clear Filters
              </Button>
            </div>
          ) : (
            <div className="space-y-4" data-testid="listings-grid">
              {filteredListings.map((listing) => (
                <Card key={listing.id} className="overflow-visible" data-testid={`listing-${listing.id}`}>
                  <div className="flex flex-col sm:flex-row">
                    {/* Image */}
                    <div className="sm:w-48 h-40 sm:h-auto shrink-0 bg-gray-100 dark:bg-gray-800 relative">
                      {listing.images[0] ? (
                        <img
                          src={listing.images[0]}
                          alt={listing.title}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          decoding="async"
                          onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Store className="h-10 w-10 text-gray-300 dark:text-gray-600" />
                        </div>
                      )}
                      {/* CLEANBI Badge — only shown when a real score exists */}
                      {listing.cleanbiScore !== null && listing.cleanbiGrade && (
                        <div className="absolute top-2 right-2">
                          <div
                            className="w-10 h-10 rounded-md flex flex-col items-center justify-center text-white font-bold text-xs"
                            style={{ backgroundColor: GRADE_COLORS[listing.cleanbiGrade] }}
                            data-testid={`badge-grade-${listing.id}`}
                          >
                            <span className="text-sm font-black leading-none">{listing.cleanbiGrade}</span>
                            <span className="text-[8px] opacity-80">{listing.cleanbiScore}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Details */}
                    <div className="flex-1 p-4 sm:p-5 min-w-0">
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            {listing.featured && (
                              <Badge className="no-default-hover-elevate no-default-active-elevate text-xs bg-[#C8A661] text-white border-0">Featured</Badge>
                            )}
                            {listing.includesRealEstate && (
                              <Badge variant="outline" className="text-xs">
                                <Home className="h-2.5 w-2.5 mr-1" /> Includes RE
                              </Badge>
                            )}
                            {listing.verified && (
                              <Badge variant="outline" className="text-xs text-green-600 border-green-300">
                                <CheckCircle2 className="h-2.5 w-2.5 mr-1" /> Verified
                              </Badge>
                            )}
                          </div>
                          <h3 className="font-bold text-[#09152B] dark:text-white text-base sm:text-lg truncate" data-testid={`text-title-${listing.id}`}>
                            {listing.title}
                          </h3>
                          <p className="text-sm text-gray-500 flex items-center gap-1 mt-0.5">
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            {listing.location}, {listing.state}
                          </p>
                        </div>
                        <p className="text-xl sm:text-2xl font-black text-[#09152B] dark:text-white whitespace-nowrap" data-testid={`text-price-${listing.id}`}>
                          ${listing.price >= 1000 ? `${(listing.price / 1000).toFixed(0)}K` : listing.price.toLocaleString()}
                        </p>
                      </div>

                      {/* Key Stats */}
                      <div className="flex gap-4 mt-3 text-sm flex-wrap">
                        {listing.annualRevenue > 0 && (
                          <div data-testid={`stat-revenue-${listing.id}`}>
                            <span className="text-gray-500">Revenue:</span>{" "}
                            <span className="font-semibold text-green-600 dark:text-green-400">${(listing.annualRevenue / 1000).toFixed(0)}K/yr</span>
                          </div>
                        )}
                        {listing.monthlyProfit > 0 && (
                          <div>
                            <span className="text-gray-500">Cash Flow:</span>{" "}
                            <span className="font-semibold text-[#09152B] dark:text-white">${listing.monthlyProfit.toLocaleString()}/mo</span>
                          </div>
                        )}
                        {listing.machineCount && (
                          <div>
                            <span className="text-gray-500">Machines:</span>{" "}
                            <span className="font-semibold text-[#09152B] dark:text-white">{listing.machineCount}</span>
                          </div>
                        )}
                      </div>

                      {listing.description && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 line-clamp-1">{listing.description}</p>
                      )}

                      {/* Actions */}
                      <div className="flex gap-2 mt-3 flex-wrap">
                        <Button size="sm" onClick={() => setLocation(`/listing/${listing.id}`)}
                          className="font-semibold" style={{ background: "#1D3461", color: "white" }} data-testid={`button-view-${listing.id}`}>
                          View Details <ArrowRight className="h-3.5 w-3.5 ml-1" />
                        </Button>
                        <Button size="sm" variant="outline"
                          disabled={cleanbiLoadingId === listing.id}
                          onClick={() => {
                            setCleanbiLoadingId(listing.id);
                            setLocation(`/cleanbi-explorer?address=${encodeURIComponent(listing.address || listing.location + ", " + listing.state)}`);
                          }}
                          data-testid={`button-cleanbi-${listing.id}`}>
                          {cleanbiLoadingId === listing.id ? (
                            <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                          ) : (
                            <Target className="h-3.5 w-3.5 mr-1" />
                          )}
                          CLEANBI
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Simple Bottom CTA */}
          {!isLoading && (
            <div className="mt-10 text-center py-8 border-t border-gray-200">
              <h3 className="text-lg font-bold text-[#1D3461] mb-2">Have a laundromat to sell?</h3>
              <p className="text-sm text-gray-500 mb-4">List it here for free and reach buyers nationwide.</p>
              <Link href="/list-your-laundromat">
                <Button className="font-semibold" style={{ background: "#C8A661", color: "#1D3461" }} data-testid="button-post-listing-bottom">
                  <Plus className="h-4 w-4 mr-2" /> Post a Free Listing
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </>
  );
}