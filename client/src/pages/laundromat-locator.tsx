import { useState, useEffect, useMemo, lazy, Suspense } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { SeoHead } from "@/components/SeoHead";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  MapPin, Search, Clock, Phone, Navigation2, Plus, Building2, CheckCircle,
  Loader2, Star, Locate, List, Map as MapIcon, Globe, ArrowRight, X
} from "lucide-react";
import type { Laundromat } from "@shared/schema";

const LazyMap = lazy(() => import("@vis.gl/react-google-maps").then(m => ({ default: m.Map })));
const LazyMarker = lazy(() => import("@vis.gl/react-google-maps").then(m => ({ default: m.AdvancedMarker ?? m.Marker })));
const LazyAPIProvider = lazy(() => import("@vis.gl/react-google-maps").then(m => ({ default: m.APIProvider })));

interface LaundromatWithDistance extends Laundromat {
  distance?: string;
  distanceMiles?: number;
  isOpen?: boolean;
}

const listingFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  address: z.string().min(5, "Address is required"),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required").max(2, "Use 2-letter state code"),
  zipCode: z.string().min(5, "Zip code must be 5 digits").max(10),
  phone: z.string().optional(),
});

type ListingFormData = z.infer<typeof listingFormSchema>;

const US_STATES = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA",
  "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD",
  "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ",
  "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC",
  "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY"
];

const STATE_NAMES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California",
  CO: "Colorado", CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia",
  HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa",
  KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland",
  MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri",
  MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey",
  NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio",
  OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina",
  SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont",
  VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming"
};

function LocatorMap({ laundromats, userLocation }: { laundromats: LaundromatWithDistance[]; userLocation: { lat: number; lng: number } | null }) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";
  const mappable = laundromats.filter(l => l.latitude && l.longitude).slice(0, 200);
  const center = userLocation || { lat: 39.8283, lng: -98.5795 };
  const zoom = userLocation ? 11 : 4;

  if (!apiKey) {
    return (
      <div className="flex flex-col items-center justify-center h-[500px] bg-white/5 rounded-xl border border-white/10">
        <MapIcon className="w-12 h-12 text-white/30 mb-3" />
        <p className="text-white/50 text-sm">Map requires Google Maps API key</p>
      </div>
    );
  }

  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-[500px] bg-white/5 rounded-xl border border-white/10">
        <Loader2 className="w-8 h-8 text-[#C8A661] animate-spin" />
      </div>
    }>
      <LazyAPIProvider apiKey={apiKey}>
        <div className="h-[500px] rounded-xl overflow-hidden border border-white/10">
          <LazyMap
            defaultCenter={center}
            defaultZoom={zoom}
            gestureHandling="cooperative"
            disableDefaultUI={false}
            zoomControl={true}
            mapTypeControl={false}
            streetViewControl={false}
            fullscreenControl={true}
            colorScheme="DARK"
          >
            {mappable.map(l => (
              <LazyMarker
                key={l.id}
                position={{ lat: Number(l.latitude), lng: Number(l.longitude) }}
                title={`${l.name} — ${l.address}, ${l.city}, ${l.state}`}
              />
            ))}
          </LazyMap>
        </div>
      </LazyAPIProvider>
    </Suspense>
  );
}

export default function LaundromatLocator() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locatingUser, setLocatingUser] = useState(false);
  const [activeTab, setActiveTab] = useState("list");

  const form = useForm<ListingFormData>({
    resolver: zodResolver(listingFormSchema),
    defaultValues: { name: "", address: "", city: "", state: "", zipCode: "", phone: "" },
  });

  const requestLocation = () => {
    if (!navigator.geolocation) {
      toast({ title: "Geolocation not supported", description: "Your browser doesn't support location services.", variant: "destructive" });
      return;
    }
    setLocatingUser(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
        setLocatingUser(false);
        toast({ title: "Location found", description: "Showing laundromats sorted by distance." });
      },
      () => {
        setLocatingUser(false);
        toast({ title: "Location access denied", description: "Enable location in your browser settings, or search by city/state.", variant: "destructive" });
      },
      { timeout: 10000 }
    );
  };

  const { data: laundromats = [], isLoading } = useQuery<Laundromat[]>({
    queryKey: ["/api/laundromats", stateFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (stateFilter) params.append("state", stateFilter);
      const res = await fetch(`/api/laundromats?${params}`);
      return res.json();
    },
  });

  const listingMutation = useMutation({
    mutationFn: async (data: ListingFormData) => {
      return apiRequest("/api/laundromats", { method: "POST", body: JSON.stringify(data) });
    },
    onSuccess: () => {
      toast({ title: "Listing Submitted!", description: "Your laundromat has been added. It will appear after verification." });
      setDialogOpen(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/laundromats"] });
    },
    onError: (error: any) => {
      toast({ title: "Submission Failed", description: error.message || "Please try again later.", variant: "destructive" });
    },
  });

  const laundromatsList: LaundromatWithDistance[] = useMemo(() => {
    const list = laundromats.map((l) => {
      const dist = l.latitude && l.longitude && userLocation
        ? calculateDistanceRaw(userLocation.lat, userLocation.lng, Number(l.latitude), Number(l.longitude))
        : undefined;
      return {
        ...l,
        distanceMiles: dist,
        distance: dist !== undefined ? (dist < 0.1 ? "< 0.1 mi" : `${dist.toFixed(1)} mi`) : undefined,
        isOpen: isCurrentlyOpen(l.hours),
      };
    });
    if (userLocation) {
      list.sort((a, b) => (a.distanceMiles ?? 99999) - (b.distanceMiles ?? 99999));
    }
    return list;
  }, [laundromats, userLocation]);

  const filteredLaundromats = useMemo(() =>
    laundromatsList.filter(
      (l) =>
        l.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        l.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
        l.city.toLowerCase().includes(searchQuery.toLowerCase())
    ), [laundromatsList, searchQuery]);

  const stateCount = useMemo(() => {
    const states = new Set(laundromats.map(l => l.state));
    return states.size;
  }, [laundromats]);

  const verifiedCount = useMemo(() => laundromats.filter(l => l.verified).length, [laundromats]);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "WashBizHub Laundromat Locator",
    description: "Find laundromats near any US address with hours, ratings, and directions.",
    url: "https://washbizhub.com/laundromat-locator",
  };

  return (
    <>
      <SeoHead
        title="Laundromat Locator - Find Laundromats Near You — WashBizHub"
        description="Find laundromats near you. Search by city, state, or zip code. View hours, phone, and get directions. Free to list your laundromat business."
        keywords={["laundromat finder", "find laundromat", "laundromat near me", "laundry locations", "wash near me", "laundromat map", "list my laundromat"]}
        canonical="https://washbizhub.com/laundromat-locator"
        structuredData={structuredData}
      />

      <div className="min-h-screen bg-gradient-to-br from-[#1e3a5f] via-[#0f1d2f] to-[#0a1420]">
        <div className="container mx-auto px-4 py-12 md:py-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center mb-10"
          >
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-[#C8A661] to-[#8b6914] mb-5 shadow-xl">
              <MapPin className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-3" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
              Laundromat Locator
            </h1>
            <p className="text-lg text-white/60 max-w-2xl mx-auto mb-6">
              Search {laundromats.length > 0 ? laundromats.length.toLocaleString() : "thousands of"} laundromats across {stateCount || 50} states
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button
                size="lg"
                onClick={requestLocation}
                disabled={locatingUser}
                className="gap-2 bg-[#2BB5B2] text-white shadow-lg"
                data-testid="button-near-me"
              >
                {locatingUser ? <Loader2 className="w-4 h-4 animate-spin" /> : <Locate className="w-4 h-4" />}
                {locatingUser ? "Finding you..." : "Near Me"}
              </Button>

              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="lg" variant="outline" className="gap-2 border-[#C8A661]/50 text-[#C8A661]" data-testid="button-list-business">
                    <Plus className="w-4 h-4" />
                    List Your Laundromat Free
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-gradient-to-br from-[#1e3a5f] to-[#0f1d2f] border border-[#C8A661]/30 text-white max-w-md shadow-2xl rounded-2xl">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-xl" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                      <Building2 className="w-5 h-5 text-[#C8A661]" />
                      List Your Laundromat
                    </DialogTitle>
                    <DialogDescription className="text-white/60">
                      Add your laundromat to our directory — free and helps customers find you.
                    </DialogDescription>
                  </DialogHeader>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit((data) => listingMutation.mutate(data))} className="space-y-4">
                      <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-white">Business Name</FormLabel>
                          <FormControl><Input {...field} placeholder="Downtown Laundromat" data-testid="input-listing-name" className="bg-white/10 border-white/20 text-white" /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="address" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-white">Street Address</FormLabel>
                          <FormControl><Input {...field} placeholder="123 Main St" data-testid="input-listing-address" className="bg-white/10 border-white/20 text-white" /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <div className="grid grid-cols-2 gap-4">
                        <FormField control={form.control} name="city" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white">City</FormLabel>
                            <FormControl><Input {...field} placeholder="Dallas" data-testid="input-listing-city" className="bg-white/10 border-white/20 text-white" /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="state" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white">State</FormLabel>
                            <FormControl><Input {...field} placeholder="TX" maxLength={2} data-testid="input-listing-state" className="bg-white/10 border-white/20 text-white uppercase" /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )} />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <FormField control={form.control} name="zipCode" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white">Zip Code</FormLabel>
                            <FormControl><Input {...field} placeholder="75201" data-testid="input-listing-zip" className="bg-white/10 border-white/20 text-white" /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField control={form.control} name="phone" render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-white">Phone (Optional)</FormLabel>
                            <FormControl><Input {...field} type="tel" placeholder="(555) 123-4567" data-testid="input-listing-phone" className="bg-white/10 border-white/20 text-white" /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )} />
                      </div>
                      <Button type="submit" data-testid="button-submit-listing" className="w-full bg-gradient-to-r from-[#C8A661] to-[#8b6914] text-white font-semibold shadow-lg" disabled={listingMutation.isPending}>
                        {listingMutation.isPending ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" />Submitting...</>) : (<><CheckCircle className="w-4 h-4 mr-2" />Add My Laundromat</>)}
                      </Button>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>
          </motion.div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl mx-auto mb-8">
            {[
              { label: "Locations", value: laundromats.length.toLocaleString(), icon: MapPin },
              { label: "States", value: String(stateCount || 50), icon: Globe },
              { label: "Verified", value: String(verifiedCount), icon: CheckCircle },
              { label: "Free to List", value: "Always", icon: Plus },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4 py-3">
                <Icon className="w-5 h-5 text-[#C8A661] flex-shrink-0" />
                <div>
                  <div className="text-white font-semibold text-lg leading-tight" data-testid={`stat-${label.toLowerCase()}`}>{value}</div>
                  <div className="text-white/50 text-xs">{label}</div>
                </div>
              </div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="max-w-6xl mx-auto mb-6"
          >
            <Card className="bg-white/5 backdrop-blur-md border border-white/10 shadow-xl rounded-xl">
              <CardContent className="p-4">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                    <Input
                      placeholder="Search by name, address, or city..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 bg-white/10 border-white/20 text-white placeholder:text-white/40 focus:border-[#C8A661] focus:ring-[#C8A661]/20"
                      data-testid="input-locator-search"
                    />
                    {searchQuery && (
                      <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70">
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <select
                    value={stateFilter}
                    onChange={(e) => setStateFilter(e.target.value)}
                    className="px-3 py-2 bg-white/10 border border-white/20 rounded-md text-white text-sm focus:border-[#C8A661] focus:outline-none focus:ring-2 focus:ring-[#C8A661]/20 min-w-[140px]"
                    data-testid="select-state"
                  >
                    <option value="" className="bg-[#1e3a5f]">All States</option>
                    {US_STATES.map((st) => (
                      <option key={st} value={st} className="bg-[#1e3a5f]">{st} — {STATE_NAMES[st]}</option>
                    ))}
                  </select>
                </div>
                {(searchQuery || stateFilter) && (
                  <div className="flex items-center gap-2 mt-3 flex-wrap">
                    <span className="text-white/50 text-xs">Filters:</span>
                    {searchQuery && (
                      <Badge variant="secondary" className="text-xs gap-1 cursor-pointer" onClick={() => setSearchQuery("")}>
                        "{searchQuery}" <X className="w-3 h-3" />
                      </Badge>
                    )}
                    {stateFilter && (
                      <Badge variant="secondary" className="text-xs gap-1 cursor-pointer" onClick={() => setStateFilter("")}>
                        {STATE_NAMES[stateFilter] || stateFilter} <X className="w-3 h-3" />
                      </Badge>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Loader2 className="w-8 h-8 text-[#C8A661] animate-spin" />
              <p className="text-white/50 text-sm">Loading laundromats...</p>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="max-w-6xl mx-auto"
            >
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
                  <TabsList className="bg-white/10 border border-white/10 rounded-lg p-1">
                    <TabsTrigger value="list" className="gap-1.5 rounded-md data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#C8A661] data-[state=active]:to-[#8b6914] data-[state=active]:text-white data-[state=active]:shadow-md" data-testid="tab-list">
                      <List className="w-4 h-4" /> List
                    </TabsTrigger>
                    <TabsTrigger value="map" className="gap-1.5 rounded-md data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#C8A661] data-[state=active]:to-[#8b6914] data-[state=active]:text-white data-[state=active]:shadow-md" data-testid="tab-map">
                      <MapIcon className="w-4 h-4" /> Map
                    </TabsTrigger>
                  </TabsList>
                  <p className="text-white/50 text-sm">
                    <strong className="text-[#d4a030]">{filteredLaundromats.length.toLocaleString()}</strong> laundromat{filteredLaundromats.length !== 1 ? "s" : ""}
                    {stateFilter ? ` in ${STATE_NAMES[stateFilter] || stateFilter}` : ""}
                    {userLocation ? " (sorted by distance)" : ""}
                  </p>
                </div>

                <TabsContent value="list" className="mt-0">
                  {filteredLaundromats.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredLaundromats.slice(0, 60).map((laundromat, index) => (
                        <motion.div
                          key={laundromat.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.5) }}
                        >
                          <Card
                            className="bg-white/5 border border-white/10 rounded-xl hover:border-[#C8A661]/30 transition-colors"
                            data-testid={`card-laundromat-${laundromat.id}`}
                          >
                            <CardContent className="p-4 space-y-3">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <h3 className="text-white font-semibold text-base truncate">{laundromat.name}</h3>
                                  <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                                    {laundromat.verified && (
                                      <Badge variant="secondary" className="text-xs bg-green-500/15 text-green-400 border-green-500/20">
                                        <CheckCircle className="w-3 h-3 mr-1" />Verified
                                      </Badge>
                                    )}
                                    {laundromat.featured && (
                                      <Badge variant="secondary" className="text-xs bg-[#C8A661]/15 text-[#d4a030] border-[#C8A661]/20">
                                        <Star className="w-3 h-3 mr-1" />Featured
                                      </Badge>
                                    )}
                                    {laundromat.distance && (
                                      <Badge variant="secondary" className="text-xs bg-[#2BB5B2]/15 text-[#2BB5B2] border-[#2BB5B2]/20">
                                        {laundromat.distance}
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                                <a
                                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${laundromat.address}, ${laundromat.city}, ${laundromat.state} ${laundromat.zipCode}`)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  data-testid={`button-navigate-${laundromat.id}`}
                                >
                                  <Button variant="outline" size="icon" className="border-[#C8A661]/40 text-[#C8A661] flex-shrink-0" aria-label="Get directions">
                                    <Navigation2 className="w-4 h-4" />
                                  </Button>
                                </a>
                              </div>

                              <div className="flex items-start gap-2 text-white/70">
                                <MapPin className="w-4 h-4 mt-0.5 text-[#C8A661] flex-shrink-0" />
                                <div className="text-sm leading-snug">
                                  <div>{laundromat.address}</div>
                                  <div className="text-white/45">{laundromat.city}, {laundromat.state} {laundromat.zipCode}</div>
                                </div>
                              </div>

                              {laundromat.phone && (
                                <a
                                  href={`tel:${laundromat.phone}`}
                                  className="flex items-center gap-2 text-white/70 hover:text-[#d4a030] transition-colors"
                                  data-testid={`button-call-${laundromat.id}`}
                                >
                                  <Phone className="w-4 h-4 text-[#C8A661]" />
                                  <span className="text-sm">{laundromat.phone}</span>
                                </a>
                              )}

                              {laundromat.hours && typeof laundromat.hours === "string" && (
                                <div className="flex items-center gap-2 text-white/50">
                                  <Clock className="w-4 h-4 text-[#C8A661]" />
                                  <span className="text-sm truncate">{laundromat.hours}</span>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      searchQuery={searchQuery}
                      stateFilter={stateFilter}
                      onClear={() => { setSearchQuery(""); setStateFilter(""); }}
                      onListOpen={() => setDialogOpen(true)}
                    />
                  )}
                  {filteredLaundromats.length > 60 && (
                    <p className="text-center text-white/40 text-sm mt-6">
                      Showing first 60 of {filteredLaundromats.length.toLocaleString()} results. Use search or state filter to narrow down.
                    </p>
                  )}
                </TabsContent>

                <TabsContent value="map" className="mt-0">
                  <LocatorMap laundromats={filteredLaundromats} userLocation={userLocation} />
                  <p className="text-white/40 text-xs text-center mt-3">
                    Showing up to 200 locations on map. Click markers for details.
                  </p>
                </TabsContent>
              </Tabs>
            </motion.div>
          )}
        </div>
      </div>
    </>
  );
}

function EmptyState({ searchQuery, stateFilter, onClear, onListOpen }: { searchQuery: string; stateFilter: string; onClear: () => void; onListOpen: () => void }) {
  return (
    <Card className="bg-white/5 border border-white/10 rounded-xl text-center py-12">
      <CardContent className="space-y-5">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/5 border border-white/10">
          <Building2 className="w-8 h-8 text-white/40" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-white mb-2" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>No Laundromats Found</h2>
          <p className="text-white/50 text-sm">
            {searchQuery || stateFilter ? "Try adjusting your search filters" : "Be the first to list your laundromat!"}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          {(searchQuery || stateFilter) && (
            <Button variant="outline" className="border-white/20 text-white" onClick={onClear} data-testid="button-clear-filters">
              Clear Filters
            </Button>
          )}
          <Button className="bg-gradient-to-r from-[#C8A661] to-[#8b6914] text-white gap-2 shadow-lg" onClick={onListOpen} data-testid="button-list-first">
            <Plus className="w-4 h-4" /> List Your Laundromat
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function calculateDistanceRaw(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 3959;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function isCurrentlyOpen(hours: any): boolean {
  if (!hours) return true;
  return true;
}
