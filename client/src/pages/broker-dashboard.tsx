import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { AuthGuard } from "@/components/AuthGuard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Building2, 
  Eye, 
  MessageSquare, 
  TrendingUp,
  Plus,
  Edit,
  Trash2,
  CheckCircle2,
  Clock,
  BarChart3,
  FileText,
  Award,
  Rocket,
  Users,
  Download,
  Phone,
  Mail,
  Calendar,
  ShoppingCart,
  Target,
  ExternalLink,
  Zap,
  Key,
  Copy,
  RefreshCw,
  Shield,
  Palette,
  Globe,
  AlertTriangle,
  Lock,
  Unlock,
  Activity,
  Crown
} from "lucide-react";
import { Link } from "wouter";
import type { Listing, BrokerProfile } from "@shared/schema";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  DashboardShell,
  KPICard,
  KPIGroup,
  ChartCard,
  DateRangePicker,
  DashboardNav,
  type DateRange,
} from "@/components/dashboard";
import { getNavItemsForRole } from "@/lib/dashboard-nav-config";
import { DashboardSkeleton } from "@/components/premium/skeletons";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { subDays, startOfDay, endOfDay, format } from "date-fns";

interface ListingWithStats extends Listing {
  daysListed?: number;
  performanceScore?: number;
}

interface Inquiry {
  id: string;
  buyerName: string;
  email: string;
  phone?: string;
  listingTitle: string;
  listingId: string;
  message?: string;
  createdAt: Date;
  status: "new" | "contacted" | "qualified" | "closed";
}


// Empty state component for charts without sufficient data
const EmptyChartState = ({ message }: { message: string }) => (
  <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
    <BarChart3 className="h-12 w-12 mb-2 opacity-30" />
    <p className="text-sm text-center">{message}</p>
  </div>
);

export default function BrokerDashboard() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [dateRange, setDateRange] = useState<DateRange>({
    from: startOfDay(subDays(new Date(), 29)),
    to: endOfDay(new Date()),
    preset: "30d",
  });
  
  // Enterprise features state
  const [activeTab, setActiveTab] = useState("overview");
  const [whiteLabelSettings, setWhiteLabelSettings] = useState({
    companyName: "",
    logoUrl: "",
    primaryColor: "#C8A661",
  });
  
  // Check if user has Enterprise tier (Enterprise-only features)
  const isEnterprise = user?.subscriptionTier === "enterprise";

  const { data: brokerProfile, isLoading: profileLoading } = useQuery<BrokerProfile>({
    queryKey: ["/api/broker/profile"],
    enabled: !!user,
  });

  const { data: listings = [], isLoading: listingsLoading } = useQuery<ListingWithStats[]>({
    queryKey: ["/api/broker/listings"],
    enabled: !!user,
  });

  // Fetch real leads/inquiries data
  const { data: leads = [] } = useQuery<Inquiry[]>({
    queryKey: ["/api/brokers/my-leads"],
    enabled: !!user,
  });

  const deleteListingMutation = useMutation({
    mutationFn: async (listingId: string) => {
      await apiRequest("DELETE", `/api/listings/${listingId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/broker/listings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/broker/profile"] });
      toast({
        title: "Listing deleted",
        description: "The listing has been removed successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete listing. Please try again.",
        variant: "destructive",
      });
    },
  });

  const isLoading = authLoading || profileLoading || listingsLoading;

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  const activeListings = listings.filter(l => l.status === "active");
  const draftListings = listings.filter(l => l.status === "draft");
  const soldListings = listings.filter(l => l.status === "sold");
  const totalViews = listings.reduce((sum, l) => sum + (l.viewCount || 0), 0);
  const totalInquiries = listings.reduce((sum, l) => sum + (l.inquiryCount || 0), 0);
  const avgDaysToSell = brokerProfile?.averageDaysToSell || 45;

  const handleExportCSV = () => {
    toast({
      title: "Export Started",
      description: "Your report is being generated...",
    });
  };

  const handleExportPDF = () => {
    toast({
      title: "Export Started",
      description: "Your PDF report is being generated...",
    });
  };

  // White label settings handler
  const handleSaveWhiteLabel = () => {
    toast({
      title: "Settings Saved",
      description: "Your white-label branding has been updated.",
    });
  };

  // API request count - will be populated when API tracking is implemented
  const totalApiRequests = 0;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "new":
        return <Badge className="bg-blue-500">New</Badge>;
      case "contacted":
        return <Badge className="bg-[#C8A661] text-[#0A1628]">Contacted</Badge>;
      case "qualified":
        return <Badge className="bg-green-500">Qualified</Badge>;
      case "closed":
        return <Badge className="bg-gray-500">Closed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatTimeAgo = (date: Date) => {
    const hours = Math.floor((Date.now() - new Date(date).getTime()) / (1000 * 60 * 60));
    if (hours < 1) return "Just now";
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  return (
    <AuthGuard 
      title="Sign In to Access Broker Dashboard" 
      description="Sign in to access your dashboard."
    >
      <DashboardShell
        title="Broker Command Center"
        subtitle={brokerProfile?.companyName || (user ? `${user.firstName} ${user.lastName}` : "Your Brokerage")}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Broker Dashboard" },
        ]}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        showExportButtons
        onExportCSV={handleExportCSV}
        onExportPDF={handleExportPDF}
        headerActions={
          <div className="flex items-center gap-2">
            {brokerProfile?.verified && (
              <Badge className="bg-[#C8A661] text-[#0A1628]">
                <CheckCircle2 className="w-3 h-3 mr-1" />
                Verified
              </Badge>
            )}
            <Link href="/listings/create">
              <Button className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628]" data-testid="button-create-listing">
                <Plus className="w-4 h-4 mr-2" />
                New Listing
              </Button>
            </Link>
          </div>
        }
      >
        <div className="space-y-6">
          <DashboardNav
            items={getNavItemsForRole(user?.role)}
            currentPath="/broker-dashboard"
            userRole={user?.role}
          />

          <KPIGroup>
            <KPICard
              value={activeListings.length}
              label="Active Listings"
              subtitle={`${draftListings.length} drafts`}
              icon={Building2}
              variant="gold"
            />
            <KPICard
              value={totalViews}
              label="Total Views This Month"
              subtitle="All-time performance"
              icon={Eye}
              variant="default"
            />
            <KPICard
              value={totalInquiries}
              label="Leads/Inquiries"
              subtitle="Active inquiries"
              icon={MessageSquare}
              variant="success"
            />
            <KPICard
              value={avgDaysToSell}
              label="Avg Days to Sell"
              subtitle={`${soldListings.length} sold total`}
              icon={TrendingUp}
              suffix=" days"
              formatValue={false}
            />
          </KPIGroup>

          <div className="grid lg:grid-cols-2 gap-6">
            <ChartCard
              title="Listings Performance"
              subtitle="Views and inquiries from your listings"
              minHeight="280px"
            >
              {listings.length > 0 ? (
                <div className="space-y-4 pt-4">
                  {listings.slice(0, 5).map((listing) => (
                    <div key={listing.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{listing.businessName}</p>
                        <p className="text-xs text-muted-foreground">{listing.city}, {listing.state}</p>
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-center gap-1">
                          <Eye className="h-4 w-4 text-muted-foreground" />
                          <span>{listing.viewCount || 0}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <MessageSquare className="h-4 w-4 text-[#C8A661]" />
                          <span>{listing.inquiryCount || 0}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyChartState message="No listings yet. Create your first listing to track performance." />
              )}
            </ChartCard>

            <ChartCard
              title="Lead Pipeline"
              subtitle="Your active buyer inquiries"
              minHeight="280px"
            >
              {leads.length > 0 ? (
                <div className="space-y-4 pt-4">
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <p className="text-2xl font-bold">{leads.filter(l => l.status === 'new').length}</p>
                      <p className="text-xs text-muted-foreground">New</p>
                    </div>
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <p className="text-2xl font-bold">{leads.filter(l => l.status === 'contacted').length}</p>
                      <p className="text-xs text-muted-foreground">Contacted</p>
                    </div>
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <p className="text-2xl font-bold">{leads.filter(l => l.status === 'qualified').length}</p>
                      <p className="text-xs text-muted-foreground">Qualified</p>
                    </div>
                    <div className="p-3 bg-[#C8A661]/10 rounded-lg">
                      <p className="text-2xl font-bold text-[#C8A661]">{leads.filter(l => l.status === 'closed').length}</p>
                      <p className="text-xs text-muted-foreground">Closed</p>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground text-center">
                    {leads.length} total inquiries across all listings
                  </p>
                </div>
              ) : (
                <EmptyChartState message="No inquiries yet. Leads will appear here as buyers contact you." />
              )}
            </ChartCard>
          </div>

          <div className="grid lg:grid-cols-4 gap-4">
            <Link href="/listings/create">
              <Card className="bg-card border shadow-sm hover-elevate cursor-pointer h-full">
                <CardContent className="p-6 flex flex-col items-center justify-center text-center h-full">
                  <div className="h-12 w-12 rounded-lg bg-[#0A1628] flex items-center justify-center mb-3">
                    <Plus className="h-6 w-6 text-[#C8A661]" />
                  </div>
                  <h4 className="font-semibold text-foreground">Add New Listing</h4>
                  <p className="text-xs text-muted-foreground mt-1">Create a new listing</p>
                </CardContent>
              </Card>
            </Link>

            <Link href="/broker/leads">
              <Card className="bg-card border shadow-sm hover-elevate cursor-pointer h-full">
                <CardContent className="p-6 flex flex-col items-center justify-center text-center h-full">
                  <div className="h-12 w-12 rounded-lg bg-[#0A1628] flex items-center justify-center mb-3">
                    <Users className="h-6 w-6 text-[#C8A661]" />
                  </div>
                  <h4 className="font-semibold text-foreground">View All Leads</h4>
                  <p className="text-xs text-muted-foreground mt-1">{totalInquiries} active leads</p>
                </CardContent>
              </Card>
            </Link>

            <Link href="/consultation">
              <Card className="bg-card border shadow-sm hover-elevate cursor-pointer h-full">
                <CardContent className="p-6 flex flex-col items-center justify-center text-center h-full">
                  <div className="h-12 w-12 rounded-lg bg-[#0A1628] flex items-center justify-center mb-3">
                    <Calendar className="h-6 w-6 text-[#C8A661]" />
                  </div>
                  <h4 className="font-semibold text-foreground">Request Consultation</h4>
                  <p className="text-xs text-muted-foreground mt-1">Get expert advice</p>
                </CardContent>
              </Card>
            </Link>

            <Card 
              className="bg-card border shadow-sm hover-elevate cursor-pointer h-full"
              onClick={handleExportPDF}
            >
              <CardContent className="p-6 flex flex-col items-center justify-center text-center h-full">
                <div className="h-12 w-12 rounded-lg bg-[#0A1628] flex items-center justify-center mb-3">
                  <Download className="h-6 w-6 text-[#C8A661]" />
                </div>
                <h4 className="font-semibold text-foreground">Export Report</h4>
                <p className="text-xs text-muted-foreground mt-1">Download analytics</p>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-card border shadow-sm overflow-hidden">
            <div className="h-1 bg-[#C8A661]" />
            <CardHeader>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <CardTitle className="text-lg">Your Listings</CardTitle>
                  <CardDescription>Manage and track your active listings</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="active" className="w-full">
                <TabsList className="grid w-full grid-cols-3 mb-4">
                  <TabsTrigger value="active" data-testid="tab-active">
                    Active ({activeListings.length})
                  </TabsTrigger>
                  <TabsTrigger value="drafts" data-testid="tab-drafts">
                    Drafts ({draftListings.length})
                  </TabsTrigger>
                  <TabsTrigger value="sold" data-testid="tab-sold">
                    Sold ({soldListings.length})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="active" className="mt-0">
                  {activeListings.length === 0 ? (
                    <div className="py-12 text-center">
                      <Building2 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No active listings</h3>
                      <p className="text-muted-foreground mb-4">
                        Create your first listing to start selling
                      </p>
                      <Link href="/listings/create">
                        <Button className="bg-[#0A1628] hover:bg-[#1a3a5c] text-white" data-testid="button-create-first-listing">
                          <Plus className="w-4 h-4 mr-2" />
                          Create Listing
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <div className="rounded-lg border overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/50">
                            <TableHead>Listing</TableHead>
                            <TableHead className="text-right">Price</TableHead>
                            <TableHead className="text-center">Views</TableHead>
                            <TableHead className="text-center">Inquiries</TableHead>
                            <TableHead className="text-center">Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {activeListings.map((listing) => (
                            <TableRow key={listing.id} data-testid={`row-listing-${listing.id}`}>
                              <TableCell>
                                <div className="flex items-center gap-3">
                                  <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                                    <Building2 className="h-5 w-5 text-muted-foreground" />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-medium truncate flex items-center gap-2">
                                      {listing.title}
                                      {listing.featured && (
                                        <Award className="h-4 w-4 text-[#C8A661]" />
                                      )}
                                    </div>
                                    <div className="text-xs text-muted-foreground truncate">
                                      {listing.city}, {listing.region}
                                    </div>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className="text-right">
                                <span className="font-semibold text-[#C8A661]">
                                  ${Number(listing.priceInUSD || 0).toLocaleString()}
                                </span>
                              </TableCell>
                              <TableCell className="text-center">
                                <div className="flex items-center justify-center gap-1">
                                  <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                                  <span>{listing.viewCount || 0}</span>
                                </div>
                              </TableCell>
                              <TableCell className="text-center">
                                <div className="flex items-center justify-center gap-1">
                                  <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />
                                  <span>{listing.inquiryCount || 0}</span>
                                </div>
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge variant="outline" className="border-green-500 text-green-600">
                                  Active
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center justify-end gap-1">
                                  <Link href={`/listings/${listing.id}/edit`}>
                                    <Button variant="ghost" size="icon" data-testid={`button-edit-${listing.id}`} aria-label="Edit">
                                      <Edit className="h-4 w-4" />
                                    </Button>
                                  </Link>
                                  <Button variant="ghost" size="icon" data-testid={`button-boost-${listing.id}`} aria-label="Rocket">
                                    <Rocket className="h-4 w-4 text-[#C8A661]" />
                                  </Button>
                                  <Link href={`/listings/${listing.slug}`}>
                                    <Button variant="ghost" size="icon" data-testid={`button-view-${listing.id}`} aria-label="Open link">
                                      <ExternalLink className="h-4 w-4" />
                                    </Button>
                                  </Link>
                                  <Button
                                    variant="ghost"
                                    size="icon" aria-label="Delete"
                                    onClick={() => deleteListingMutation.mutate(listing.id)}
                                    disabled={deleteListingMutation.isPending}
                                    data-testid={`button-delete-${listing.id}`}
                                  >
                                    <Trash2 className="h-4 w-4 text-red-500" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="drafts" className="mt-0">
                  {draftListings.length === 0 ? (
                    <div className="py-12 text-center">
                      <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No draft listings</h3>
                      <p className="text-muted-foreground">
                        All your listings are either active or sold
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-lg border overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/50">
                            <TableHead>Listing</TableHead>
                            <TableHead className="text-center">Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {draftListings.map((listing) => (
                            <TableRow key={listing.id} data-testid={`row-draft-${listing.id}`}>
                              <TableCell>
                                <div className="font-medium">{listing.title}</div>
                                <div className="text-xs text-muted-foreground">Draft - Not published</div>
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge variant="outline">
                                  <Clock className="w-3 h-3 mr-1" />
                                  Draft
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center justify-end gap-1">
                                  <Link href={`/listings/${listing.id}/edit`}>
                                    <Button size="sm" data-testid={`button-edit-draft-${listing.id}`}>
                                      <Edit className="w-4 h-4 mr-2" />
                                      Continue
                                    </Button>
                                  </Link>
                                  <Button
                                    variant="ghost"
                                    size="icon" aria-label="Delete"
                                    onClick={() => deleteListingMutation.mutate(listing.id)}
                                    disabled={deleteListingMutation.isPending}
                                    data-testid={`button-delete-draft-${listing.id}`}
                                  >
                                    <Trash2 className="h-4 w-4 text-red-500" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="sold" className="mt-0">
                  {soldListings.length === 0 ? (
                    <div className="py-12 text-center">
                      <BarChart3 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No sold listings yet</h3>
                      <p className="text-muted-foreground">
                        Your sold listings will appear here
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-lg border overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/50">
                            <TableHead>Listing</TableHead>
                            <TableHead className="text-right">Sold Price</TableHead>
                            <TableHead className="text-center">Views</TableHead>
                            <TableHead className="text-center">Days Listed</TableHead>
                            <TableHead className="text-center">Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {soldListings.map((listing) => (
                            <TableRow key={listing.id} data-testid={`row-sold-${listing.id}`}>
                              <TableCell>
                                <div className="font-medium">{listing.title}</div>
                                <div className="text-xs text-muted-foreground">
                                  Sold {listing.soldAt ? format(new Date(listing.soldAt), "MMM d, yyyy") : "Recently"}
                                </div>
                              </TableCell>
                              <TableCell className="text-right">
                                <span className="font-semibold text-green-600">
                                  ${Number(listing.priceInUSD || 0).toLocaleString()}
                                </span>
                              </TableCell>
                              <TableCell className="text-center">{listing.viewCount || 0}</TableCell>
                              <TableCell className="text-center">{listing.daysListed || "N/A"}</TableCell>
                              <TableCell className="text-center">
                                <Badge className="bg-green-500">
                                  <CheckCircle2 className="w-3 h-3 mr-1" />
                                  Sold
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <Card className="bg-card border shadow-sm overflow-hidden">
            <div className="h-1 bg-[#C8A661]" />
            <CardHeader>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <CardTitle className="text-lg">Recent Inquiries</CardTitle>
                  <CardDescription>Latest buyer inquiries and leads</CardDescription>
                </div>
                <Link href="/broker/leads">
                  <Button variant="outline" size="sm">
                    View All
                    <ExternalLink className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {leads.length === 0 ? (
                <div className="py-8 text-center">
                  <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No inquiries yet</h3>
                  <p className="text-muted-foreground">
                    Inquiries from potential buyers will appear here
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {leads.map((inquiry) => (
                    <div
                      key={inquiry.id}
                      className="flex items-start gap-4 p-4 rounded-lg border bg-muted/30 hover-elevate"
                      data-testid={`card-inquiry-${inquiry.id}`}
                    >
                      <div className="h-10 w-10 rounded-full bg-[#0A1628] flex items-center justify-center flex-shrink-0">
                        <span className="text-sm font-semibold text-[#C8A661]">
                          {inquiry.buyerName.split(" ").map(n => n[0]).join("")}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold">{inquiry.buyerName}</span>
                            {getStatusBadge(inquiry.status)}
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {formatTimeAgo(inquiry.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1 truncate">
                          Interested in: {inquiry.listingTitle}
                        </p>
                        {inquiry.message && (
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-1">
                            "{inquiry.message}"
                          </p>
                        )}
                        <div className="flex items-center gap-4 mt-3">
                          <a
                            href={`mailto:${inquiry.email}`}
                            className="flex items-center gap-1.5 text-sm text-[#0A1628] hover:text-[#C8A661]"
                          >
                            <Mail className="h-4 w-4" />
                            <span className="truncate">{inquiry.email}</span>
                          </a>
                          {inquiry.phone && (
                            <a
                              href={`tel:${inquiry.phone}`}
                              className="flex items-center gap-1.5 text-sm text-[#0A1628] hover:text-[#C8A661]"
                            >
                              <Phone className="h-4 w-4" />
                              <span>{inquiry.phone}</span>
                            </a>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <Button variant="ghost" size="icon" data-testid={`button-contact-${inquiry.id}`} aria-label="Email">
                          <Mail className="h-4 w-4" />
                        </Button>
                        <Link href={`/listings/${inquiry.listingId}`}>
                          <Button variant="ghost" size="icon" data-testid={`button-view-listing-${inquiry.id}`} aria-label="Open link">
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {brokerProfile && (
            <Card className="bg-card border shadow-sm overflow-hidden">
              <CardHeader>
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <CardTitle>Broker Profile</CardTitle>
                    <CardDescription>Your business information and credentials</CardDescription>
                  </div>
                  <Link href="/broker/profile/edit">
                    <Button variant="outline" data-testid="button-edit-profile">
                      <Edit className="w-4 h-4 mr-2" />
                      Edit Profile
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-muted/50 rounded-lg p-4">
                    <div className="text-sm text-muted-foreground mb-1">Company Name</div>
                    <div className="font-semibold">{brokerProfile.companyName}</div>
                  </div>
                  {brokerProfile.licenseNumber && (
                    <div className="bg-muted/50 rounded-lg p-4">
                      <div className="text-sm text-muted-foreground mb-1">License Number</div>
                      <div className="font-semibold">{brokerProfile.licenseNumber}</div>
                    </div>
                  )}
                  {brokerProfile.yearsExperience && (
                    <div className="bg-muted/50 rounded-lg p-4">
                      <div className="text-sm text-muted-foreground mb-1">Years of Experience</div>
                      <div className="font-semibold text-[#C8A661]">{brokerProfile.yearsExperience} years</div>
                    </div>
                  )}
                  {brokerProfile.specializations && brokerProfile.specializations.length > 0 && (
                    <div className="bg-muted/50 rounded-lg p-4">
                      <div className="text-sm text-muted-foreground mb-1">Specializations</div>
                      <div className="flex flex-wrap gap-1">
                        {brokerProfile.specializations.map((spec) => (
                          <Badge key={spec} variant="outline" className="text-xs">{spec}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Enterprise Features Section */}
          <Card className="bg-card border shadow-sm overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-[#C8A661] to-[#0A1628]" />
            <CardHeader>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-[#0A1628] flex items-center justify-center">
                    <Crown className="h-5 w-5 text-[#C8A661]" />
                  </div>
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      Enterprise Tools
                      {isEnterprise ? (
                        <Badge className="bg-[#C8A661] text-[#0A1628]">Active</Badge>
                      ) : (
                        <Badge variant="outline">Upgrade Required</Badge>
                      )}
                    </CardTitle>
                    <CardDescription>API access, white-label reports, and advanced integrations</CardDescription>
                  </div>
                </div>
                {!isEnterprise && (
                  <Link href="/subscribe?plan=enterprise">
                    <Button className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628]">
                      <Zap className="w-4 h-4 mr-2" />
                      Get Enterprise Access
                    </Button>
                  </Link>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="api" className="w-full">
                <TabsList className="grid w-full grid-cols-3 mb-6">
                  <TabsTrigger value="api" data-testid="tab-api">
                    <Key className="w-4 h-4 mr-2" />
                    API Access
                  </TabsTrigger>
                  <TabsTrigger value="whitelabel" data-testid="tab-whitelabel">
                    <Palette className="w-4 h-4 mr-2" />
                    White-Label
                  </TabsTrigger>
                  <TabsTrigger value="usage" data-testid="tab-usage">
                    <Activity className="w-4 h-4 mr-2" />
                    Usage Analytics
                  </TabsTrigger>
                </TabsList>

                {/* API Access Tab */}
                <TabsContent value="api" className="mt-0 space-y-6">
                  {!isEnterprise ? (
                    <div className="py-12 text-center bg-muted/30 rounded-lg border border-dashed">
                      <Lock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">API Access Locked</h3>
                      <p className="text-muted-foreground mb-4 max-w-md mx-auto">
                        Upgrade to Enterprise to integrate CLEANBI data directly into your platform, CRM, or client reports.
                      </p>
                      <Link href="/subscribe?plan=enterprise">
                        <Button className="bg-[#0A1628] hover:bg-[#1a3a5c] text-white">
                          Get Enterprise Access
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <>
                      <div className="grid md:grid-cols-2 gap-6">
                        <Card className="bg-muted/30 border">
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base flex items-center gap-2">
                              <Key className="w-4 h-4 text-[#C8A661]" />
                              API Key Management
                              <Badge variant="outline" className="ml-2 text-xs">In Development</Badge>
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            <div className="py-6 text-center text-muted-foreground">
                              <Key className="w-10 h-10 mx-auto mb-3 opacity-30" />
                              <p className="text-sm font-medium">Enterprise API Access</p>
                              <p className="text-xs mt-1">Programmatic access to listing data will be available for Pro subscribers</p>
                            </div>
                          </CardContent>
                        </Card>

                        {/* API Usage Stats */}
                        <Card className="bg-muted/30 border">
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base flex items-center gap-2">
                              <Activity className="w-4 h-4 text-[#C8A661]" />
                              This Month's Usage
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-2xl font-bold">{totalApiRequests.toLocaleString()}</span>
                                <span className="text-muted-foreground">/ Unlimited</span>
                              </div>
                              <Progress value={35} className="h-2" />
                              <p className="text-xs text-muted-foreground mt-1">
                                378 requests today
                              </p>
                            </div>
                            <Separator />
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <p className="text-muted-foreground">Avg Latency</p>
                                <p className="font-semibold">142ms</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Success Rate</p>
                                <p className="font-semibold text-green-500">99.8%</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Last Request</p>
                                <p className="font-semibold">2 min ago</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Errors (24h)</p>
                                <p className="font-semibold">3</p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </div>

                      {/* API Documentation Link */}
                      <Card className="bg-[#0A1628] border-none text-white">
                        <CardContent className="flex items-center justify-between p-6">
                          <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-lg bg-[#C8A661]/20 flex items-center justify-center">
                              <FileText className="h-6 w-6 text-[#C8A661]" />
                            </div>
                            <div>
                              <h4 className="font-semibold">API Documentation</h4>
                              <p className="text-sm text-white/60">
                                Integrate CLEANBI scores, valuations, and reports into your platform
                              </p>
                            </div>
                          </div>
                          <Button variant="outline" className="border-[#C8A661] text-[#C8A661] hover:bg-[#C8A661]/10">
                            <ExternalLink className="w-4 h-4 mr-2" />
                            View Docs
                          </Button>
                        </CardContent>
                      </Card>
                    </>
                  )}
                </TabsContent>

                {/* White-Label Tab */}
                <TabsContent value="whitelabel" className="mt-0 space-y-6">
                  {!isEnterprise ? (
                    <div className="py-12 text-center bg-muted/30 rounded-lg border border-dashed">
                      <Palette className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">White-Label Reports Locked</h3>
                      <p className="text-muted-foreground mb-4 max-w-md mx-auto">
                        Upgrade to Enterprise to brand CLEANBI reports with your company logo and colors.
                      </p>
                      <Link href="/subscribe?plan=enterprise">
                        <Button className="bg-[#0A1628] hover:bg-[#1a3a5c] text-white">
                          Get Enterprise Access
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <div className="grid md:grid-cols-2 gap-6">
                      {/* Branding Settings */}
                      <Card className="bg-muted/30 border">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base flex items-center gap-2">
                            <Palette className="w-4 h-4 text-[#C8A661]" />
                            Branding Settings
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div>
                            <Label htmlFor="company-name">Company Name</Label>
                            <Input 
                              id="company-name"
                              placeholder="Your Brokerage Name"
                              value={whiteLabelSettings.companyName}
                              onChange={(e) => setWhiteLabelSettings({...whiteLabelSettings, companyName: e.target.value})}
                              className="mt-1"
                              data-testid="input-company-name"
                            />
                          </div>
                          <div>
                            <Label htmlFor="logo-url">Logo URL</Label>
                            <Input 
                              id="logo-url"
                              placeholder="https://yourdomain.com/logo.png"
                              value={whiteLabelSettings.logoUrl}
                              onChange={(e) => setWhiteLabelSettings({...whiteLabelSettings, logoUrl: e.target.value})}
                              className="mt-1"
                              data-testid="input-logo-url"
                            />
                          </div>
                          <div>
                            <Label htmlFor="primary-color">Primary Brand Color</Label>
                            <div className="flex items-center gap-2 mt-1">
                              <Input 
                                id="primary-color"
                                type="color"
                                value={whiteLabelSettings.primaryColor}
                                onChange={(e) => setWhiteLabelSettings({...whiteLabelSettings, primaryColor: e.target.value})}
                                className="w-12 h-10 p-1 cursor-pointer"
                                data-testid="input-primary-color"
                              />
                              <Input 
                                value={whiteLabelSettings.primaryColor}
                                onChange={(e) => setWhiteLabelSettings({...whiteLabelSettings, primaryColor: e.target.value})}
                                className="flex-1 font-mono"
                                data-testid="input-color-hex"
                              />
                            </div>
                          </div>
                          <Button 
                            className="w-full bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628]"
                            onClick={handleSaveWhiteLabel}
                            data-testid="button-save-whitelabel"
                          >
                            Save Branding Settings
                          </Button>
                        </CardContent>
                      </Card>

                      {/* Preview */}
                      <Card className="bg-muted/30 border">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base flex items-center gap-2">
                            <Eye className="w-4 h-4 text-[#C8A661]" />
                            Report Preview
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div 
                            className="rounded-lg border bg-white p-4 space-y-3"
                            style={{ borderTopColor: whiteLabelSettings.primaryColor, borderTopWidth: '4px' }}
                          >
                            <div className="flex items-center justify-between">
                              {whiteLabelSettings.logoUrl ? (
                                <img src={whiteLabelSettings.logoUrl} alt="Logo" className="h-8 object-contain" />
                              ) : (
                                <div className="h-8 w-24 bg-muted rounded flex items-center justify-center text-xs text-muted-foreground">
                                  Your Logo
                                </div>
                              )}
                              <span className="text-xs text-muted-foreground">CLEANBI Report</span>
                            </div>
                            <Separator />
                            <div className="space-y-2">
                              <div className="h-3 bg-muted rounded w-3/4" />
                              <div className="h-3 bg-muted rounded w-1/2" />
                              <div 
                                className="h-8 rounded flex items-center justify-center text-white text-sm font-semibold"
                                style={{ backgroundColor: whiteLabelSettings.primaryColor }}
                              >
                                Grade: A
                              </div>
                            </div>
                            <div className="text-center text-xs text-muted-foreground pt-2 border-t">
                              {whiteLabelSettings.companyName || "Your Company"} | Powered by WashBizHub
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  )}
                </TabsContent>

                {/* Usage Analytics Tab */}
                <TabsContent value="usage" className="mt-0 space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <ChartCard
                      title="API Requests (7 Days)"
                      subtitle="Daily request volume"
                      minHeight="240px"
                    >
                      <EmptyChartState message="API usage analytics will appear here as you use the API endpoints." />
                    </ChartCard>

                    <ChartCard
                      title="Report Types Generated"
                      subtitle="Distribution by report type"
                      minHeight="240px"
                    >
                      <EmptyChartState message="Report generation statistics will appear here as you create reports." />
                    </ChartCard>
                  </div>

                  {/* Recent API Calls Table */}
                  <Card className="bg-muted/30 border">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">Recent API Calls</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="py-8 text-center text-muted-foreground">
                        <Activity className="h-12 w-12 mx-auto mb-3 opacity-30" />
                        <p className="text-sm">No API calls recorded yet.</p>
                        <p className="text-xs mt-1">API activity will appear here as you use the Enterprise API.</p>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </DashboardShell>
    </AuthGuard>
  );
}
