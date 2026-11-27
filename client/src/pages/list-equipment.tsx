import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Link, useLocation, useSearch } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { SEO } from "@/components/SEO";
import {
  Wrench,
  Check,
  ArrowRight,
  DollarSign,
  MapPin,
  Phone,
  Mail,
  User,
  ImagePlus,
  ShieldCheck,
  Zap,
  Crown,
  Star,
  ArrowLeft,
} from "lucide-react";
import { SimpleMediaUpload } from "@/components/SimpleMediaUpload";

const EQUIPMENT_CATEGORIES = [
  { value: "washers", label: "Commercial Washers" },
  { value: "dryers", label: "Commercial Dryers" },
  { value: "stacked", label: "Stacked Units" },
  { value: "coin-op", label: "Coin Mechanisms" },
  { value: "card-systems", label: "Card Systems" },
  { value: "parts", label: "Parts & Components" },
  { value: "water-heaters", label: "Water Heaters" },
  { value: "carts-baskets", label: "Carts & Baskets" },
  { value: "folding-tables", label: "Folding Tables" },
  { value: "vending", label: "Vending Machines" },
  { value: "signage", label: "Signage & Displays" },
  { value: "other", label: "Other Equipment" },
];

const CONDITIONS = [
  { value: "new", label: "New" },
  { value: "like-new", label: "Like New" },
  { value: "excellent", label: "Excellent" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
  { value: "for-parts", label: "For Parts Only" },
];

const BRANDS = [
  "Speed Queen", "Dexter", "Maytag", "Whirlpool", "LG", "Samsung",
  "Huebsch", "Continental Girbau", "Wascomat", "IPSO", "Unimac",
  "Electrolux", "Milnor", "Primus", "ADC", "B&C Technologies",
  "Chicago Dryer", "Other"
];

const conditionMap: Record<string, string> = {
  "Excellent": "excellent",
  "Good": "good",
  "Fair": "fair",
  "Poor": "for-parts",
};

const machineTypeMap: Record<string, string> = {
  "washer": "washers",
  "dryer": "dryers",
  "combo": "stacked",
};

const listingSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters").max(100),
  description: z.string().min(20, "Please provide more details").max(2000),
  category: z.string().min(1, "Please select a category"),
  brand: z.string().optional(),
  model: z.string().optional(),
  condition: z.string().min(1, "Please select condition"),
  yearManufactured: z.string().optional(),
  price: z.string().optional(),
  priceNegotiable: z.boolean().default(true),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  zipCode: z.string().optional(),
  contactName: z.string().min(1, "Contact name is required"),
  contactEmail: z.string().email("Valid email required"),
  contactPhone: z.string().optional(),
});

type ListingFormData = z.infer<typeof listingSchema>;

const TIER_FEATURES = {
  free: { photos: 3, duration: "30 days", indexed: false, label: "Free", badge: "Free Listing" },
  pro: { photos: 5, duration: "90 days", indexed: true, label: "Pro", badge: "Pro Listing" },
  featured: { photos: 5, duration: "180 days", indexed: true, label: "Featured", badge: "Featured" },
};

export default function ListEquipmentPage() {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const [images, setImages] = useState<string[]>([]);
  const [videos, setVideos] = useState<string[]>([]);

  const vaultBrand = params.get("brand") || "";
  const vaultModel = params.get("model") || "";
  const vaultCondition = params.get("condition") || "";
  const vaultYear = params.get("year") || "";
  const vaultType = params.get("type") || "";
  const vaultPrice = params.get("price") || "";
  const vaultVerified = params.get("vaultVerified") === "true";
  const vaultAppraisalId = params.get("appraisalId") || "";
  const vaultValuationStr = params.get("valuation") || "";

  const isVaultPrefilled = !!(vaultBrand || vaultModel);

  const mappedCondition = conditionMap[vaultCondition] || vaultCondition?.toLowerCase() || "";
  const mappedCategory = machineTypeMap[vaultType?.toLowerCase()] || "";

  const form = useForm<ListingFormData>({
    resolver: zodResolver(listingSchema),
    defaultValues: {
      title: isVaultPrefilled ? `${vaultBrand} ${vaultModel}`.trim() : "",
      description: "",
      category: mappedCategory,
      brand: vaultBrand?.toLowerCase() || "",
      model: vaultModel || "",
      condition: mappedCondition,
      yearManufactured: vaultYear || "",
      price: vaultPrice || "",
      priceNegotiable: true,
      city: "",
      state: "",
      zipCode: "",
      contactName: "",
      contactEmail: "",
      contactPhone: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: ListingFormData) => {
      let vaultValuation = null;
      try {
        if (vaultValuationStr) vaultValuation = JSON.parse(decodeURIComponent(vaultValuationStr));
      } catch {}

      const payload = {
        ...data,
        price: data.price ? parseFloat(data.price) : null,
        yearManufactured: data.yearManufactured ? parseInt(data.yearManufactured) : null,
        images,
        videos,
        vaultAppraisalId: vaultAppraisalId ? parseInt(vaultAppraisalId) : undefined,
        vaultVerified: vaultVerified,
        vaultValuation,
        listingTier: "free",
      };
      return apiRequest("POST", "/api/equipment-listings", payload);
    },
    onSuccess: () => {
      toast({
        title: "Equipment Listed!",
        description: "Your listing is now live on the marketplace.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/equipment-listings"] });
      navigate("/equipment-marketplace");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create listing",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ListingFormData) => {
    createMutation.mutate(data);
  };

  const tierInfo = TIER_FEATURES.free;

  return (
    <>
      <SEO
        title="List Equipment for Sale — Free Marketplace | WashBizHub"
        description="List your laundromat equipment for sale free. Reach thousands of buyers looking for commercial washers, dryers, parts, and more."
        keywords={["sell laundromat equipment", "used commercial washers for sale", "sell dryers", "laundry equipment marketplace"]}
        canonicalUrl="/list-equipment"
      />
      <div className="min-h-screen bg-background">
        <div className="border-b bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5">
          <div className="container mx-auto px-4 py-10">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <Link href="/equipment-marketplace">
                  <Button variant="ghost" size="sm" data-testid="button-back-marketplace">
                    <ArrowLeft className="w-4 h-4 mr-1" /> Marketplace
                  </Button>
                </Link>
              </div>
              {isVaultPrefilled && (
                <div className="flex items-center gap-2 mb-4 p-3 rounded-md bg-emerald-500/10 border border-emerald-500/20">
                  <ShieldCheck className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">Equipment Vault Verified</p>
                    <p className="text-xs text-muted-foreground">
                      Pre-filled from your Equipment Vault appraisal — {vaultBrand} {vaultModel}
                      {vaultPrice && ` — Fair market value: $${Number(vaultPrice).toLocaleString()}`}
                    </p>
                  </div>
                </div>
              )}
              <h1 className="text-3xl font-bold mb-2 flex items-center gap-3" data-testid="heading-list-equipment">
                <Wrench className="w-8 h-8 text-primary" />
                List Your Equipment
              </h1>
              <p className="text-muted-foreground">
                Reach thousands of laundromat buyers. Free to list, no commissions.
              </p>
              <div className="flex flex-wrap gap-4 mt-4">
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Check className="w-4 h-4 text-emerald-500" />
                  <span>Up to {tierInfo.photos} photos</span>
                </div>
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Check className="w-4 h-4 text-emerald-500" />
                  <span>{tierInfo.duration} visibility</span>
                </div>
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Check className="w-4 h-4 text-emerald-500" />
                  <span>No fees or commissions</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-8">
          <div className="max-w-3xl mx-auto">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Equipment Details</CardTitle>
                    <CardDescription>
                      What are you selling?
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Listing Title *</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="e.g., Speed Queen 80lb Commercial Washer"
                              data-testid="input-title"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Include brand, model, and size for best results
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="category"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Category *</FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              value={field.value}
                            >
                              <FormControl>
                                <SelectTrigger data-testid="select-category">
                                  <SelectValue placeholder="Select category" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {EQUIPMENT_CATEGORIES.map((cat) => (
                                  <SelectItem key={cat.value} value={cat.value}>
                                    {cat.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="condition"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Condition *</FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              value={field.value}
                            >
                              <FormControl>
                                <SelectTrigger data-testid="select-condition">
                                  <SelectValue placeholder="Select condition" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {CONDITIONS.map((cond) => (
                                  <SelectItem key={cond.value} value={cond.value}>
                                    {cond.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid md:grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="brand"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Brand</FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              value={field.value}
                            >
                              <FormControl>
                                <SelectTrigger data-testid="select-brand">
                                  <SelectValue placeholder="Select brand" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {BRANDS.map((brand) => (
                                  <SelectItem key={brand} value={brand.toLowerCase()}>
                                    {brand}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="model"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Model</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="e.g., SC80"
                                data-testid="input-model"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="yearManufactured"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Year</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="e.g., 2020"
                                data-testid="input-year"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description *</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Describe the equipment: capacity, features, maintenance history, reason for selling..."
                              className="min-h-[150px]"
                              data-testid="input-description"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Detailed listings get 3x more inquiries
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>

                <div className="space-y-2">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <ImagePlus className="w-5 h-5" />
                    Photos
                    <Badge variant="secondary" className="text-xs">Up to {tierInfo.photos}</Badge>
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Listings with photos get 5x more views. Show the equipment from multiple angles.
                  </p>
                  <SimpleMediaUpload
                    images={images}
                    videos={videos}
                    onImagesChange={(imgs) => setImages(imgs.slice(0, tierInfo.photos))}
                    onVideosChange={setVideos}
                    maxImages={tierInfo.photos}
                    maxVideos={2}
                  />
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <DollarSign className="w-5 h-5" />
                      Pricing
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="price"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Asking Price ($)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="e.g., 5000"
                                data-testid="input-price"
                                {...field}
                              />
                            </FormControl>
                            <FormDescription>
                              Leave blank for "Contact for Price"
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="priceNegotiable"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">
                                Price Negotiable
                              </FormLabel>
                              <FormDescription>
                                Open to offers?
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                data-testid="switch-negotiable"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>

                    {isVaultPrefilled && vaultPrice && (
                      <div className="p-3 rounded-md bg-[#C8A661]/10 border border-[#C8A661]/20">
                        <p className="text-sm font-medium text-[#C8A661]">
                          <ShieldCheck className="w-4 h-4 inline mr-1" />
                          Equipment Vault Fair Market Value: ${Number(vaultPrice).toLocaleString()}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Based on verified dealer pricing, condition, and depreciation analysis
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <MapPin className="w-5 h-5" />
                      Location
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="city"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>City *</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="e.g., Los Angeles"
                                data-testid="input-city"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="state"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>State *</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="e.g., CA"
                                data-testid="input-state"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="zipCode"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>ZIP Code</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="e.g., 90001"
                                data-testid="input-zip"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <User className="w-5 h-5" />
                      Contact Information
                    </CardTitle>
                    <CardDescription>
                      How buyers will reach you
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="contactName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Your Name *</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="John Smith"
                                data-testid="input-contact-name"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="contactEmail"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email *</FormLabel>
                            <FormControl>
                              <Input
                                type="email"
                                placeholder="you@example.com"
                                data-testid="input-contact-email"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="contactPhone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="(555) 123-4567"
                                data-testid="input-contact-phone"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </CardContent>
                </Card>

                <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
                  <p className="text-sm text-muted-foreground">
                    <Check className="w-4 h-4 inline mr-1 text-emerald-500" />
                    100% Free — No hidden fees, no commissions
                  </p>
                  <Button
                    type="submit"
                    size="lg"
                    disabled={createMutation.isPending}
                    className="gap-2"
                    data-testid="button-submit-listing"
                  >
                    {createMutation.isPending ? (
                      "Creating Listing..."
                    ) : (
                      <>
                        List Equipment
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        </div>
      </div>
    </>
  );
}
