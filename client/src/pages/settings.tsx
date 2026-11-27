import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
 CreditCard,
 CheckCircle2,
 AlertCircle,
 ExternalLink,
 Loader2,
 Bell,
 User,
 Building2,
 LogOut,
 Pause,
 Play,
 XCircle,
 Mail,
 AtSign,
 FileText,
 Briefcase,
 Share2,
 Users,
 Linkedin,
 Globe,
 Youtube,
 Key,
 Plug,
 Shield,
 Receipt,
 UserCog,
 Sparkles,
 Calendar,
 Clock,
 Activity,
 ArrowRight,
 TrendingUp,
 Lock,
 ChevronRight,
 Gift,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { useSubscription, getTierColor } from "@/hooks/useSubscription";
import { useUsageQuota } from "@/hooks/useUsageQuota";
import { PLATFORM_TIERS, type PlatformTier } from "@/lib/tier-config";
import { format } from "date-fns";
import { Link } from "wouter";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import SmsPreferencesCard from "@/components/settings/SmsPreferencesCard";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
 BusinessProfileTab,
 BillingPaymentsTab,
 ApiKeysWebhooksTab,
 IntegrationsTab,
 SecurityTab,
 TeamManagementTab,
} from "@/components/settings";

export default function SettingsPage() {
 const { user, isLoading: authLoading, logout } = useAuth();
 const { toast } = useToast();
 
 // Profile editing state
 const [isEditingProfile, setIsEditingProfile] = useState(false);
 const [profileData, setProfileData] = useState({
 firstName: user?.firstName || "",
 lastName: user?.lastName || "",
 username: user?.username || "",
 phone: user?.phone || "",
 bio: user?.bio || "",
 tagline: user?.tagline || "",
 });
 
 const [cancelReason, setCancelReason] = useState("");

 // Professional tab state
 const [professionalData, setProfessionalData] = useState({
 role: user?.role || "",
 companyName: user?.companyName || "",
 numberOfLocations: user?.numberOfLocations?.toString() || "0",
 yearsInIndustry: "",
 specializations: [] as string[],
 });

 // Social tab state
 const [socialData, setSocialData] = useState({
 linkedinUrl: "",
 twitterUrl: "",
 facebookUrl: "",
 instagramUrl: "",
 websiteUrl: "",
 youtubeChannel: "",
 });

 // Community tab state
 const [communityData, setCommunityData] = useState({
 profileVisibility: "public",
 openToMentoring: false,
 openToNetworking: false,
 areasOfExpertise: [] as string[],
 lookingFor: [] as string[],
 });

 // Options for dropdowns/checkboxes
 const roleOptions = [
 "Owner",
 "Investor",
 "Operator",
 "Broker",
 "Service Tech",
 "Consultant",
 "Aspiring Owner",
 "Other",
 ];

 const locationCountOptions = ["0", "1-3", "4-10", "10+"];

 const specializationOptions = [
 "Coin Laundry",
 "Card/Hybrid",
 "Drop-Off/WDF",
 "Pick-up/Delivery",
 "Commercial",
 "Multi-Housing",
 ];

 const visibilityOptions = [
 { value: "public", label: "Public" },
 { value: "members", label: "Members Only" },
 { value: "private", label: "Private" },
 ];

 const expertiseOptions = [
 "Operations",
 "Marketing",
 "Finance",
 "Equipment",
 "Technology",
 "Real Estate",
 "Staffing",
 "Customer Service",
 ];

 const lookingForOptions = [
 "Partnerships",
 "Mentorship",
 "Consulting",
 "Equipment Deals",
 "Financing",
 "Buyers",
 "Sellers",
 ];

 // Premium subscription UI hooks
 const { tier: subTier, tierLevel } = useSubscription();
 const planTier = (PLATFORM_TIERS[(subTier as PlatformTier)] || PLATFORM_TIERS.free);
 const {
   used: cleanbiUsed,
   limit: cleanbiLimit,
   remaining: cleanbiRemaining,
   percentUsed: cleanbiPercentUsed,
   isUnlimited: isCleanbiUnlimited,
 } = useUsageQuota();

 // Trial countdown
 const trialEndMs = user?.trialEndDate ? new Date(user.trialEndDate as any).getTime() : NaN;
 const trialIsActive = Number.isFinite(trialEndMs) && trialEndMs > Date.now();
 const trialDaysLeft = trialIsActive ? Math.max(0, Math.ceil((trialEndMs - Date.now()) / (1000 * 60 * 60 * 24))) : 0;
 const nextBillingLabel = user?.cleanbiQuotaResetDate
   ? format(new Date(user.cleanbiQuotaResetDate as any), "MMM d, yyyy")
   : null;
 const rawSubStatus = (user?.subscriptionStatus || "").toLowerCase();
 const isPaused = rawSubStatus === "paused";
 const isPastDue = rawSubStatus === "past_due";
 const isIncomplete = rawSubStatus === "incomplete" || rawSubStatus === "incomplete_expired";
 const isCanceled = rawSubStatus === "canceled" || rawSubStatus === "cancelled";
 const needsAttention = isPastDue || isIncomplete;
 const subStatusLabel = !user?.stripeSubscriptionId
   ? "Free"
   : isPastDue
     ? "Past due"
     : isIncomplete
       ? "Payment incomplete"
       : isPaused
         ? "Paused"
         : isCanceled
           ? "Cancelled"
           : trialIsActive
             ? `Trial · ${trialDaysLeft} ${trialDaysLeft === 1 ? "day" : "days"} left`
             : "Active";
 const subStatusTone = !user?.stripeSubscriptionId
   ? "bg-muted text-muted-foreground"
   : needsAttention
     ? "bg-destructive/15 text-destructive border border-destructive/30"
     : isPaused || isCanceled
       ? "bg-muted text-muted-foreground border"
       : trialIsActive
         ? "bg-amber-500/15 text-amber-600 border border-amber-500/30"
         : "bg-green-500/15 text-green-600 border border-green-500/30";
 const AADVANTAGE_URL = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

 // Update profile mutation
 const updateProfileMutation = useMutation({
 mutationFn: async () => {
 const res = await apiRequest("PATCH", "/api/users/profile", profileData);
 return res.json();
 },
 onSuccess: () => {
 queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
 setIsEditingProfile(false);
 toast({
 title: "Profile updated!",
 description: "Your profile information has been saved.",
 });
 },
 onError: (error: any) => {
 toast({
 title: "Error",
 description: error.message || "Failed to update profile",
 variant: "destructive",
 });
 },
 });

 // Update professional info mutation
 const updateProfessionalMutation = useMutation({
 mutationFn: async () => {
 const res = await apiRequest("PATCH", "/api/users/profile", {
 role: professionalData.role,
 companyName: professionalData.companyName,
 numberOfLocations: professionalData.numberOfLocations === "10+" ? 10 : parseInt(professionalData.numberOfLocations.split("-")[0]) || 0,
 yearsInIndustry: parseInt(professionalData.yearsInIndustry) || 0,
 specializations: professionalData.specializations,
 });
 return res.json();
 },
 onSuccess: () => {
 queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
 toast({
 title: "Professional info updated!",
 description: "Your professional information has been saved.",
 });
 },
 onError: (error: any) => {
 toast({
 title: "Error",
 description: error.message || "Failed to update professional info",
 variant: "destructive",
 });
 },
 });

 // Update social links mutation
 const updateSocialMutation = useMutation({
 mutationFn: async () => {
 const res = await apiRequest("PATCH", "/api/users/profile", {
 linkedinUrl: socialData.linkedinUrl,
 twitterUrl: socialData.twitterUrl,
 facebookUrl: socialData.facebookUrl,
 instagramUrl: socialData.instagramUrl,
 websiteUrl: socialData.websiteUrl,
 youtubeChannel: socialData.youtubeChannel,
 });
 return res.json();
 },
 onSuccess: () => {
 queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
 toast({
 title: "Social links updated!",
 description: "Your social links have been saved.",
 });
 },
 onError: (error: any) => {
 toast({
 title: "Error",
 description: error.message || "Failed to update social links",
 variant: "destructive",
 });
 },
 });

 // Update community settings mutation
 const updateCommunityMutation = useMutation({
 mutationFn: async () => {
 const res = await apiRequest("PATCH", "/api/users/profile", {
 profileVisibility: communityData.profileVisibility,
 openToMentoring: communityData.openToMentoring,
 openToNetworking: communityData.openToNetworking,
 areasOfExpertise: communityData.areasOfExpertise,
 lookingFor: communityData.lookingFor,
 });
 return res.json();
 },
 onSuccess: () => {
 queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
 toast({
 title: "Community settings updated!",
 description: "Your community preferences have been saved.",
 });
 },
 onError: (error: any) => {
 toast({
 title: "Error",
 description: error.message || "Failed to update community settings",
 variant: "destructive",
 });
 },
 });

 const pauseMutation = useMutation({
 mutationFn: async () => {
 const res = await apiRequest("POST", "/api/subscriptions/pause", {});
 return res.json();
 },
 onSuccess: () => {
 queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
 toast({
 title: "Subscription paused",
 description: "Your subscription has been paused. You can resume anytime.",
 });
 },
 onError: (error: any) => {
 toast({
 title: "Error",
 description: error.message || "Failed to pause subscription",
 variant: "destructive",
 });
 },
 });

 const resumeMutation = useMutation({
 mutationFn: async () => {
 const res = await apiRequest("POST", "/api/subscriptions/resume", {});
 return res.json();
 },
 onSuccess: () => {
 queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
 toast({
 title: "Subscription resumed",
 description: "Your subscription is now active again.",
 });
 },
 onError: (error: any) => {
 toast({
 title: "Error",
 description: error.message || "Failed to resume subscription",
 variant: "destructive",
 });
 },
 });

 const cancelMutation = useMutation({
 mutationFn: async (reason: string) => {
 await apiRequest("POST", "/api/subscriptions/cancel", { reason });
 },
 onSuccess: () => {
 queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
 setCancelReason("");
 toast({
 title: "Subscription cancelled",
 description: "Your subscription will remain active until the end of the billing period.",
 });
 },
 onError: (error: any) => {
 toast({
 title: "Error",
 description: error.message || "Failed to cancel subscription",
 variant: "destructive",
 });
 },
 });

 const billingPortalMutation = useMutation({
 mutationFn: async () => {
 const res = await apiRequest("POST", "/api/stripe/customer-portal");
 return res.json();
 },
 onSuccess: (data) => {
 if (data.url) {
 window.location.href = data.url;
 }
 },
 onError: (error: any) => {
 toast({
 title: "Error",
 description: error.message || "Failed to open billing portal",
 variant: "destructive",
 });
 },
 });

 if (authLoading) {
 return (
 <div className="min-h-screen flex items-center justify-center">
 <Loader2 className="w-8 h-8 animate-spin text-primary" />
 </div>
 );
 }

 if (!user) {
 return (
 <div className="min-h-screen flex items-center justify-center">
 <Card className="max-w-md">
 <CardHeader>
 <CardTitle>Authentication Required</CardTitle>
 <CardDescription>Please log in to manage your settings.</CardDescription>
 </CardHeader>
 </Card>
 </div>
 );
 }

 return (
 <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/5">
 <div className="max-w-6xl mx-auto px-4 py-8">
 <div className="flex items-center justify-between mb-8">
 <div>
 <h1 className="text-4xl font-bold mb-2">Settings</h1>
 <p className="text-muted-foreground">Manage your account, subscription, and preferences</p>
 </div>
 </div>

 <Tabs defaultValue="subscription" className="space-y-6">
 <TabsList className="flex flex-wrap gap-1 h-auto p-1 w-full overflow-x-auto">
 <TabsTrigger value="subscription" data-testid="tab-subscription" className="min-w-[70px]">
 <CreditCard className="w-4 h-4 mr-1 sm:mr-2" />
 <span className="hidden sm:inline">Subscription</span>
 </TabsTrigger>
 <TabsTrigger value="profile" data-testid="tab-profile" className="min-w-[70px]">
 <User className="w-4 h-4 mr-1 sm:mr-2" />
 <span className="hidden sm:inline">Profile</span>
 </TabsTrigger>
 <TabsTrigger value="business" data-testid="tab-business" className="min-w-[70px]">
 <Building2 className="w-4 h-4 mr-1 sm:mr-2" />
 <span className="hidden sm:inline">Business</span>
 </TabsTrigger>
 <TabsTrigger value="billing-payments" data-testid="tab-billing-payments" className="min-w-[70px]">
 <Receipt className="w-4 h-4 mr-1 sm:mr-2" />
 <span className="hidden sm:inline">Billing</span>
 </TabsTrigger>
 <TabsTrigger value="api-keys" data-testid="tab-api-keys" className="min-w-[70px]">
 <Key className="w-4 h-4 mr-1 sm:mr-2" />
 <span className="hidden sm:inline">API</span>
 </TabsTrigger>
 <TabsTrigger value="integrations" data-testid="tab-integrations" className="min-w-[70px]">
 <Plug className="w-4 h-4 mr-1 sm:mr-2" />
 <span className="hidden sm:inline">Integrations</span>
 </TabsTrigger>
 <TabsTrigger value="security" data-testid="tab-security" className="min-w-[70px]">
 <Shield className="w-4 h-4 mr-1 sm:mr-2" />
 <span className="hidden sm:inline">Security</span>
 </TabsTrigger>
 <TabsTrigger value="team" data-testid="tab-team" className="min-w-[70px]">
 <UserCog className="w-4 h-4 mr-1 sm:mr-2" />
 <span className="hidden sm:inline">Team</span>
 </TabsTrigger>
 <TabsTrigger value="professional" data-testid="tab-professional" className="min-w-[70px]">
 <Briefcase className="w-4 h-4 mr-1 sm:mr-2" />
 <span className="hidden sm:inline">Professional</span>
 </TabsTrigger>
 <TabsTrigger value="social" data-testid="tab-social" className="min-w-[70px]">
 <Share2 className="w-4 h-4 mr-1 sm:mr-2" />
 <span className="hidden sm:inline">Social</span>
 </TabsTrigger>
 <TabsTrigger value="community" data-testid="tab-community" className="min-w-[70px]">
 <Users className="w-4 h-4 mr-1 sm:mr-2" />
 <span className="hidden sm:inline">Community</span>
 </TabsTrigger>
 <TabsTrigger value="notifications" data-testid="tab-notifications" className="min-w-[70px]">
 <Bell className="w-4 h-4 mr-1 sm:mr-2" />
 <span className="hidden sm:inline">Notifications</span>
 </TabsTrigger>
 </TabsList>

 {/* Subscription Tab — Premium UI */}
 <TabsContent value="subscription" className="space-y-6">
 {/* Payment-needs-attention banner */}
 {needsAttention && (
 <Card className="border-destructive/40 bg-destructive/5" data-testid="banner-payment-attention">
 <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
 <div className="flex items-start gap-3">
 <div className="w-9 h-9 rounded-lg bg-destructive/15 flex items-center justify-center shrink-0">
 <AlertCircle className="w-5 h-5 text-destructive" />
 </div>
 <div>
 <p className="font-semibold text-sm text-destructive">
 {isPastDue ? "Your last payment failed" : "Payment needs to be completed"}
 </p>
 <p className="text-xs text-muted-foreground mt-0.5">
 Update your payment method now to keep access to your plan and avoid losing CLEANBI credits.
 </p>
 </div>
 </div>
 <Button
 onClick={() => billingPortalMutation.mutate()}
 disabled={billingPortalMutation.isPending}
 size="sm"
 className="bg-destructive hover:bg-destructive/90 text-destructive-foreground shrink-0"
 data-testid="button-fix-payment"
 >
 {billingPortalMutation.isPending ? (
 <Loader2 className="w-4 h-4 animate-spin mr-2" />
 ) : (
 <CreditCard className="w-4 h-4 mr-2" />
 )}
 Update payment
 </Button>
 </CardContent>
 </Card>
 )}

 {/* HERO: Current Plan Overview */}
 <Card className="overflow-hidden border-2 border-[#C8A661]/20" data-testid="card-current-plan">
 <div className="h-1 bg-gradient-to-r from-[#0A1628] via-[#C8A661] to-[#2BB5B2]" />
 <CardContent className="p-6 sm:p-8">
 <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
 {/* Left: tier identity */}
 <div className="flex items-start gap-4">
 <div className={`w-14 h-14 rounded-xl ${planTier.iconBg} flex items-center justify-center shrink-0`}>
 <planTier.icon className={`w-7 h-7 ${planTier.iconColor}`} />
 </div>
 <div className="min-w-0">
 <div className="flex items-center gap-2 flex-wrap mb-1">
 <h2 className="text-2xl font-bold" data-testid="text-tier-name">{planTier.name}</h2>
 <Badge className={`${subStatusTone} text-xs gap-1`} data-testid="badge-sub-status">
 {trialIsActive ? <Clock className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
 {subStatusLabel}
 </Badge>
 </div>
 <p className="text-sm text-muted-foreground">{planTier.tagline}</p>
 <div className="flex items-baseline gap-1 mt-3">
 <span className="text-4xl font-bold" data-testid="text-tier-price">${planTier.price}</span>
 <span className="text-sm text-muted-foreground">/month</span>
 {planTier.priceAnnual > 0 && planTier.priceAnnual < planTier.price && (
 <span className="text-xs text-muted-foreground ml-2">
 or ${planTier.priceAnnual}/mo billed yearly
 </span>
 )}
 </div>
 {nextBillingLabel && user.stripeSubscriptionId && (
 <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1.5" data-testid="text-next-billing">
 <Calendar className="w-3.5 h-3.5" />
 {trialIsActive ? "Trial ends" : "Next billing"}: {nextBillingLabel}
 </p>
 )}
 </div>
 </div>

 {/* Right: primary actions */}
 <div className="flex flex-col gap-2 lg:items-end shrink-0">
 {user.stripeCustomerId && (
 <Button
 onClick={() => billingPortalMutation.mutate()}
 disabled={billingPortalMutation.isPending}
 className="bg-[#0A1628] hover:bg-[#0A1628]/90 text-white"
 data-testid="button-manage-billing"
 >
 {billingPortalMutation.isPending ? (
 <Loader2 className="w-4 h-4 animate-spin mr-2" />
 ) : (
 <CreditCard className="w-4 h-4 mr-2" />
 )}
 Manage Billing
 <ExternalLink className="w-3.5 h-3.5 ml-2" />
 </Button>
 )}
 <Link href="/account/subscription">
 <Button variant="outline" size="sm" className="w-full lg:w-auto" data-testid="button-full-subscription-view">
 Full subscription dashboard
 <ChevronRight className="w-3.5 h-3.5 ml-1" />
 </Button>
 </Link>
 </div>
 </div>
 </CardContent>
 </Card>

 {/* USAGE + INCLUDED FEATURES (side by side on desktop) */}
 <div className="grid gap-6 lg:grid-cols-3">
 {/* Usage card */}
 <Card className="lg:col-span-1" data-testid="card-usage">
 <CardHeader className="pb-3">
 <CardTitle className="text-base flex items-center gap-2">
 <Activity className="w-4 h-4 text-[#C8A661]" />
 This Month
 </CardTitle>
 <CardDescription className="text-xs">CLEANBI usage on your plan</CardDescription>
 </CardHeader>
 <CardContent className="space-y-4">
 {isCleanbiUnlimited ? (
 <div className="text-center py-3">
 <div className="flex items-center justify-center gap-2 mb-1">
 <Sparkles className="w-5 h-5 text-[#C8A661]" />
 <span className="text-2xl font-bold text-[#C8A661]" data-testid="text-usage-unlimited">Unlimited</span>
 </div>
 <p className="text-xs text-muted-foreground">No analysis limits on your tier</p>
 </div>
 ) : (
 <>
 <div>
 <div className="flex items-baseline justify-between mb-1.5">
 <span className="text-2xl font-bold" data-testid="text-usage-count">
 {cleanbiUsed}
 <span className="text-sm font-normal text-muted-foreground"> / {cleanbiLimit}</span>
 </span>
 <span className="text-xs text-muted-foreground">analyses</span>
 </div>
 <Progress value={Math.min(100, cleanbiPercentUsed)} className="h-2" />
 <p className="text-xs text-muted-foreground mt-1.5" data-testid="text-usage-remaining">
 {cleanbiRemaining > 0 ? `${cleanbiRemaining} remaining` : "Limit reached — upgrade to continue"}
 </p>
 </div>
 {nextBillingLabel && (
 <div className="flex items-center justify-between text-xs pt-2 border-t">
 <span className="text-muted-foreground flex items-center gap-1.5">
 <Clock className="w-3.5 h-3.5" />
 Resets
 </span>
 <span className="font-medium">{nextBillingLabel}</span>
 </div>
 )}
 </>
 )}
 </CardContent>
 </Card>

 {/* Plan benefits card */}
 <Card className="lg:col-span-2" data-testid="card-plan-benefits">
 <CardHeader className="pb-3">
 <CardTitle className="text-base flex items-center gap-2">
 <CheckCircle2 className="w-4 h-4 text-[#C8A661]" />
 What's included in {planTier.name}
 </CardTitle>
 </CardHeader>
 <CardContent>
 <div className="grid sm:grid-cols-2 gap-2">
 {planTier.features.slice(0, 8).map((f, i) => (
 <div
 key={i}
 className={`flex items-start gap-2 text-sm ${!f.included ? "text-muted-foreground/60" : ""}`}
 data-testid={`feature-included-${i}`}
 >
 {f.included ? (
 <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${f.highlight ? "text-[#C8A661]" : "text-green-500"}`} />
 ) : (
 <Lock className="w-4 h-4 shrink-0 mt-0.5 text-muted-foreground/40" />
 )}
 <span>{f.text}</span>
 </div>
 ))}
 </div>
 </CardContent>
 </Card>
 </div>

 {/* AVAILABLE PLANS — premium grid using shared tier source */}
 <Card data-testid="card-available-plans">
 <CardHeader>
 <div className="flex items-center justify-between gap-4 flex-wrap">
 <div>
 <CardTitle className="flex items-center gap-2">
 <Sparkles className="w-5 h-5 text-[#C8A661]" />
 Available Plans
 </CardTitle>
 <CardDescription>Switch tiers anytime — prorated automatically by Stripe.</CardDescription>
 </div>
 <Link href="/pricing">
 <Button variant="ghost" size="sm" data-testid="button-view-pricing">
 Compare all features
 <ArrowRight className="w-3.5 h-3.5 ml-1" />
 </Button>
 </Link>
 </div>
 </CardHeader>
 <CardContent>
 <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
 {Object.values(PLATFORM_TIERS).map((tier) => {
 const isCurrent = tier.id === subTier;
 const tierIdx = (Object.keys(PLATFORM_TIERS) as PlatformTier[]).indexOf(tier.id);
 const canUpgrade = tierIdx > tierLevel;
 return (
 <div
 key={tier.id}
 className={`relative p-4 rounded-xl border-2 transition-all ${
 isCurrent
 ? "border-[#C8A661] bg-[#C8A661]/5"
 : tier.popular
 ? "border-[#C8A661]/40 bg-[#C8A661]/[0.03] hover-elevate"
 : "border-border hover-elevate"
 }`}
 data-testid={`card-plan-${tier.id}`}
 >
 {tier.badge && !isCurrent && (
 <Badge className={`absolute -top-2.5 left-1/2 -translate-x-1/2 text-xs ${tier.badgeColor || "bg-[#C8A661] text-[#0A1628]"}`}>
 {tier.badge}
 </Badge>
 )}
 <div className="flex items-start justify-between mb-3">
 <div className={`w-10 h-10 rounded-lg ${tier.iconBg} flex items-center justify-center`}>
 <tier.icon className={`w-5 h-5 ${tier.iconColor}`} />
 </div>
 {isCurrent && (
 <Badge variant="secondary" className="text-xs">Current</Badge>
 )}
 </div>
 <h3 className="font-semibold">{tier.name}</h3>
 <div className="mt-1 mb-3">
 <span className="text-2xl font-bold">${tier.price}</span>
 <span className="text-xs text-muted-foreground">/mo</span>
 </div>
 <p className="text-xs text-muted-foreground mb-3 line-clamp-2 min-h-[2.25rem]">{tier.tagline}</p>
 <div className="space-y-1.5 mb-4">
 {tier.features.slice(0, 4).map((f, i) => (
 <div key={i} className={`flex items-start gap-1.5 text-xs ${!f.included ? "text-muted-foreground/50" : ""}`}>
 <CheckCircle2 className={`w-3 h-3 shrink-0 mt-0.5 ${f.included ? "text-green-500" : "text-muted-foreground/30"}`} />
 <span className="truncate">{f.text}</span>
 </div>
 ))}
 </div>
 {isCurrent ? (
 <Button className="w-full" size="sm" variant="secondary" disabled data-testid={`button-current-${tier.id}`}>
 Current plan
 </Button>
 ) : canUpgrade ? (
 <Link href={`/pricing?tier=${tier.id}`}>
 <Button className="w-full bg-[#C8A661] hover:bg-[#C8A661]/90 text-[#0A1628]" size="sm" data-testid={`button-upgrade-${tier.id}`}>
 Upgrade
 <ArrowRight className="w-3 h-3 ml-1" />
 </Button>
 </Link>
 ) : (
 <Button className="w-full" size="sm" variant="outline" onClick={() => billingPortalMutation.mutate()} disabled={billingPortalMutation.isPending} data-testid={`button-downgrade-${tier.id}`}>
 Switch in portal
 </Button>
 )}
 </div>
 );
 })}
 </div>
 </CardContent>
 </Card>

 {/* SUBSCRIPTION CONTROLS (pause/resume) — context-aware */}
 {user.stripeSubscriptionId && !isCanceled && (
 <Card data-testid="card-subscription-controls">
 <CardHeader>
 <CardTitle className="text-base flex items-center gap-2">
 {isPaused ? <Play className="w-4 h-4 text-[#C8A661]" /> : <Pause className="w-4 h-4 text-muted-foreground" />}
 {isPaused ? "Subscription paused" : "Take a break"}
 </CardTitle>
 <CardDescription>
 {isPaused
   ? "Billing is currently paused. Resume anytime — your data, history, and settings are preserved."
   : "Pause billing without losing your data. Better than cancelling if you just need a break."}
 </CardDescription>
 </CardHeader>
 <CardContent>
 {isPaused ? (
 <Button
 onClick={() => resumeMutation.mutate()}
 disabled={resumeMutation.isPending}
 className="bg-[#C8A661] hover:bg-[#C8A661]/90 text-[#0A1628]"
 data-testid="button-resume-subscription"
 >
 {resumeMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Play className="w-4 h-4 mr-2" />}
 Resume Subscription
 </Button>
 ) : (
 <Button
 variant="outline"
 onClick={() => pauseMutation.mutate()}
 disabled={pauseMutation.isPending}
 data-testid="button-pause-subscription"
 >
 {pauseMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Pause className="w-4 h-4 mr-2" />}
 Pause Subscription
 </Button>
 )}
 </CardContent>
 </Card>
 )}

 {/* AAdvantage cross-sell */}
 <Card className="overflow-hidden border-[#C8A661]/30 bg-gradient-to-br from-[#0A1628] to-[#0A1628]/90 text-white" data-testid="card-aadvantage-crosssell">
 <CardContent className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
 <div className="flex items-start gap-3">
 <div className="w-10 h-10 rounded-lg bg-[#C8A661]/20 flex items-center justify-center shrink-0">
 <Gift className="w-5 h-5 text-[#C8A661]" />
 </div>
 <div>
 <h3 className="font-semibold text-white">Need funding or equipment?</h3>
 <p className="text-sm text-white/70 mt-0.5">
 Our AAdvantage partners help WashBizHub members get capital and machines on the best terms.
 </p>
 </div>
 </div>
 <a
 href={AADVANTAGE_URL}
 target="_blank"
 rel="noopener noreferrer"
 data-testid="link-aadvantage-crosssell"
 >
 <Button variant="outline" size="sm" className="bg-white/5 backdrop-blur border-white/20 text-white hover:bg-white/10">
 Explore AAdvantage
 <ExternalLink className="w-3.5 h-3.5 ml-2" />
 </Button>
 </a>
 </CardContent>
 </Card>

 {/* DANGER ZONE — cancel */}
 {user.stripeSubscriptionId && !isCanceled && (
 <Card className="border-destructive/40" data-testid="card-cancel-subscription">
 <CardHeader>
 <CardTitle className="flex items-center gap-2 text-destructive text-base">
 <AlertCircle className="w-4 h-4" />
 Cancel Subscription
 </CardTitle>
 <CardDescription>
 You'll keep access until the end of the current billing period. Need a break instead?{" "}
 {!isPaused && <button type="button" onClick={() => pauseMutation.mutate()} disabled={pauseMutation.isPending} className="underline hover:no-underline text-foreground font-medium" data-testid="link-try-pause-instead">Try pausing</button>}
 </CardDescription>
 </CardHeader>
 <CardContent className="space-y-3">
 <div className="space-y-2">
 <label className="text-sm font-medium">Reason for cancelling <span className="text-xs text-muted-foreground">(optional, helps us improve)</span></label>
 <Textarea
 placeholder="What could we have done better?"
 value={cancelReason}
 onChange={(e) => setCancelReason(e.target.value)}
 data-testid="input-cancel-reason"
 className="min-h-[80px]"
 />
 </div>
 <AlertDialog>
 <AlertDialogTrigger asChild>
 <Button
 variant="destructive"
 disabled={cancelMutation.isPending}
 data-testid="button-cancel-subscription"
 >
 {cancelMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <XCircle className="w-4 h-4 mr-2" />}
 Cancel Subscription
 </Button>
 </AlertDialogTrigger>
 <AlertDialogContent data-testid="dialog-confirm-cancel">
 <AlertDialogHeader>
 <AlertDialogTitle>Cancel your subscription?</AlertDialogTitle>
 <AlertDialogDescription>
 You'll keep full access to {planTier.name} until{" "}
 <span className="font-medium text-foreground">{nextBillingLabel || "the end of your billing period"}</span>,
 then your account will downgrade to Free. You can resubscribe anytime — but saved analyses, dashboards, and credits tied to paid features will become read-only.
 </AlertDialogDescription>
 </AlertDialogHeader>
 <AlertDialogFooter>
 <AlertDialogCancel data-testid="button-keep-subscription">Keep my subscription</AlertDialogCancel>
 <AlertDialogAction
 onClick={() => cancelMutation.mutate(cancelReason)}
 className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
 data-testid="button-confirm-cancel"
 >
 Yes, cancel
 </AlertDialogAction>
 </AlertDialogFooter>
 </AlertDialogContent>
 </AlertDialog>
 </CardContent>
 </Card>
 )}
 </TabsContent>

 {/* Profile Tab */}
 <TabsContent value="profile" className="space-y-6">
 <Card>
 <CardHeader className="flex flex-row items-center justify-between">
 <div>
 <CardTitle>Profile Information</CardTitle>
 <CardDescription>Update your personal information and how you appear on the platform</CardDescription>
 </div>
 <Button
 variant={isEditingProfile ? "outline" : "default"}
 size="sm"
 onClick={() => isEditingProfile ? setIsEditingProfile(false) : setIsEditingProfile(true)}
 data-testid="button-edit-profile"
 >
 {isEditingProfile ? "Cancel" : "Edit Profile"}
 </Button>
 </CardHeader>
 <CardContent className="space-y-6">
 {isEditingProfile ? (
 <div className="space-y-4">
 <div className="grid md:grid-cols-2 gap-4">
 <div className="space-y-2">
 <label className="text-sm font-medium">First Name</label>
 <Input
 value={profileData.firstName}
 onChange={(e) => setProfileData({ ...profileData, firstName: e.target.value })}
 placeholder="John"
 data-testid="input-first-name"
 />
 </div>
 <div className="space-y-2">
 <label className="text-sm font-medium">Last Name</label>
 <Input
 value={profileData.lastName}
 onChange={(e) => setProfileData({ ...profileData, lastName: e.target.value })}
 placeholder="Doe"
 data-testid="input-last-name"
 />
 </div>
 </div>

 <div className="space-y-2">
 <label className="text-sm font-medium flex items-center gap-2">
 <AtSign className="w-4 h-4" />
 Username <span className="text-xs text-muted-foreground">(used in forums and profile)</span>
 </label>
 <Input
 value={profileData.username}
 onChange={(e) => setProfileData({ ...profileData, username: e.target.value })}
 placeholder="john_doe"
 data-testid="input-username"
 />
 </div>

 <div className="space-y-2">
 <label className="text-sm font-medium">Phone Number</label>
 <Input
 value={profileData.phone}
 onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
 placeholder="+1 (555) 123-4567"
 type="tel"
 data-testid="input-phone"
 />
 </div>

 <div className="space-y-2">
 <label className="text-sm font-medium">Tagline <span className="text-xs text-muted-foreground">(short bio for forum posts)</span></label>
 <Input
 value={profileData.tagline}
 onChange={(e) => setProfileData({ ...profileData, tagline: e.target.value })}
 placeholder="Laundromat investor & coffee enthusiast"
 maxLength={100}
 data-testid="input-tagline"
 />
 <p className="text-xs text-muted-foreground">{profileData.tagline.length}/100</p>
 </div>

 <div className="space-y-2">
 <label className="text-sm font-medium">Bio <span className="text-xs text-muted-foreground">(tell us about yourself)</span></label>
 <Textarea
 value={profileData.bio}
 onChange={(e) => setProfileData({ ...profileData, bio: e.target.value })}
 placeholder="I've been in the laundromat business for 5 years and love helping others succeed in the industry..."
 maxLength={500}
 data-testid="input-bio"
 className="min-h-[120px]"
 />
 <p className="text-xs text-muted-foreground">{profileData.bio.length}/500</p>
 </div>

 <Button
 onClick={() => updateProfileMutation.mutate()}
 disabled={updateProfileMutation.isPending}
 data-testid="button-save-profile"
 className="w-full"
 >
 {updateProfileMutation.isPending ? (
 <Loader2 className="w-4 h-4 animate-spin mr-2" />
 ) : (
 <CheckCircle2 className="w-4 h-4 mr-2" />
 )}
 Save Profile Changes
 </Button>
 </div>
 ) : (
 <div className="space-y-4">
 <div className="grid md:grid-cols-2 gap-4">
 <div>
 <label className="text-sm font-medium text-muted-foreground">First Name</label>
 <p className="text-lg font-medium">{profileData.firstName || "Not set"}</p>
 </div>
 <div>
 <label className="text-sm font-medium text-muted-foreground">Last Name</label>
 <p className="text-lg font-medium">{profileData.lastName || "Not set"}</p>
 </div>
 </div>

 <Separator />

 <div>
 <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
 <Mail className="w-4 h-4" />
 Email Address
 </label>
 <p className="text-lg font-medium">{user.email}</p>
 <p className="text-xs text-muted-foreground mt-1">Email is managed through your account settings</p>
 </div>

 <div>
 <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
 <AtSign className="w-4 h-4" />
 Username
 </label>
 <p className="text-lg font-medium">{profileData.username || "Not set"}</p>
 </div>

 <div>
 <label className="text-sm font-medium text-muted-foreground">Phone Number</label>
 <p className="text-lg font-medium">{profileData.phone || "Not set"}</p>
 </div>

 <Separator />

 <div>
 <label className="text-sm font-medium text-muted-foreground">Tagline</label>
 <p className="text-base">{profileData.tagline || "No tagline set"}</p>
 </div>

 <div>
 <label className="text-sm font-medium text-muted-foreground">Bio</label>
 <p className="text-base text-muted-foreground">{profileData.bio || "No bio set"}</p>
 </div>
 </div>
 )}
 </CardContent>
 </Card>

 <Card data-testid="card-settings-referral">
 <CardHeader>
 <div className="flex items-center gap-2">
 <Share2 className="w-5 h-5 text-emerald-500" />
 <CardTitle>Referral Program</CardTitle>
 </div>
 <CardDescription>Share WashBizHub with friends and earn rewards when they sign up.</CardDescription>
 </CardHeader>
 <CardContent className="space-y-4">
 <div>
 <Label className="text-sm font-medium text-muted-foreground mb-1.5 block">Your Referral Link</Label>
 <div className="flex items-center gap-2">
 <Input
 readOnly
 value={`${window.location.origin}/?ref=${user?.id ? user.id.slice(0, 8).toUpperCase() : "WASHBIZ"}`}
 className="font-mono text-sm"
 data-testid="input-referral-link"
 />
 <Button
 variant="outline"
 size="icon" aria-label="Copy referral link"
 onClick={() => {
 navigator.clipboard.writeText(`${window.location.origin}/?ref=${user?.id ? user.id.slice(0, 8).toUpperCase() : "WASHBIZ"}`);
 toast({ title: "Referral link copied!", description: "Share it with friends to earn rewards." });
 }}
 data-testid="button-copy-referral-settings"
 >
 <Share2 className="h-4 w-4" />
 </Button>
 </div>
 </div>
 <Separator />
 <div className="grid grid-cols-3 gap-4">
 <div className="text-center" data-testid="stat-settings-referrals-sent">
 <p className="text-2xl font-bold">0</p>
 <p className="text-xs text-muted-foreground">Referrals Sent</p>
 </div>
 <div className="text-center" data-testid="stat-settings-referrals-joined">
 <p className="text-2xl font-bold">0</p>
 <p className="text-xs text-muted-foreground">Friends Joined</p>
 </div>
 <div className="text-center" data-testid="stat-settings-rewards-earned">
 <p className="text-2xl font-bold">$0</p>
 <p className="text-xs text-muted-foreground">Rewards Earned</p>
 </div>
 </div>
 </CardContent>
 </Card>
 </TabsContent>

 {/* Account Tab */}
 <TabsContent value="account" className="space-y-6">
 <Card>
 <CardHeader>
 <CardTitle>Account Settings</CardTitle>
 <CardDescription>Manage your account and security</CardDescription>
 </CardHeader>
 <CardContent className="space-y-4">
 <div className="flex items-center justify-between p-4 border rounded-lg hover-elevate">
 <div>
 <h3 className="font-medium">Account ID</h3>
 <p className="text-sm text-muted-foreground">{user.id}</p>
 </div>
 <Badge variant="secondary">Verified</Badge>
 </div>

 <div className="flex items-center justify-between p-4 border rounded-lg hover-elevate">
 <div>
 <h3 className="font-medium">Member Since</h3>
 <p className="text-sm text-muted-foreground">
 {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "Unknown"}
 </p>
 </div>
 </div>
 </CardContent>
 </Card>

 {/* Sign Out Section */}
 <Card className="border-[#C8A661] dark:border-[#C8A661]/30 bg-[#C8A661]/5 dark:bg-[#C8A661]/10">
 <CardHeader>
 <CardTitle className="flex items-center gap-2">
 <LogOut className="w-5 h-5" />
 Sign Out
 </CardTitle>
 <CardDescription>Sign out of your account on this device</CardDescription>
 </CardHeader>
 <CardContent>
 <Button
 variant="outline"
 onClick={logout}
 data-testid="button-sign-out"
 className="w-full"
 >
 <LogOut className="w-4 h-4 mr-2" />
 Sign Out
 </Button>
 </CardContent>
 </Card>
 </TabsContent>

 {/* Notifications Tab */}
 <TabsContent value="notifications" className="space-y-6">
   <SmsPreferencesCard />
 </TabsContent>

 {/* Billing Tab */}
 <TabsContent value="billing" className="space-y-6">
 <Card>
 <CardHeader>
 <CardTitle>Billing & Invoices</CardTitle>
 <CardDescription>View and manage your billing information</CardDescription>
 </CardHeader>
 <CardContent>
 {user.stripeCustomerId ? (
 <Button
 onClick={() => billingPortalMutation.mutate()}
 disabled={billingPortalMutation.isPending}
 data-testid="button-billing-portal"
 className="w-full"
 >
 {billingPortalMutation.isPending ? (
 <Loader2 className="w-4 h-4 animate-spin mr-2" />
 ) : (
 <CreditCard className="w-4 h-4 mr-2" />
 )}
 Open Stripe Billing Portal
 <ExternalLink className="w-4 h-4 ml-2" />
 </Button>
 ) : (
 <div className="text-center py-8 text-muted-foreground">
 <CreditCard className="w-12 h-12 mx-auto mb-4 opacity-50" />
 <p>No billing information yet. Upgrade your plan to get started.</p>
 </div>
 )}
 </CardContent>
 </Card>
 </TabsContent>

 {/* Professional Tab */}
 <TabsContent value="professional" className="space-y-6">
 <Card>
 <CardHeader>
 <CardTitle className="flex items-center gap-2">
 <Briefcase className="w-5 h-5" />
 Professional Information
 </CardTitle>
 <CardDescription>Tell us about your role in the laundromat industry</CardDescription>
 </CardHeader>
 <CardContent className="space-y-6">
 <div className="grid gap-4 md:grid-cols-2">
 <div className="space-y-2">
 <Label htmlFor="role">Your Role</Label>
 <Select
 value={professionalData.role}
 onValueChange={(value) => setProfessionalData(prev => ({ ...prev, role: value }))}
 >
 <SelectTrigger data-testid="select-role">
 <SelectValue placeholder="Select your role" />
 </SelectTrigger>
 <SelectContent>
 <SelectItem value="owner">Owner</SelectItem>
 <SelectItem value="investor">Investor</SelectItem>
 <SelectItem value="operator">Operator</SelectItem>
 <SelectItem value="broker">Broker</SelectItem>
 <SelectItem value="service_tech">Service Technician</SelectItem>
 <SelectItem value="consultant">Consultant</SelectItem>
 <SelectItem value="aspiring">Aspiring Owner</SelectItem>
 <SelectItem value="other">Other</SelectItem>
 </SelectContent>
 </Select>
 </div>
 <div className="space-y-2">
 <Label htmlFor="companyName">Company Name</Label>
 <Input
 id="companyName"
 value={professionalData.companyName}
 onChange={(e) => setProfessionalData(prev => ({ ...prev, companyName: e.target.value }))}
 placeholder="Your business name"
 data-testid="input-company-name"
 />
 </div>
 <div className="space-y-2">
 <Label htmlFor="locations">Number of Locations</Label>
 <Select
 value={professionalData.numberOfLocations}
 onValueChange={(value) => setProfessionalData(prev => ({ ...prev, numberOfLocations: value }))}
 >
 <SelectTrigger data-testid="select-locations">
 <SelectValue placeholder="Select" />
 </SelectTrigger>
 <SelectContent>
 <SelectItem value="0">0 (Looking to start)</SelectItem>
 <SelectItem value="1-3">1-3 locations</SelectItem>
 <SelectItem value="4-10">4-10 locations</SelectItem>
 <SelectItem value="10+">10+ locations</SelectItem>
 </SelectContent>
 </Select>
 </div>
 <div className="space-y-2">
 <Label htmlFor="yearsInIndustry">Years in Industry</Label>
 <Input
 id="yearsInIndustry"
 type="number"
 value={professionalData.yearsInIndustry}
 onChange={(e) => setProfessionalData(prev => ({ ...prev, yearsInIndustry: e.target.value }))}
 placeholder="0"
 data-testid="input-years-industry"
 />
 </div>
 </div>

 <Separator />

 <div className="space-y-3">
 <Label>Specializations</Label>
 <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
 {['Coin Laundry', 'Card/Hybrid', 'Drop-Off/WDF', 'Pick-up/Delivery', 'Commercial', 'Multi-Housing'].map((spec) => (
 <div key={spec} className="flex items-center space-x-2">
 <Checkbox
 id={`spec-${spec}`}
 checked={professionalData.specializations.includes(spec)}
 onCheckedChange={(checked) => {
 setProfessionalData(prev => ({
 ...prev,
 specializations: checked
 ? [...prev.specializations, spec]
 : prev.specializations.filter(s => s !== spec)
 }));
 }}
 data-testid={`checkbox-spec-${spec.toLowerCase().replace(/[\/\s]/g, '-')}`}
 />
 <Label htmlFor={`spec-${spec}`} className="text-sm font-normal cursor-pointer">{spec}</Label>
 </div>
 ))}
 </div>
 </div>

 <Button
 onClick={() => updateProfessionalMutation.mutate()}
 disabled={updateProfessionalMutation.isPending}
 data-testid="button-save-professional"
 className="w-full"
 >
 {updateProfessionalMutation.isPending ? (
 <Loader2 className="w-4 h-4 animate-spin mr-2" />
 ) : (
 <CheckCircle2 className="w-4 h-4 mr-2" />
 )}
 Save Professional Info
 </Button>
 </CardContent>
 </Card>
 </TabsContent>

 {/* Social Tab */}
 <TabsContent value="social" className="space-y-6">
 <Card>
 <CardHeader>
 <CardTitle className="flex items-center gap-2">
 <Share2 className="w-5 h-5" />
 Social Links
 </CardTitle>
 <CardDescription>Connect your social profiles to build your network</CardDescription>
 </CardHeader>
 <CardContent className="space-y-4">
 <div className="space-y-2">
 <Label htmlFor="linkedin" className="flex items-center gap-2">
 <Linkedin className="w-4 h-4" />
 LinkedIn
 </Label>
 <Input
 id="linkedin"
 value={socialData.linkedinUrl}
 onChange={(e) => setSocialData(prev => ({ ...prev, linkedinUrl: e.target.value }))}
 placeholder="https://linkedin.com/in/yourprofile"
 data-testid="input-linkedin"
 />
 </div>
 <div className="space-y-2">
 <Label htmlFor="twitter" className="flex items-center gap-2">
 <AtSign className="w-4 h-4" />
 Twitter / X
 </Label>
 <Input
 id="twitter"
 value={socialData.twitterUrl}
 onChange={(e) => setSocialData(prev => ({ ...prev, twitterUrl: e.target.value }))}
 placeholder="https://twitter.com/yourhandle"
 data-testid="input-twitter"
 />
 </div>
 <div className="space-y-2">
 <Label htmlFor="facebook" className="flex items-center gap-2">
 <Users className="w-4 h-4" />
 Facebook
 </Label>
 <Input
 id="facebook"
 value={socialData.facebookUrl}
 onChange={(e) => setSocialData(prev => ({ ...prev, facebookUrl: e.target.value }))}
 placeholder="https://facebook.com/yourpage"
 data-testid="input-facebook"
 />
 </div>
 <div className="space-y-2">
 <Label htmlFor="instagram" className="flex items-center gap-2">
 <AtSign className="w-4 h-4" />
 Instagram
 </Label>
 <Input
 id="instagram"
 value={socialData.instagramUrl}
 onChange={(e) => setSocialData(prev => ({ ...prev, instagramUrl: e.target.value }))}
 placeholder="https://instagram.com/yourhandle"
 data-testid="input-instagram"
 />
 </div>
 <div className="space-y-2">
 <Label htmlFor="website" className="flex items-center gap-2">
 <Globe className="w-4 h-4" />
 Website
 </Label>
 <Input
 id="website"
 value={socialData.websiteUrl}
 onChange={(e) => setSocialData(prev => ({ ...prev, websiteUrl: e.target.value }))}
 placeholder="https://yourwebsite.com"
 data-testid="input-website"
 />
 </div>
 <div className="space-y-2">
 <Label htmlFor="youtube" className="flex items-center gap-2">
 <Youtube className="w-4 h-4" />
 YouTube Channel
 </Label>
 <Input
 id="youtube"
 value={socialData.youtubeChannel}
 onChange={(e) => setSocialData(prev => ({ ...prev, youtubeChannel: e.target.value }))}
 placeholder="https://youtube.com/@yourchannel"
 data-testid="input-youtube"
 />
 </div>

 <Button
 onClick={() => updateSocialMutation.mutate()}
 disabled={updateSocialMutation.isPending}
 data-testid="button-save-social"
 className="w-full mt-4"
 >
 {updateSocialMutation.isPending ? (
 <Loader2 className="w-4 h-4 animate-spin mr-2" />
 ) : (
 <CheckCircle2 className="w-4 h-4 mr-2" />
 )}
 Save Social Links
 </Button>
 </CardContent>
 </Card>
 </TabsContent>

 {/* Community Tab */}
 <TabsContent value="community" className="space-y-6">
 <Card>
 <CardHeader>
 <CardTitle className="flex items-center gap-2">
 <Users className="w-5 h-5" />
 Community Settings
 </CardTitle>
 <CardDescription>Control your visibility and networking preferences</CardDescription>
 </CardHeader>
 <CardContent className="space-y-6">
 <div className="space-y-2">
 <Label htmlFor="visibility">Profile Visibility</Label>
 <Select
 value={communityData.profileVisibility}
 onValueChange={(value) => setCommunityData(prev => ({ ...prev, profileVisibility: value }))}
 >
 <SelectTrigger data-testid="select-visibility">
 <SelectValue placeholder="Select visibility" />
 </SelectTrigger>
 <SelectContent>
 <SelectItem value="public">Public - Anyone can view</SelectItem>
 <SelectItem value="members">Members Only - Subscribers can view</SelectItem>
 <SelectItem value="private">Private - Only you can view</SelectItem>
 </SelectContent>
 </Select>
 </div>

 <Separator />

 <div className="space-y-4">
 <div className="flex items-center justify-between">
 <div className="space-y-0.5">
 <Label>Open to Mentoring</Label>
 <p className="text-sm text-muted-foreground">Let others know you're willing to mentor new operators</p>
 </div>
 <Switch
 checked={communityData.openToMentoring}
 onCheckedChange={(checked) => setCommunityData(prev => ({ ...prev, openToMentoring: checked }))}
 data-testid="switch-mentoring"
 />
 </div>
 <div className="flex items-center justify-between">
 <div className="space-y-0.5">
 <Label>Open to Networking</Label>
 <p className="text-sm text-muted-foreground">Allow members to connect with you for business opportunities</p>
 </div>
 <Switch
 checked={communityData.openToNetworking}
 onCheckedChange={(checked) => setCommunityData(prev => ({ ...prev, openToNetworking: checked }))}
 data-testid="switch-networking"
 />
 </div>
 </div>

 <Separator />

 <div className="space-y-3">
 <Label>Areas of Expertise</Label>
 <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
 {['Operations', 'Marketing', 'Finance', 'Equipment', 'Technology', 'Real Estate', 'Staffing', 'Customer Service'].map((area) => (
 <div key={area} className="flex items-center space-x-2">
 <Checkbox
 id={`expertise-${area}`}
 checked={communityData.areasOfExpertise.includes(area)}
 onCheckedChange={(checked) => {
 setCommunityData(prev => ({
 ...prev,
 areasOfExpertise: checked
 ? [...prev.areasOfExpertise, area]
 : prev.areasOfExpertise.filter(a => a !== area)
 }));
 }}
 data-testid={`checkbox-expertise-${area.toLowerCase()}`}
 />
 <Label htmlFor={`expertise-${area}`} className="text-sm font-normal cursor-pointer">{area}</Label>
 </div>
 ))}
 </div>
 </div>

 <div className="space-y-3">
 <Label>Looking For</Label>
 <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
 {['Partnerships', 'Mentorship', 'Consulting', 'Equipment Deals', 'Financing', 'Buyers', 'Sellers'].map((item) => (
 <div key={item} className="flex items-center space-x-2">
 <Checkbox
 id={`looking-${item}`}
 checked={communityData.lookingFor.includes(item)}
 onCheckedChange={(checked) => {
 setCommunityData(prev => ({
 ...prev,
 lookingFor: checked
 ? [...prev.lookingFor, item]
 : prev.lookingFor.filter(l => l !== item)
 }));
 }}
 data-testid={`checkbox-looking-${item.toLowerCase().replace(/\s/g, '-')}`}
 />
 <Label htmlFor={`looking-${item}`} className="text-sm font-normal cursor-pointer">{item}</Label>
 </div>
 ))}
 </div>
 </div>

 <Button
 onClick={() => updateCommunityMutation.mutate()}
 disabled={updateCommunityMutation.isPending}
 data-testid="button-save-community"
 className="w-full"
 >
 {updateCommunityMutation.isPending ? (
 <Loader2 className="w-4 h-4 animate-spin mr-2" />
 ) : (
 <CheckCircle2 className="w-4 h-4 mr-2" />
 )}
 Save Community Settings
 </Button>
 </CardContent>
 </Card>
 </TabsContent>

 {/* Business Profile Tab */}
 <TabsContent value="business" className="space-y-6">
 <BusinessProfileTab />
 </TabsContent>

 {/* Billing & Payments Tab */}
 <TabsContent value="billing-payments" className="space-y-6">
 <BillingPaymentsTab user={user} />
 </TabsContent>

 {/* API Keys & Webhooks Tab */}
 <TabsContent value="api-keys" className="space-y-6">
 <ApiKeysWebhooksTab user={user} />
 </TabsContent>

 {/* Integrations Tab */}
 <TabsContent value="integrations" className="space-y-6">
 <IntegrationsTab />
 </TabsContent>

 {/* Security Tab */}
 <TabsContent value="security" className="space-y-6">
 <SecurityTab user={user} />
 </TabsContent>

 {/* Team Management Tab */}
 <TabsContent value="team" className="space-y-6">
 <TeamManagementTab user={user} />
 </TabsContent>
 </Tabs>
 </div>
 </div>
 );
}
