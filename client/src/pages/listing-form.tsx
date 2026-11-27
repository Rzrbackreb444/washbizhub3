import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { useLocation, useSearch } from 'wouter';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import {
  MapPin, DollarSign, Building2, ArrowRight, ArrowLeft,
  Check, FileText, Camera, Sparkles, Lock, Zap, Star, Rocket,
  Wrench, Target, Info, ShoppingCart, TrendingUp, Home as HomeIcon
} from 'lucide-react';
import { SEO } from '@/components/SEO';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { ListingMediaUpload } from '@/components/ListingMediaUpload';
import type { Listing } from '@shared/schema';

// ─── Types ────────────────────────────────────────────────────────────────────

type DetailLevel = 'quick' | 'standard' | 'premium';

const BUSINESS_TYPES = [
  { value: 'laundromat', label: 'Laundromat / Coin Laundry', icon: '🧺' },
  { value: 'car_wash', label: 'Car Wash', icon: '🚗' },
  { value: 'dry_cleaner', label: 'Dry Cleaner / Alterations', icon: '👔' },
  { value: 'vending_route', label: 'Vending Route', icon: '🥤' },
  { value: 'atm_route', label: 'ATM Route', icon: '🏧' },
  { value: 'wash_fold_service', label: 'Wash-Dry-Fold Service Only', icon: '📦' },
  { value: 'other_laundry', label: 'Other Laundry-Related Business', icon: '🏢' },
];

const EQUIPMENT_CATEGORIES = [
  { value: 'washer', label: 'Commercial Washer(s)' },
  { value: 'dryer', label: 'Commercial Dryer(s)' },
  { value: 'stack_unit', label: 'Stack Washer/Dryer Unit(s)' },
  { value: 'card_system', label: 'Card / Payment System' },
  { value: 'pos_system', label: 'POS / Management System' },
  { value: 'water_heater', label: 'Water Heater / Boiler' },
  { value: 'other', label: 'Other Equipment' },
];

const EQUIPMENT_BRANDS = [
  'Dexter', 'Continental Girbau', 'Speed Queen', 'Maytag Commercial',
  'Electrolux', 'Alliance Laundry', 'Wascomat', 'Huebsch', 'LG Commercial', 'Other'
];

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS',
  'KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY',
  'NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY'
];

const STATE_NAMES: Record<string, string> = {
  AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',
  CT:'Connecticut',DE:'Delaware',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',
  IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',
  ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',
  MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',
  NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',
  ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',
  RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',
  UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',
  WI:'Wisconsin',WY:'Wyoming'
};

// ─── Schema ───────────────────────────────────────────────────────────────────

const listingFormSchema = z.object({
  listingCategory: z.enum(['business', 'equipment']).default('business'),
  businessType: z.string().optional(),
  equipmentCategory: z.string().optional(),
  listingType: z.enum(['owner', 'broker']).default('owner'),

  title: z.string().min(5, 'Title must be at least 5 characters').max(200),
  tagline: z.string().min(30, 'Teaser must be at least 30 characters').max(400),
  description: z.string().max(10000).optional(),

  priceOriginal: z.string().optional(),
  currency: z.string().default('USD'),
  priceVisibility: z.enum(['public', 'authenticated', 'nda_required', 'hidden']).default('public'),

  grossRevenue: z.string().optional(),
  netRevenue: z.string().optional(),
  monthlyRevenue: z.string().optional(),

  ownerFinancing: z.boolean().default(false),
  downPaymentPercent: z.number().min(0).max(100).optional(),

  country: z.string().default('US'),
  region: z.string().min(1, 'State / Region is required'),
  city: z.string().min(1, 'City is required'),
  exactAddress: z.string().optional(),
  generalLocation: z.string().optional(),
  addressVisibility: z.enum(['public', 'general', 'authenticated', 'hidden']).default('general'),

  includesRealEstate: z.boolean().default(false),
  realEstateValue: z.string().optional(),
  requiresNDA: z.boolean().default(false),

  totalWashers: z.string().optional(),
  totalDryers: z.string().optional(),
  equipmentBrand: z.string().optional(),
  equipmentYear: z.string().optional(),
  paymentSystem: z.string().optional(),
  squareFootage: z.string().optional(),
  leaseYearsRemaining: z.string().optional(),
  yearEstablished: z.string().optional(),

  equipmentCondition: z.string().optional(),
  equipmentQuantity: z.string().optional(),
  equipmentModel: z.string().optional(),

  detailLevel: z.enum(['quick', 'standard', 'premium']).default('quick'),
});

type ListingFormData = z.infer<typeof listingFormSchema>;

// ─── Constants ────────────────────────────────────────────────────────────────

const DEPTH_OPTIONS = [
  {
    value: 'quick' as DetailLevel,
    label: 'Quick Listing',
    subtitle: '2 min',
    description: 'Get in front of buyers fast. Add details anytime.',
    icon: Zap,
    color: 'text-blue-400',
    bg: 'bg-blue-500/15',
    features: ['Title & teaser', 'City & region', 'Business type', 'NDA protection available'],
  },
  {
    value: 'standard' as DetailLevel,
    label: 'Standard Listing',
    subtitle: '5 min',
    description: 'Include pricing and financials to attract serious buyers.',
    icon: Star,
    color: 'text-[#C8A661]',
    bg: 'bg-[#C8A661]/15',
    features: ['Everything in Quick', 'Asking price + revenue', 'Financing options', 'Real estate inclusion'],
    recommended: true,
  },
  {
    value: 'premium' as DetailLevel,
    label: 'Premium Listing',
    subtitle: '10 min',
    description: 'Full detail package — maximum buyer engagement.',
    icon: Rocket,
    color: 'text-purple-400',
    bg: 'bg-purple-500/15',
    features: ['Everything in Standard', 'Equipment & lease details', 'Full description', 'Photo gallery'],
  },
];

// ─── Helper: step config ──────────────────────────────────────────────────────

function getSteps(level: DetailLevel) {
  const base = ['essentials'];
  if (level === 'standard' || level === 'premium') base.push('financials');
  if (level === 'premium') base.push('details');
  base.push('photos');
  return base;
}

const STEP_META: Record<string, { label: string; icon: typeof Building2 }> = {
  essentials: { label: 'Essentials', icon: Building2 },
  financials: { label: 'Financials', icon: DollarSign },
  details: { label: 'Details', icon: FileText },
  photos: { label: 'Photos', icon: Camera },
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function FormSection({ title, icon: Icon, children }: { title: string; icon?: typeof Building2; children: React.ReactNode }) {
  return (
    <div className="space-y-4">
      {(title || Icon) && (
        <div className="flex items-center gap-2 pb-1 border-b border-border">
          {Icon && <Icon className="w-4 h-4 text-muted-foreground" />}
          <h4 className="text-sm font-semibold text-foreground">{title}</h4>
        </div>
      )}
      {children}
    </div>
  );
}

function CleanbiAddressHint({ hasAddress }: { hasAddress: boolean }) {
  if (!hasAddress) return null;
  return (
    <div className="flex items-start gap-3 rounded-lg p-3 text-sm"
      style={{ background: 'rgba(200,166,97,0.08)', border: '1px solid rgba(200,166,97,0.25)' }}>
      <Target className="w-4 h-4 shrink-0 mt-0.5" style={{ color: '#C8A661' }} />
      <div>
        <div className="font-semibold" style={{ color: '#C8A661' }}>CLEANBI Location Intelligence Enabled</div>
        <div className="text-muted-foreground text-xs mt-0.5">
          Buyers will see a teaser CLEANBI score on your listing. Full 17-factor analysis available for purchase.
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ListingForm() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const search = useSearch();
  const [detailLevel, setDetailLevel] = useState<DetailLevel | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [createdListing, setCreatedListing] = useState<Listing | null>(null);

  const searchParams = new URLSearchParams(search);
  const saleType = searchParams.get('type');
  const categoryParam = searchParams.get('category') as 'business' | 'equipment' | null;

  const form = useForm<ListingFormData>({
    resolver: zodResolver(listingFormSchema),
    defaultValues: {
      listingCategory: categoryParam || 'business',
      businessType: 'laundromat',
      listingType: 'owner',
      currency: 'USD',
      priceVisibility: 'public',
      country: 'US',
      addressVisibility: 'general',
      ownerFinancing: false,
      includesRealEstate: saleType === 'with-real-estate',
      requiresNDA: false,
      tagline: '',
      description: '',
      detailLevel: 'quick',
    },
  });

  const steps = detailLevel ? getSteps(detailLevel) : [];
  const progress = steps.length > 0 ? ((currentStep + 1) / steps.length) * 100 : 0;

  const watchCategory = form.watch('listingCategory');
  const watchBizType = form.watch('businessType');
  const watchAddress = form.watch('exactAddress');
  const watchFinancing = form.watch('ownerFinancing');
  const watchRealEstate = form.watch('includesRealEstate');
  const isLaundromat = watchBizType === 'laundromat' || watchBizType === 'wash_fold_service';

  const createMutation = useMutation({
    mutationFn: async (data: ListingFormData) => {
      const payload = {
        title: data.title,
        description: data.description,
        tagline: data.tagline,
        businessType: data.businessType || data.equipmentCategory || 'laundromat',
        listingType: data.listingType,
        priceOriginal: data.priceOriginal,
        priceInUSD: data.priceOriginal,
        currency: data.currency,
        priceVisibility: data.priceVisibility,
        country: data.country,
        region: data.region,
        city: data.city,
        exactAddress: data.exactAddress,
        generalLocation: data.generalLocation,
        addressVisibility: data.addressVisibility,
        includesRealEstate: data.includesRealEstate,
        realEstateValue: data.realEstateValue,
        ownerFinancing: data.ownerFinancing,
        downPaymentPercent: data.downPaymentPercent,
        requiresNDA: data.requiresNDA,
        status: 'draft',
        detailLevel: detailLevel,
      };
      const response = await apiRequest('POST', '/api/listings', payload);
      return response.json() as Promise<Listing>;
    },
    onSuccess: (listing) => {
      setCreatedListing(listing);
      setCurrentStep(steps.length - 1);
      queryClient.invalidateQueries({ queryKey: ['/api/listings'] });
      toast({
        title: 'Listing Created',
        description: 'Add photos to maximize buyer interest, then publish.',
      });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const publishMutation = useMutation({
    mutationFn: async (listingId: string) => {
      const response = await apiRequest('PATCH', `/api/listings/${listingId}`, {
        status: 'active',
        listedAt: new Date().toISOString(),
      });
      return response.json();
    },
    onSuccess: () => {
      toast({ title: 'Listing Published', description: 'Your listing is now live.' });
      // Send the publisher to the public listings browse page so they can see their live
      // listing in context. Was '/listings-hub' which redirected to /saved-listings (private
      // bookmarks dashboard) — wrong destination after publishing.
      setLocation('/laundromat-listings');
    },
    onError: (error: Error) => {
      toast({ title: 'Publish Error', description: error.message, variant: 'destructive' });
    },
  });

  const canProceed = () => {
    const v = form.getValues();
    switch (steps[currentStep]) {
      case 'essentials':
        return v.title?.length >= 5 && v.tagline?.length >= 30 && v.region && v.city;
      default:
        return true;
    }
  };

  const goNext = () => {
    const isLastFormStep = currentStep === steps.length - 2;
    if (isLastFormStep && !createdListing) {
      form.handleSubmit((data) => createMutation.mutate(data))();
    } else if (currentStep < steps.length - 1) {
      setCurrentStep(s => s + 1);
    }
  };

  const goPrev = () => {
    if (currentStep > 0 && !createdListing) setCurrentStep(s => s - 1);
  };

  const selectDepth = (level: DetailLevel) => {
    setDetailLevel(level);
    form.setValue('detailLevel', level);
    setCurrentStep(0);
  };

  // ── Depth Picker ────────────────────────────────────────────────────────────

  if (!detailLevel) {
    return (
      <>
        <SEO
          title="List Your Business — WashBizHub Marketplace"
          description="List your laundromat, car wash, equipment, or related business. Reach qualified buyers on the #1 laundry industry marketplace."
          canonicalUrl="/listing-form"
        />
        <div style={{ background: '#09152B', minHeight: '100vh' }}>
          <div className="relative py-16 px-6" style={{ borderBottom: '1px solid rgba(200,166,97,0.2)' }}>
            <div className="max-w-3xl mx-auto text-center">
              <div className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: '#C8A661' }}>
                Seller Portal
              </div>
              <h1 className="text-3xl sm:text-4xl font-black text-white mb-3">
                List Your Business or Equipment
              </h1>
              <p className="text-white/60 max-w-lg mx-auto">
                Reach buyers, brokers, and investors across the WashBizHub WashBizHub community. Free to list — choose how much detail to include.
              </p>
            </div>
          </div>

          <div className="max-w-4xl mx-auto px-6 py-12">
            <div className="text-center mb-8">
              <p className="text-sm font-semibold text-white/60 uppercase tracking-wider">What are you listing?</p>
              <div className="flex justify-center gap-3 mt-3">
                {(['business', 'equipment'] as const).map(cat => (
                  <button
                    key={cat}
                    onClick={() => form.setValue('listingCategory', cat)}
                    className={`px-5 py-2 rounded-full text-sm font-semibold transition-all ${
                      watchCategory === cat
                        ? 'text-[#09152B]'
                        : 'border border-white/25 text-white/60 hover:border-white/50'
                    }`}
                    style={watchCategory === cat ? { background: '#C8A661' } : {}}
                    data-testid={`button-category-${cat}`}
                  >
                    {cat === 'business' ? 'A Business' : 'Equipment'}
                  </button>
                ))}
              </div>
            </div>

            {watchCategory === 'business' && (
              <div className="mb-8">
                <p className="text-center text-xs text-white/40 uppercase tracking-wider mb-3">Business Type</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                  {BUSINESS_TYPES.map(bt => (
                    <button
                      key={bt.value}
                      onClick={() => form.setValue('businessType', bt.value)}
                      className={`p-3 rounded-lg text-left text-sm transition-all ${
                        watchBizType === bt.value
                          ? 'text-white'
                          : 'text-white/50 hover:text-white/75'
                      }`}
                      style={{
                        background: watchBizType === bt.value ? 'rgba(200,166,97,0.15)' : 'rgba(255,255,255,0.03)',
                        border: watchBizType === bt.value ? '1px solid rgba(200,166,97,0.4)' : '1px solid rgba(255,255,255,0.07)',
                      }}
                      data-testid={`button-biztype-${bt.value}`}
                    >
                      <div className="text-base mb-1">{bt.icon}</div>
                      <div className="font-medium leading-tight">{bt.label}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {watchCategory === 'equipment' && (
              <div className="mb-8">
                <p className="text-center text-xs text-white/40 uppercase tracking-wider mb-3">Equipment Category</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {EQUIPMENT_CATEGORIES.map(ec => (
                    <button
                      key={ec.value}
                      onClick={() => form.setValue('equipmentCategory', ec.value)}
                      className={`p-3 rounded-lg text-sm text-left transition-all ${
                        form.watch('equipmentCategory') === ec.value ? 'text-white' : 'text-white/50'
                      }`}
                      style={{
                        background: form.watch('equipmentCategory') === ec.value ? 'rgba(200,166,97,0.15)' : 'rgba(255,255,255,0.03)',
                        border: form.watch('equipmentCategory') === ec.value ? '1px solid rgba(200,166,97,0.4)' : '1px solid rgba(255,255,255,0.07)',
                      }}
                      data-testid={`button-equipcat-${ec.value}`}
                    >
                      <Wrench className="w-4 h-4 mb-1 opacity-60" />
                      <div className="font-medium leading-tight">{ec.label}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="text-center text-xs text-white/40 uppercase tracking-wider mb-5">How much detail do you want to include?</p>
              <div className="grid gap-4 sm:grid-cols-3">
                {DEPTH_OPTIONS.map(opt => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => selectDepth(opt.value)}
                      className="relative rounded-xl p-6 text-left transition-all hover-elevate"
                      style={{
                        background: opt.recommended ? 'rgba(200,166,97,0.08)' : 'rgba(255,255,255,0.03)',
                        border: opt.recommended ? '1px solid rgba(200,166,97,0.35)' : '1px solid rgba(255,255,255,0.1)',
                      }}
                      data-testid={`card-depth-${opt.value}`}
                    >
                      {opt.recommended && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                          <span className="text-xs font-bold px-3 py-0.5 rounded-full text-[#09152B]" style={{ background: '#C8A661' }}>
                            Recommended
                          </span>
                        </div>
                      )}
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-4 ${opt.bg}`}>
                        <Icon className={`w-5 h-5 ${opt.color}`} />
                      </div>
                      <div className="flex items-baseline gap-2 mb-1">
                        <div className="text-base font-bold text-white">{opt.label}</div>
                        <div className="text-xs text-white/40">{opt.subtitle}</div>
                      </div>
                      <div className="text-xs text-white/50 mb-4 leading-relaxed">{opt.description}</div>
                      <ul className="space-y-1.5">
                        {opt.features.map(f => (
                          <li key={f} className="flex items-center gap-2 text-xs text-white/55">
                            <Check className="w-3 h-3 text-green-500 shrink-0" />
                            {f}
                          </li>
                        ))}
                      </ul>
                      <Button className="w-full mt-5 font-semibold text-sm" style={opt.recommended ? { background: '#C8A661', color: '#09152B' } : {}}>
                        Start {opt.label.split(' ')[0]} <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-12 rounded-xl p-5 flex flex-wrap gap-8 justify-center" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
              {[
                { v: '$0', l: 'Free to list' },
                { v: '80,000+', l: 'Community reach' },
                { v: '90 days', l: 'Free listing period' },
                { v: '0%', l: 'Commission taken' },
              ].map(s => (
                <div key={s.l} className="text-center">
                  <div className="text-xl font-black text-white">{s.v}</div>
                  <div className="text-xs text-white/40 mt-0.5">{s.l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </>
    );
  }

  // ── Multi-Step Form ─────────────────────────────────────────────────────────

  return (
    <>
      <SEO
        title="Create Listing — WashBizHub Marketplace"
        description="List your laundromat or equipment on WashBizHub — the laundry industry's largest marketplace. Reach qualified buyers and investors nationwide."
        canonicalUrl="/listing-form"
      />

      <div style={{ background: '#09152B', minHeight: '100vh' }}>
        {/* Header / progress */}
        <div className="sticky top-0 z-30 py-4 px-6" style={{ background: 'rgba(9,21,43,0.97)', borderBottom: '1px solid rgba(200,166,97,0.15)' }}>
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Badge className="text-xs" style={{ background: 'rgba(200,166,97,0.15)', color: '#C8A661', border: '1px solid rgba(200,166,97,0.3)' }}>
                  {DEPTH_OPTIONS.find(o => o.value === detailLevel)?.label}
                </Badge>
                <span className="text-white/40 text-xs">·</span>
                <span className="text-white/50 text-xs">
                  {watchCategory === 'equipment' ? 'Equipment Listing' : BUSINESS_TYPES.find(b => b.value === watchBizType)?.label || 'Business'}
                </span>
              </div>
              <button
                onClick={() => { setDetailLevel(null); setCurrentStep(0); setCreatedListing(null); }}
                className="text-xs text-white/40 hover:text-white/70 transition-colors"
                data-testid="button-change-depth"
              >
                Change
              </button>
            </div>
            <div className="flex items-center gap-3">
              <Progress value={progress} className="flex-1 h-1.5 bg-white/10" />
              <span className="text-xs text-white/40 shrink-0">Step {currentStep + 1}/{steps.length}</span>
            </div>
            <div className="flex gap-2 mt-3 overflow-x-auto">
              {steps.map((step, idx) => {
                const done = currentStep > idx || (!!createdListing && idx < steps.length - 1);
                const active = idx === currentStep;
                const StepIcon = STEP_META[step]?.icon || Building2;
                return (
                  <Badge
                    key={step}
                    className="whitespace-nowrap text-xs"
                    style={
                      active ? { background: '#C8A661', color: '#09152B' } :
                      done ? { background: 'rgba(34,197,94,0.15)', color: '#22C55E', border: '1px solid rgba(34,197,94,0.3)' } :
                      { background: 'transparent', color: 'rgba(255,255,255,0.4)', border: '1px solid rgba(255,255,255,0.2)' }
                    }
                  >
                    {done ? <Check className="w-3 h-3 mr-1" /> : <StepIcon className="w-3 h-3 mr-1" />}
                    {STEP_META[step]?.label}
                  </Badge>
                );
              })}
            </div>
          </div>
        </div>

        <div className="max-w-3xl mx-auto px-6 py-8">
          {/* Photos / success step */}
          {steps[currentStep] === 'photos' && createdListing ? (
            <div className="space-y-6">
              <div className="rounded-xl p-6 flex items-center gap-4" style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.25)' }}>
                <div className="w-12 h-12 rounded-full flex items-center justify-center shrink-0" style={{ background: 'rgba(34,197,94,0.15)' }}>
                  <Check className="w-6 h-6 text-green-500" />
                </div>
                <div>
                  <div className="font-bold text-white text-lg">Listing Created</div>
                  <div className="text-sm text-white/55">"{createdListing.title}" saved as draft. Add photos to maximize buyer interest.</div>
                </div>
              </div>
              <ListingMediaUpload listingId={createdListing.id} />
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setLocation(`/listing/${createdListing.slug || createdListing.id}`)}
                  className="flex-1 border-white/20 text-white/70"
                  data-testid="button-preview"
                >
                  Preview Listing
                </Button>
                <Button
                  onClick={() => publishMutation.mutate(createdListing.id)}
                  className="flex-1 font-bold"
                  style={{ background: '#C8A661', color: '#09152B' }}
                  disabled={publishMutation.isPending}
                  data-testid="button-publish"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  {publishMutation.isPending ? 'Publishing...' : 'Publish Listing'}
                </Button>
              </div>
            </div>
          ) : (
            <Form {...form}>
              <form className="space-y-8">

                {/* ── ESSENTIALS ──────────────────────────────────────── */}
                {steps[currentStep] === 'essentials' && (
                  <div className="space-y-8">
                    <Card style={{ background: '#0a1929', border: '1px solid rgba(255,255,255,0.1)' }}>
                      <CardHeader>
                        <CardTitle className="text-white flex items-center gap-2">
                          <Building2 className="w-5 h-5" style={{ color: '#C8A661' }} />
                          Essential Information
                        </CardTitle>
                        <CardDescription>The basics every buyer needs to see</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-6">
                        <FormSection title="Who is listing?" icon={FileText}>
                          <FormField
                            control={form.control}
                            name="listingType"
                            render={({ field }) => (
                              <FormItem>
                                <div className="flex gap-3">
                                  {[
                                    { value: 'owner', label: 'Owner (FSBO)' },
                                    { value: 'broker', label: 'Broker / Agent' },
                                  ].map(opt => (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      onClick={() => field.onChange(opt.value)}
                                      className="flex-1 py-2.5 rounded-lg text-sm font-medium transition-all"
                                      style={
                                        field.value === opt.value
                                          ? { background: 'rgba(200,166,97,0.15)', border: '1px solid rgba(200,166,97,0.4)', color: '#C8A661' }
                                          : { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.55)' }
                                      }
                                      data-testid={`button-role-${opt.value}`}
                                    >
                                      {opt.label}
                                    </button>
                                  ))}
                                </div>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </FormSection>

                        <Separator style={{ borderColor: 'rgba(255,255,255,0.07)' }} />

                        <FormSection title="Listing Details">
                          <FormField
                            control={form.control}
                            name="title"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-white/80">Listing Title <span className="text-red-400">*</span></FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder={watchCategory === 'equipment'
                                      ? 'e.g., Dexter T-300 Express Washer — 60lb, 2019, Excellent Condition'
                                      : 'e.g., Cash-Flowing Manhattan Laundromat — $400K Gross / $150K Net'
                                    }
                                    {...field}
                                    className="bg-white/5 border-white/15 text-white placeholder:text-white/30"
                                    data-testid="input-title"
                                  />
                                </FormControl>
                                <FormDescription className="text-white/35">
                                  Include key selling points — price bracket, location, or standout feature
                                </FormDescription>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="tagline"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-white/80">Teaser Description <span className="text-red-400">*</span></FormLabel>
                                <FormControl>
                                  <Textarea
                                    placeholder="Brief summary that appears in search results. Highlight the opportunity without giving everything away — buyers will request details after inquiry."
                                    className="min-h-[90px] bg-white/5 border-white/15 text-white placeholder:text-white/30"
                                    {...field}
                                    data-testid="input-tagline"
                                  />
                                </FormControl>
                                <FormDescription className="text-white/35">
                                  {field.value?.length || 0}/400 characters — appears in search results
                                </FormDescription>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </FormSection>

                        <Separator style={{ borderColor: 'rgba(255,255,255,0.07)' }} />

                        <FormSection title="Location" icon={MapPin}>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <FormField
                              control={form.control}
                              name="city"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-white/80">City <span className="text-red-400">*</span></FormLabel>
                                  <FormControl>
                                    <Input placeholder="e.g., Brooklyn" {...field} className="bg-white/5 border-white/15 text-white placeholder:text-white/30" data-testid="input-city" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={form.control}
                              name="region"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-white/80">State <span className="text-red-400">*</span></FormLabel>
                                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                      <SelectTrigger className="bg-white/5 border-white/15 text-white" data-testid="select-state">
                                        <SelectValue placeholder="Select state" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      {US_STATES.map(s => (
                                        <SelectItem key={s} value={s}>{STATE_NAMES[s]} ({s})</SelectItem>
                                      ))}
                                      <SelectItem value="Other">Outside US</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={form.control}
                              name="generalLocation"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-white/80">Neighborhood / Area</FormLabel>
                                  <FormControl>
                                    <Input placeholder="e.g., Downtown, Near Airport" {...field} value={field.value || ''} className="bg-white/5 border-white/15 text-white placeholder:text-white/30" data-testid="input-general-location" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={form.control}
                              name="addressVisibility"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-white/80">Address Visibility</FormLabel>
                                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                      <SelectTrigger className="bg-white/5 border-white/15 text-white" data-testid="select-address-visibility">
                                        <SelectValue />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      <SelectItem value="public">Show city/state publicly</SelectItem>
                                      <SelectItem value="general">City/region only (recommended)</SelectItem>
                                      <SelectItem value="authenticated">Logged-in users only</SelectItem>
                                      <SelectItem value="hidden">Hidden until inquiry</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>

                          <div className="rounded-lg p-4 space-y-3" style={{ background: 'rgba(200,166,97,0.05)', border: '1px solid rgba(200,166,97,0.15)' }}>
                            <div className="flex items-center gap-2">
                              <Target className="w-4 h-4" style={{ color: '#C8A661' }} />
                              <span className="text-sm font-semibold text-white">CLEANBI Location Score</span>
                              <Badge className="text-xs ml-auto" style={{ background: 'rgba(200,166,97,0.15)', color: '#C8A661', border: '1px solid rgba(200,166,97,0.3)' }}>
                                Optional
                              </Badge>
                            </div>
                            <p className="text-xs text-white/45 leading-relaxed">
                              Enter the exact address to enable CLEANBI location intelligence on your listing.
                              Buyers see a teaser score — full 17-factor report is available for purchase. Address protected by your visibility settings.
                            </p>
                            <FormField
                              control={form.control}
                              name="exactAddress"
                              render={({ field }) => (
                                <FormItem>
                                  <FormControl>
                                    <Input
                                      placeholder="e.g., 123 Main St, Brooklyn, NY 11201"
                                      {...field}
                                      value={field.value || ''}
                                      className="bg-white/8 border-white/20 text-white placeholder:text-white/30"
                                      data-testid="input-exact-address"
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <CleanbiAddressHint hasAddress={!!watchAddress?.trim()} />
                          </div>
                        </FormSection>

                        <Separator style={{ borderColor: 'rgba(255,255,255,0.07)' }} />

                        <FormSection title="Privacy">
                          <FormField
                            control={form.control}
                            name="requiresNDA"
                            render={({ field }) => (
                              <FormItem className="flex items-center justify-between rounded-lg p-4" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                <div>
                                  <FormLabel className="text-white/80 text-sm flex items-center gap-2">
                                    <Lock className="w-3.5 h-3.5" /> Require NDA for Sensitive Information
                                  </FormLabel>
                                  <FormDescription className="text-white/35">Protects financials and exact address until NDA is signed</FormDescription>
                                </div>
                                <FormControl>
                                  <Switch checked={field.value} onCheckedChange={field.onChange} data-testid="switch-nda" />
                                </FormControl>
                              </FormItem>
                            )}
                          />
                        </FormSection>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* ── FINANCIALS ──────────────────────────────────────── */}
                {steps[currentStep] === 'financials' && (
                  <div className="space-y-6">
                    <Card style={{ background: '#0a1929', border: '1px solid rgba(255,255,255,0.1)' }}>
                      <CardHeader>
                        <CardTitle className="text-white flex items-center gap-2">
                          <DollarSign className="w-5 h-5" style={{ color: '#C8A661' }} />
                          {watchCategory === 'equipment' ? 'Pricing' : 'Financials & Pricing'}
                        </CardTitle>
                        <CardDescription>Transparent numbers build buyer confidence</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-6">
                        <FormSection title="Asking Price">
                          <div className="grid gap-4 sm:grid-cols-2">
                            <FormField
                              control={form.control}
                              name="priceOriginal"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-white/80">Asking Price</FormLabel>
                                  <FormControl>
                                    <Input type="number" placeholder="599000" {...field} value={field.value || ''} className="bg-white/5 border-white/15 text-white placeholder:text-white/30" data-testid="input-price" />
                                  </FormControl>
                                  <FormDescription className="text-white/35">Leave blank for "Contact for Price"</FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="currency"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-white/80">Currency</FormLabel>
                                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                      <SelectTrigger className="bg-white/5 border-white/15 text-white" data-testid="select-currency">
                                        <SelectValue />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      <SelectItem value="USD">USD — US Dollar</SelectItem>
                                      <SelectItem value="CAD">CAD — Canadian Dollar</SelectItem>
                                      <SelectItem value="GBP">GBP — British Pound</SelectItem>
                                      <SelectItem value="EUR">EUR — Euro</SelectItem>
                                      <SelectItem value="AUD">AUD — Australian Dollar</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          <FormField
                            control={form.control}
                            name="priceVisibility"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-white/80">Price Visibility</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl>
                                    <SelectTrigger className="bg-white/5 border-white/15 text-white" data-testid="select-price-visibility">
                                      <SelectValue />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="public">Show price to everyone</SelectItem>
                                    <SelectItem value="authenticated">Logged-in users only</SelectItem>
                                    <SelectItem value="nda_required">NDA required to view price</SelectItem>
                                    <SelectItem value="hidden">Contact for pricing</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </FormSection>

                        {watchCategory === 'business' && (
                          <>
                            <Separator style={{ borderColor: 'rgba(255,255,255,0.07)' }} />
                            <FormSection title="Revenue & Profit" icon={TrendingUp}>
                              <p className="text-xs text-white/40">Share what you're comfortable with — even partial financials increase inquiries significantly.</p>
                              <div className="grid gap-4 sm:grid-cols-3">
                                <FormField
                                  control={form.control}
                                  name="grossRevenue"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel className="text-white/80">Annual Gross Revenue</FormLabel>
                                      <FormControl>
                                        <Input type="number" placeholder="400000" {...field} value={field.value || ''} className="bg-white/5 border-white/15 text-white placeholder:text-white/30" data-testid="input-gross-revenue" />
                                      </FormControl>
                                      <FormDescription className="text-white/35">Total annual revenue</FormDescription>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={form.control}
                                  name="netRevenue"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel className="text-white/80">Annual Net / NOI</FormLabel>
                                      <FormControl>
                                        <Input type="number" placeholder="150000" {...field} value={field.value || ''} className="bg-white/5 border-white/15 text-white placeholder:text-white/30" data-testid="input-net-revenue" />
                                      </FormControl>
                                      <FormDescription className="text-white/35">After all operating expenses</FormDescription>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={form.control}
                                  name="monthlyRevenue"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel className="text-white/80">Avg Monthly Revenue</FormLabel>
                                      <FormControl>
                                        <Input type="number" placeholder="33333" {...field} value={field.value || ''} className="bg-white/5 border-white/15 text-white placeholder:text-white/30" data-testid="input-monthly-revenue" />
                                      </FormControl>
                                      <FormDescription className="text-white/35">Optional — auto-calculated if blank</FormDescription>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                              </div>
                            </FormSection>
                          </>
                        )}

                        <Separator style={{ borderColor: 'rgba(255,255,255,0.07)' }} />
                        <FormSection title="Financing & Sale Structure">
                          <FormField
                            control={form.control}
                            name="ownerFinancing"
                            render={({ field }) => (
                              <FormItem className="flex items-center justify-between rounded-lg p-4" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                <div>
                                  <FormLabel className="text-white/80 text-sm">Owner Financing Available</FormLabel>
                                  <FormDescription className="text-white/35">Attract more buyers with flexible terms</FormDescription>
                                </div>
                                <FormControl>
                                  <Switch checked={field.value} onCheckedChange={field.onChange} data-testid="switch-financing" />
                                </FormControl>
                              </FormItem>
                            )}
                          />
                          {watchFinancing && (
                            <FormField
                              control={form.control}
                              name="downPaymentPercent"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-white/80">Minimum Down Payment (%)</FormLabel>
                                  <FormControl>
                                    <Input type="number" placeholder="20" min={0} max={100} {...field} value={field.value || ''} onChange={e => field.onChange(parseFloat(e.target.value))} className="bg-white/5 border-white/15 text-white placeholder:text-white/30" data-testid="input-down-payment" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          )}

                          {watchCategory === 'business' && (
                            <>
                              <FormField
                                control={form.control}
                                name="includesRealEstate"
                                render={({ field }) => (
                                  <FormItem className="flex items-center justify-between rounded-lg p-4" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                    <div>
                                      <FormLabel className="text-white/80 text-sm flex items-center gap-2">
                                        <HomeIcon className="w-4 h-4" /> Includes Real Estate
                                      </FormLabel>
                                      <FormDescription className="text-white/35">Building and land included in the sale price</FormDescription>
                                    </div>
                                    <FormControl>
                                      <Switch checked={field.value} onCheckedChange={field.onChange} data-testid="switch-real-estate" />
                                    </FormControl>
                                  </FormItem>
                                )}
                              />
                              {watchRealEstate && (
                                <FormField
                                  control={form.control}
                                  name="realEstateValue"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel className="text-white/80">Estimated Real Estate Value</FormLabel>
                                      <FormControl>
                                        <Input type="number" placeholder="850000" {...field} value={field.value || ''} className="bg-white/5 border-white/15 text-white placeholder:text-white/30" data-testid="input-real-estate-value" />
                                      </FormControl>
                                      <FormDescription className="text-white/35">Appraised or estimated property value (USD)</FormDescription>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                              )}
                            </>
                          )}
                        </FormSection>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* ── DETAILS ─────────────────────────────────────────── */}
                {steps[currentStep] === 'details' && (
                  <div className="space-y-6">
                    {watchCategory === 'business' && (
                      <Card style={{ background: '#0a1929', border: '1px solid rgba(255,255,255,0.1)' }}>
                        <CardHeader>
                          <CardTitle className="text-white flex items-center gap-2">
                            <Wrench className="w-5 h-5" style={{ color: '#C8A661' }} />
                            {isLaundromat ? 'Equipment & Operations' : 'Business Details'}
                          </CardTitle>
                          <CardDescription>Operational details that serious buyers want</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                          {isLaundromat && (
                            <FormSection title="Equipment">
                              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                <FormField
                                  control={form.control}
                                  name="totalWashers"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel className="text-white/80">Total Washers</FormLabel>
                                      <FormControl>
                                        <Input type="number" placeholder="26" {...field} value={field.value || ''} className="bg-white/5 border-white/15 text-white placeholder:text-white/30" data-testid="input-washers" />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={form.control}
                                  name="totalDryers"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel className="text-white/80">Total Dryers</FormLabel>
                                      <FormControl>
                                        <Input type="number" placeholder="26" {...field} value={field.value || ''} className="bg-white/5 border-white/15 text-white placeholder:text-white/30" data-testid="input-dryers" />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={form.control}
                                  name="equipmentYear"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel className="text-white/80">Equipment Year / Age</FormLabel>
                                      <FormControl>
                                        <Input placeholder="2019 or '3-5 years'" {...field} value={field.value || ''} className="bg-white/5 border-white/15 text-white placeholder:text-white/30" data-testid="input-equip-year" />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={form.control}
                                  name="equipmentBrand"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel className="text-white/80">Primary Brand</FormLabel>
                                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                          <SelectTrigger className="bg-white/5 border-white/15 text-white" data-testid="select-equip-brand">
                                            <SelectValue placeholder="Select brand" />
                                          </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                          {EQUIPMENT_BRANDS.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                                        </SelectContent>
                                      </Select>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={form.control}
                                  name="paymentSystem"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel className="text-white/80">Payment System</FormLabel>
                                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                          <SelectTrigger className="bg-white/5 border-white/15 text-white" data-testid="select-payment-system">
                                            <SelectValue placeholder="Select system" />
                                          </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                          <SelectItem value="coin">Coin Only</SelectItem>
                                          <SelectItem value="card">Card / Mobile Pay</SelectItem>
                                          <SelectItem value="hybrid">Coin + Card</SelectItem>
                                          <SelectItem value="app">App-Based</SelectItem>
                                        </SelectContent>
                                      </Select>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={form.control}
                                  name="squareFootage"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel className="text-white/80">Square Footage</FormLabel>
                                      <FormControl>
                                        <Input type="number" placeholder="2400" {...field} value={field.value || ''} className="bg-white/5 border-white/15 text-white placeholder:text-white/30" data-testid="input-sqft" />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                              </div>
                            </FormSection>
                          )}

                          <Separator style={{ borderColor: 'rgba(255,255,255,0.07)' }} />

                          <FormSection title="Business Info">
                            <div className="grid gap-4 sm:grid-cols-2">
                              <FormField
                                control={form.control}
                                name="yearEstablished"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="text-white/80">Year Established</FormLabel>
                                    <FormControl>
                                      <Input type="number" placeholder="2005" {...field} value={field.value || ''} className="bg-white/5 border-white/15 text-white placeholder:text-white/30" data-testid="input-year-established" />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={form.control}
                                name="leaseYearsRemaining"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="text-white/80">Lease Years Remaining</FormLabel>
                                    <FormControl>
                                      <Input type="number" placeholder="8" {...field} value={field.value || ''} className="bg-white/5 border-white/15 text-white placeholder:text-white/30" data-testid="input-lease-remaining" />
                                    </FormControl>
                                    <FormDescription className="text-white/35">Including renewal options</FormDescription>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </div>
                          </FormSection>
                        </CardContent>
                      </Card>
                    )}

                    {watchCategory === 'equipment' && (
                      <Card style={{ background: '#0a1929', border: '1px solid rgba(255,255,255,0.1)' }}>
                        <CardHeader>
                          <CardTitle className="text-white flex items-center gap-2">
                            <ShoppingCart className="w-5 h-5" style={{ color: '#C8A661' }} />
                            Equipment Details
                          </CardTitle>
                          <CardDescription>Specs buyers need to evaluate the equipment</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <FormField
                              control={form.control}
                              name="equipmentBrand"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-white/80">Brand</FormLabel>
                                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                      <SelectTrigger className="bg-white/5 border-white/15 text-white" data-testid="select-equip-brand-eq">
                                        <SelectValue placeholder="Select brand" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      {EQUIPMENT_BRANDS.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="equipmentModel"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-white/80">Model / Series</FormLabel>
                                  <FormControl>
                                    <Input placeholder="e.g., T-300 Express" {...field} value={field.value || ''} className="bg-white/5 border-white/15 text-white placeholder:text-white/30" data-testid="input-equip-model" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="equipmentYear"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-white/80">Year Manufactured</FormLabel>
                                  <FormControl>
                                    <Input type="number" placeholder="2019" {...field} value={field.value || ''} className="bg-white/5 border-white/15 text-white placeholder:text-white/30" data-testid="input-equip-year-eq" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="equipmentQuantity"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="text-white/80">Quantity Available</FormLabel>
                                  <FormControl>
                                    <Input type="number" placeholder="1" {...field} value={field.value || ''} className="bg-white/5 border-white/15 text-white placeholder:text-white/30" data-testid="input-equip-qty" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="equipmentCondition"
                              render={({ field }) => (
                                <FormItem className="sm:col-span-2">
                                  <FormLabel className="text-white/80">Condition</FormLabel>
                                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                      <SelectTrigger className="bg-white/5 border-white/15 text-white" data-testid="select-condition">
                                        <SelectValue placeholder="Select condition" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      <SelectItem value="new">New / Unused</SelectItem>
                                      <SelectItem value="excellent">Excellent — Like New</SelectItem>
                                      <SelectItem value="good">Good — Fully Operational</SelectItem>
                                      <SelectItem value="fair">Fair — Minor Repairs Needed</SelectItem>
                                      <SelectItem value="parts">Parts / Non-Operational</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    <Card style={{ background: '#0a1929', border: '1px solid rgba(255,255,255,0.1)' }}>
                      <CardHeader>
                        <CardTitle className="text-white flex items-center gap-2">
                          <FileText className="w-5 h-5" style={{ color: '#C8A661' }} />
                          Full Description
                        </CardTitle>
                        <CardDescription>Give serious buyers the full picture</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <FormField
                          control={form.control}
                          name="description"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Textarea
                                  placeholder={watchCategory === 'equipment'
                                    ? 'Describe the equipment specs, usage history, reason for selling, any repairs or upgrades made, and what\'s included...'
                                    : 'Describe the business in detail: location story, equipment inventory, lease terms, revenue sources, why you\'re selling, transition support offered, and what makes this a strong opportunity...'
                                  }
                                  className="min-h-[220px] bg-white/5 border-white/15 text-white placeholder:text-white/30"
                                  {...field}
                                  value={field.value || ''}
                                  data-testid="textarea-description"
                                />
                              </FormControl>
                              <FormDescription className="text-white/35">
                                Markdown supported. Include key details buyers ask about: lease terms, machine counts, attended hours, utilities, reason for selling.
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* ── Navigation ──────────────────────────────────────── */}
                <div className="flex gap-3 pt-2">
                  {currentStep > 0 && !createdListing && (
                    <Button type="button" onClick={goPrev} variant="outline" className="flex-1 border-white/20 text-white/70" data-testid="button-prev">
                      <ArrowLeft className="w-4 h-4 mr-2" /> Back
                    </Button>
                  )}

                  {steps[currentStep] !== 'photos' && (
                    currentStep === steps.length - 2 ? (
                      <Button
                        type="button"
                        onClick={() => form.handleSubmit((data) => createMutation.mutate(data))()}
                        className="flex-1 font-bold"
                        style={{ background: '#C8A661', color: '#09152B' }}
                        disabled={createMutation.isPending || !canProceed()}
                        data-testid="button-create-listing"
                      >
                        <Camera className="w-4 h-4 mr-2" />
                        {createMutation.isPending ? 'Creating...' : 'Continue to Photos'}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        onClick={goNext}
                        disabled={!canProceed()}
                        className="flex-1 font-bold"
                        style={{ background: '#C8A661', color: '#09152B' }}
                        data-testid="button-next"
                      >
                        Next Step <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    )
                  )}
                </div>

                <p className="text-center text-xs text-white/25 pb-8">
                  <Info className="w-3 h-3 inline mr-1" />
                  Free to list · No commission · Listing active 90 days · Add photos anytime from your dashboard
                </p>
              </form>
            </Form>
          )}
        </div>
      </div>
    </>
  );
}
