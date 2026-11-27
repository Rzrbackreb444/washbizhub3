import { 
  Gift, Zap, Star, Crown, Building2, Rocket, 
  Eye, TrendingUp, Search, FileText, Video, Shield,
  Award, Sparkles, Target, BarChart3, Users, Clock
} from "lucide-react";

export type PlatformTier = 'free' | 'pro' | 'business' | 'enterprise';
export type ListingTier = 'free' | 'basic' | 'showcase' | 'diamond';

export interface TierFeature {
  text: string;
  included: boolean;
  highlight?: boolean;
}

export interface PlatformTierConfig {
  id: PlatformTier;
  name: string;
  tagline: string;
  description: string;
  price: number;
  priceAnnual: number;
  icon: typeof Gift;
  iconBg: string;
  iconColor: string;
  popular: boolean;
  features: TierFeature[];
  limits: {
    cleanbiAnalyses: number | 'unlimited';
    apiCalls: number | 'unlimited';
    savedReports: number | 'unlimited';
    teamMembers: number | 'unlimited';
  };
  cta: string;
  ctaVariant: 'default' | 'outline' | 'secondary';
  badge?: string;
  badgeColor?: string;
}

export interface ConsultingAddon {
  id: string;
  name: string;
  tagline: string;
  description: string;
  price: number;
  priceType: 'one-time' | 'monthly' | 'starting';
  icon: typeof Gift;
  iconBg: string;
  iconColor: string;
  features: string[];
  cta: string;
  popular?: boolean;
}

export interface ListingTierConfig {
  id: ListingTier;
  name: string;
  tagline: string;
  description: string;
  price: number;
  icon: typeof Gift;
  iconBg: string;
  iconColor: string;
  popular: boolean;
  features: TierFeature[];
  limits: {
    photos: number;
    videos: number;
    boostDays: number;
    analytics: boolean;
    seoOptimization: boolean;
    cleanbiReport: boolean;
    priorityPlacement: boolean;
    socialProofBadge: boolean;
  };
  cta: string;
  ctaVariant: 'default' | 'outline' | 'secondary';
  badge?: string;
  badgeColor?: string;
  roi?: string;
}

export const PLATFORM_TIERS: Record<PlatformTier, PlatformTierConfig> = {
  free: {
    id: 'free',
    name: 'Free',
    tagline: 'Explore & Learn',
    description: 'Browse the platform and see what Pro unlocks',
    price: 0,
    priceAnnual: 0,
    icon: Gift,
    iconBg: 'bg-emerald-100 dark:bg-emerald-900/30',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    popular: false,
    features: [
      { text: 'Browse marketplace listings', included: true },
      { text: 'Read forum discussions', included: true },
      { text: 'View funding hub directory', included: true },
      { text: 'Blog & help center access', included: true },
      { text: 'Tool demos with sample data', included: true },
      { text: 'CLEANBI scores & analysis', included: false },
      { text: 'Demographics & competitor data', included: false },
      { text: 'Calculator results', included: false },
      { text: 'Service Guy AI diagnostics', included: false },
      { text: 'Design Studio floor plans', included: false },
      { text: 'POS Command Center', included: false },
      { text: 'SEO & Blog Factory', included: false },
      { text: 'Forum posting & community', included: false },
      { text: 'Courses, templates, exports', included: false },
    ],
    limits: {
      cleanbiAnalyses: 0,
      apiCalls: 0,
      savedReports: 0,
      teamMembers: 1,
    },
    cta: 'Create Free Account',
    ctaVariant: 'outline',
  },
  pro: {
    id: 'pro',
    name: 'WashBizHub Pro',
    tagline: 'The complete platform',
    description: 'Everything you need to buy, run, and grow a laundromat business',
    price: 149,
    priceAnnual: 1490, // $124/month billed annually ($1,490 ÷ 12)
    icon: Star,
    iconBg: 'bg-[#C8A661]/20',
    iconColor: 'text-[#C8A661]',
    popular: true,
    features: [
      { text: 'Unlimited CLEANBI analyses', included: true, highlight: true },
      { text: 'Full Calculator Suite (80+ tools)', included: true, highlight: true },
      { text: 'Complete Template Vault', included: true, highlight: true },
      { text: 'All Courses & Training', included: true, highlight: true },
      { text: 'WashBizHub Pro Consulting', included: true },
      { text: 'Service Guy AI diagnostics', included: true },
      { text: 'POS Command Center', included: true },
      { text: 'Design Studio (2D/3D floor plans)', included: true },
      { text: 'AI Business Plan Generator', included: true },
      { text: 'Competition & Market Analysis', included: true },
      { text: 'Valuation Tools', included: true },
      { text: 'Community Forum Access', included: true },
      { text: 'Unlimited saved reports', included: true },
      { text: 'PDF exports', included: true },
      { text: '1GB storage for your data', included: true },
      { text: 'Email support', included: true },
      { text: 'My Laundromat Owner Dashboard', included: true, highlight: true },
    ],
    limits: {
      cleanbiAnalyses: 'unlimited',
      apiCalls: 500,
      savedReports: 'unlimited',
      teamMembers: 1,
    },
    cta: 'Join WashBizHub Pro',
    ctaVariant: 'default',
    badge: 'BEST VALUE',
    badgeColor: 'bg-[#C8A661] text-white',
  },
  business: {
    id: 'business',
    name: 'Broker / Elite',
    tagline: 'For portfolios & multi-unit',
    description: 'Advanced analytics, team seats, and portfolio management for serious operators',
    price: 399,
    priceAnnual: 3990,
    icon: Building2,
    iconBg: 'bg-[#0A1628]/10 dark:bg-white/5',
    iconColor: 'text-[#0A1628] dark:text-white',
    popular: false,
    features: [
      { text: 'Everything in Pro', included: true },
      { text: 'Monte Carlo Scenario Simulator', included: true, highlight: true },
      { text: 'Economic Stress Test Engine', included: true, highlight: true },
      { text: 'Multi-location management dashboard', included: true, highlight: true },
      { text: 'Fleet Health Dashboard', included: true },
      { text: 'White-label CLEANBI reports', included: true },
      { text: 'API access for integrations', included: true },
      { text: 'Team seats (up to 5 users)', included: true },
      { text: 'Distributor Command Center', included: true },
      { text: 'Dedicated account manager', included: true },
      { text: 'Priority support (1-business-day SLA)', included: true },
      { text: 'My Laundromat What-If & Sell Path', included: true, highlight: true },
    ],
    limits: {
      cleanbiAnalyses: 'unlimited',
      apiCalls: 'unlimited',
      savedReports: 'unlimited',
      teamMembers: 5,
    },
    cta: 'Get Business',
    ctaVariant: 'default',
    badge: 'MULTI-UNIT',
    badgeColor: 'bg-[#0A1628] text-white dark:bg-white dark:text-[#0A1628]',
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'Custom solutions',
    description: 'Custom solutions for large portfolios, brokerages, and franchise groups',
    price: 0,
    priceAnnual: 0,
    icon: Crown,
    iconBg: 'bg-gradient-to-br from-purple-500 to-indigo-600',
    iconColor: 'text-white',
    popular: false,
    features: [
      { text: 'Everything in Business', included: true },
      { text: 'Unlimited API access', included: true, highlight: true },
      { text: 'Custom integrations', included: true, highlight: true },
      { text: 'Team collaboration (10+ seats)', included: true },
      { text: 'Priority phone support', included: true },
      { text: 'Volume discounts', included: true },
      { text: 'Custom reporting & dashboards', included: true },
    ],
    limits: {
      cleanbiAnalyses: 'unlimited',
      apiCalls: 'unlimited',
      savedReports: 'unlimited',
      teamMembers: 'unlimited',
    },
    cta: 'Contact Sales',
    ctaVariant: 'outline',
    badge: 'ENTERPRISE',
    badgeColor: 'bg-gradient-to-r from-purple-500 to-indigo-600 text-white',
  },
};

// 2026-06 pricing pivot: Larry's paid advisory menu (larry-session $199 /
// larry-retainer $499) retired. The only human tier is now Project Binder
// ($1,499); self-service is the Consultation ($399, Pro-included).
export const CONSULTING_ADDONS: ConsultingAddon[] = [
  {
    id: 'storage-addon',
    name: 'Extra Storage',
    tagline: 'Store more data',
    description: 'Additional storage for calculators, analyses, and saved data',
    price: 9,
    priceType: 'monthly',
    icon: FileText,
    iconBg: 'bg-blue-100 dark:bg-blue-900/30',
    iconColor: 'text-blue-600 dark:text-blue-400',
    features: [
      '+5GB additional storage',
      'Unlimited calculator saves',
      'Extended report history',
      'Equipment logs & records',
      'Cancel anytime',
    ],
    cta: 'Add Storage',
  },
];

export const LISTING_TIERS: Record<ListingTier, ListingTierConfig> = {
  free: {
    id: 'free',
    name: 'Basic',
    tagline: 'Get discovered',
    description: 'Standard listing visibility for your laundromat',
    price: 0,
    icon: Eye,
    iconBg: 'bg-slate-100 dark:bg-slate-800',
    iconColor: 'text-slate-600 dark:text-slate-400',
    popular: false,
    features: [
      { text: 'Listed in marketplace', included: true },
      { text: '5 photos allowed', included: true },
      { text: 'Basic contact form', included: true },
      { text: 'Standard search placement', included: true },
      { text: 'Auto-featured in carousel', included: false },
      { text: 'AI blog about your listing', included: false },
      { text: 'Auto-indexed to Google/Bing', included: false },
      { text: 'CLEANBI report included', included: false },
    ],
    limits: {
      photos: 5,
      videos: 0,
      boostDays: 0,
      analytics: false,
      seoOptimization: false,
      cleanbiReport: false,
      priorityPlacement: false,
      socialProofBadge: false,
    },
    cta: 'List for Free',
    ctaVariant: 'outline',
  },
  basic: {
    id: 'basic',
    name: 'Enhanced',
    tagline: '2x more visibility',
    description: 'Stand out with enhanced listing features and analytics',
    price: 49,
    icon: TrendingUp,
    iconBg: 'bg-emerald-100 dark:bg-emerald-900/30',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    popular: false,
    features: [
      { text: 'Everything in Basic tier', included: true },
      { text: '15 photos allowed', included: true, highlight: true },
      { text: 'Enhanced listing badge', included: true, highlight: true },
      { text: 'Listing analytics dashboard', included: true },
      { text: 'Buyer inquiry tracking', included: true },
      { text: 'Priority in category search', included: true },
      { text: 'Auto-featured in carousel', included: false },
      { text: 'AI blog about your listing', included: false },
    ],
    limits: {
      photos: 15,
      videos: 0,
      boostDays: 0,
      analytics: true,
      seoOptimization: false,
      cleanbiReport: false,
      priorityPlacement: false,
      socialProofBadge: false,
    },
    cta: 'Upgrade to Enhanced',
    ctaVariant: 'default',
    roi: '2x more buyer inquiries on average',
  },
  showcase: {
    id: 'showcase',
    name: 'Showcase',
    tagline: 'Auto-Featured Premium',
    description: 'Auto-featured in homepage carousel with priority placement',
    price: 149,
    icon: Star,
    iconBg: 'bg-[#C8A661]/20',
    iconColor: 'text-[#C8A661]',
    popular: true,
    features: [
      { text: 'Everything in Enhanced tier', included: true },
      { text: 'AUTO-FEATURED in homepage carousel', included: true, highlight: true },
      { text: 'Priority search ranking', included: true, highlight: true },
      { text: '30 photos + 2 video tours', included: true },
      { text: '"Showcase" badge on listing', included: true },
      { text: 'CLEANBI report included', included: true },
      { text: 'Weekly email blast inclusion', included: true },
      { text: 'AI blog about your listing', included: false },
    ],
    limits: {
      photos: 30,
      videos: 2,
      boostDays: 7,
      analytics: true,
      seoOptimization: false,
      cleanbiReport: true,
      priorityPlacement: true,
      socialProofBadge: true,
    },
    cta: 'Get Showcase',
    ctaVariant: 'default',
    badge: 'BEST SELLER',
    badgeColor: 'bg-[#C8A661] text-white',
    roi: '5x more visibility vs Basic',
  },
  diamond: {
    id: 'diamond',
    name: 'Diamond',
    tagline: 'Maximum Visibility VIP',
    description: 'Full auto-features: carousel, AI blog, Google indexing, concierge service',
    price: 499,
    icon: Rocket,
    iconBg: 'bg-gradient-to-br from-purple-500 to-indigo-600',
    iconColor: 'text-white',
    popular: false,
    features: [
      { text: 'Everything in Showcase tier', included: true },
      { text: 'AUTO-BLOG: AI writes article about your listing', included: true, highlight: true },
      { text: 'AUTO-INDEX: Submitted to Google & Bing instantly', included: true, highlight: true },
      { text: 'Homepage spotlight banner', included: true, highlight: true },
      { text: 'Social media promotion', included: true },
      { text: 'Email blast to qualified buyers', included: true },
      { text: 'Unlimited photos & videos', included: true },
      { text: 'Concierge listing setup + priority support', included: true },
    ],
    limits: {
      photos: 999,
      videos: 20,
      boostDays: 30,
      analytics: true,
      seoOptimization: true,
      cleanbiReport: true,
      priorityPlacement: true,
      socialProofBadge: true,
    },
    cta: 'Go Diamond',
    ctaVariant: 'default',
    badge: 'VIP',
    badgeColor: 'bg-gradient-to-r from-purple-500 to-indigo-600 text-white',
    roi: 'Sell 3x faster with full automation',
  },
};

export const PLATFORM_TIER_ORDER: PlatformTier[] = ['free', 'pro', 'business', 'enterprise'];
export const LISTING_TIER_ORDER: ListingTier[] = ['free', 'basic', 'showcase', 'diamond'];

export function getPlatformTier(tierId: string): PlatformTierConfig | undefined {
  return PLATFORM_TIERS[tierId as PlatformTier];
}

export function getListingTier(tierId: string): ListingTierConfig | undefined {
  return LISTING_TIERS[tierId as ListingTier];
}

export function formatPrice(price: number, period: 'month' | 'year' = 'month'): string {
  if (price === 0) return 'Free';
  return `$${price}/${period === 'month' ? 'mo' : 'yr'}`;
}

export function getSavingsPercent(monthly: number, annual: number): number {
  if (monthly === 0) return 0;
  const yearlyMonthly = monthly * 12;
  return Math.round(((yearlyMonthly - annual) / yearlyMonthly) * 100);
}

export const PLATFORM_PRICING_FAQS = [
  {
    question: "What is CLEANBI?",
    answer: "CLEANBI is our proprietary AI-powered location intelligence system that scores any address for laundromat investment potential. It analyzes 6 key factors: Competition, Location, Equipment, Accessibility, Neighborhood, and Business metrics to give you a comprehensive grade."
  },
  {
    question: "What's included in WashBizHub Pro?",
    answer: "Unlimited CLEANBI reports, all 80+ calculators, complete courses & training, Design Studio, Service Guy AI, forum access, marketplace features, AI tools, POS Command Center, and 1GB storage. $149/mo or $1,490/yr (works out to $124/mo). Broker / Elite at $399/mo or $3,990/yr adds white-label reports, multi-location management, and API access."
  },
  {
    question: "Do I need a credit card to start?",
    answer: "No — visitors get one free CLEANBI grade preview per day per IP (the A/B/C/Needs Work letter) so you can see how the product works on a real address. The full 17-factor report is $79 per address. To unlock unlimited reports plus the rest of the platform, get Pro ($149/mo) or Broker / Elite ($399/mo). 30-day money-back guarantee."
  },
  {
    question: "What is the money-back guarantee?",
    answer: "All paid plans include a 30-day money-back guarantee. If you're not completely satisfied within the first 30 days, contact us for a full refund - no questions asked."
  },
  {
    question: "What are consulting add-ons?",
    answer: "Our consulting options range from self-service to fully hand-touched. The WashBizHub Consultation ($399, included with Pro) is a guided, self-service deep-dive on your specific deal. For founder-led work, the Landlord Prospectus ($299) builds an anchor-tenant case for a site, and the Project Binder ($1,499) is a co-authored deal package that includes a 30-minute intake call and a 1-hour revision call."
  },
  {
    question: "Can I upgrade or downgrade anytime?",
    answer: "Yes! You can change your plan at any time. Upgrades take effect immediately, and downgrades take effect at the start of your next billing cycle."
  },
  {
    question: "What payment methods do you accept?",
    answer: "We accept all major credit cards (Visa, Mastercard, American Express, Discover) through our secure Stripe payment processing."
  },
  {
    question: "Is there a refund policy?",
    answer: "Yes! If you're not satisfied within the first 30 days of your paid subscription, contact us for a full refund. No questions asked."
  }
];

export const LISTING_PRICING_FAQS = [
  {
    question: "How long do listing tiers last?",
    answer: "All listing tiers are monthly subscriptions that auto-renew. Your listing stays active as long as your subscription is active. You can cancel or change tiers anytime."
  },
  {
    question: "What happens if my listing sells?",
    answer: "Congratulations! Simply mark your listing as 'Sold' in your dashboard. Your subscription will continue until the end of your billing period, or you can cancel it immediately."
  },
  {
    question: "Can I upgrade my listing tier later?",
    answer: "Absolutely! You can upgrade your listing at any time and the new features take effect immediately. We'll prorate the difference for the remaining billing period."
  },
  {
    question: "How does the CLEANBI report help sell my laundromat?",
    answer: "Buyers love seeing a professional CLEANBI analysis. It provides third-party validation of location quality, competition analysis, and growth potential - building buyer confidence and often leading to faster sales at better prices."
  }
];
