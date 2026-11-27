import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { AuthGuard } from "@/components/AuthGuard";
import { SEO } from "@/components/SEO";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DashboardShell,
  DashboardSection,
  KPICard,
  KPIGroup,
  ChartCard,
  DashboardNav,
} from "@/components/dashboard";
import { getNavItemsForRole } from "@/lib/dashboard-nav-config";
import {
  Package,
  Eye,
  ShoppingCart,
  DollarSign,
  Plus,
  Clock,
  Box,
  Settings,
  Sparkles,
  ArrowUpRight,
  CheckCircle,
  AlertCircle,
  PackageSearch,
  Edit,
  Trash2,
  Store,
  Loader2,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import type { VendorStore, VendorProduct } from "@shared/schema";

function formatCurrency(amount: number): string {
  if (amount >= 1000) return `$${(amount / 1000).toFixed(1)}K`;
  return `$${amount.toLocaleString()}`;
}

export default function VendorDashboard() {
  const { user } = useAuth();

  const { data: stores = [], isLoading: storesLoading } = useQuery<VendorStore[]>({
    queryKey: ["/api/vendor-stores"],
  });

  const userStore = stores.find(s => s.userId === user?.id) || stores[0];

  const { data: products = [], isLoading: productsLoading } = useQuery<VendorProduct[]>({
    queryKey: ["/api/vendor-products/store", userStore?.id],
    enabled: !!userStore?.id,
    queryFn: async () => {
      const res = await fetch(`/api/vendor-products/store/${userStore.id}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch products");
      return res.json();
    },
  });

  const isLoading = storesLoading || productsLoading;
  const hasStore = !!userStore;
  const hasProducts = products.length > 0;

  const stats = {
    productsListed: products.length,
    totalViews: 0,
    totalOrders: 0,
    revenue: 0,
    pendingOrders: 0,
    lowStock: products.filter(p => p.trackInventory && p.stock !== null && p.stock > 0 && p.stock < 5).length,
    outOfStock: products.filter(p => p.trackInventory && p.stock !== null && p.stock <= 0).length,
  };

  return (
    <AuthGuard
      title="Sign In to Access Vendor Hub"
      description="Sign in to manage your products and track sales on WashBizHub Marketplace."
    >
      <SEO
        title="Vendor Hub — Product Management"
        description="Manage your products, track orders, and grow your business on WashBizHub Marketplace."
        canonicalUrl="/vendor-dashboard"
      />

      <DashboardShell
        title="Vendor Dashboard"
        subtitle="Manage products, track orders, and grow your business"
        showDatePicker={false}
        showExportButtons={false}
        headerActions={
          <div className="flex items-center gap-2">
            <DashboardNav 
              items={getNavItemsForRole(user?.role)} 
              variant="dropdown" 
              className="hidden md:flex"
            />
            {hasStore && (
              <Badge className="bg-green-500/10 text-green-600 border-0 gap-1" data-testid="badge-status">
                <CheckCircle className="w-3.5 h-3.5" />
                Active Seller
              </Badge>
            )}
            <Link href="/vendor-products/new">
              <Button className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628]" data-testid="button-add-product">
                <Plus className="w-4 h-4 mr-1.5" />
                Add Product
              </Button>
            </Link>
          </div>
        }
      >
        {isLoading ? (
          <div className="flex items-center justify-center py-20" data-testid="loading-state">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-muted-foreground">Loading your store data...</span>
          </div>
        ) : !hasStore ? (
          <Card className="border-dashed border-2 border-muted-foreground/20">
            <CardContent className="p-12 text-center">
              <Store className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-foreground mb-2" data-testid="text-no-store">Set Up Your Vendor Store</h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                Create your vendor store to start listing products, managing inventory, and reaching laundromat owners across the platform.
              </p>
              <Link href="/vendor-settings">
                <Button className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628]" data-testid="button-create-store">
                  <Plus className="w-4 h-4 mr-1.5" />
                  Create Your Store
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            <DashboardSection className="mb-8">
              <KPIGroup>
                <KPICard
                  value={stats.productsListed}
                  label="Products Listed"
                  icon={Package}
                  variant="gold"
                  subtitle={stats.lowStock > 0 ? `${stats.lowStock} low stock` : undefined}
                />
                <KPICard
                  value={stats.totalViews}
                  label="Total Views"
                  icon={Eye}
                  variant="default"
                />
                <KPICard
                  value={stats.totalOrders}
                  label="Orders"
                  icon={ShoppingCart}
                  variant="default"
                />
                <KPICard
                  value={formatCurrency(stats.revenue)}
                  label="Total Revenue"
                  icon={DollarSign}
                  variant="success"
                />
              </KPIGroup>
            </DashboardSection>

            <DashboardSection className="mb-8">
              <Card className="bg-card border shadow-sm overflow-hidden">
                <div className="h-1 bg-[#C8A661]" />
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="h-10 w-10 rounded-lg bg-[#0A1628] flex items-center justify-center">
                      <Sparkles className="h-5 w-5 text-[#C8A661]" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">Quick Actions</h3>
                      <p className="text-sm text-muted-foreground">Manage your vendor operations</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <Link href="/vendor-products/new">
                      <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2 border-[#0A1628]/20 hover:border-[#C8A661] hover:bg-[#C8A661]/5" data-testid="button-quick-add-product">
                        <Plus className="h-5 w-5 text-[#0A1628]" />
                        <span className="text-sm font-medium">Add Product</span>
                      </Button>
                    </Link>
                    <Link href="/vendor-inventory">
                      <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2 border-[#0A1628]/20 hover:border-[#C8A661] hover:bg-[#C8A661]/5" data-testid="button-quick-inventory">
                        <Box className="h-5 w-5 text-[#0A1628]" />
                        <span className="text-sm font-medium">Manage Inventory</span>
                      </Button>
                    </Link>
                    <Link href="/vendor-orders">
                      <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2 border-[#0A1628]/20 hover:border-[#C8A661] hover:bg-[#C8A661]/5" data-testid="button-quick-orders">
                        <ShoppingCart className="h-5 w-5 text-[#0A1628]" />
                        <span className="text-sm font-medium">View Orders</span>
                      </Button>
                    </Link>
                    <Link href="/vendor-settings">
                      <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2 border-[#0A1628]/20 hover:border-[#C8A661] hover:bg-[#C8A661]/5" data-testid="button-quick-settings">
                        <Settings className="h-5 w-5 text-[#0A1628]" />
                        <span className="text-sm font-medium">Store Settings</span>
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </DashboardSection>

            <DashboardSection
              title="Your Products"
              description={hasProducts ? "Manage and track your product listings" : undefined}
              action={
                hasProducts ? (
                  <Link href="/vendor-products">
                    <Button size="sm" variant="outline" className="border-[#0A1628]/20" data-testid="button-view-all-products">
                      View All Products
                      <ArrowUpRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                ) : undefined
              }
            >
              {hasProducts ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {products.slice(0, 8).map((product) => {
                    const isOutOfStock = !!(product.trackInventory && product.stock !== null && product.stock <= 0);
                    const isLowStock = !!(product.trackInventory && product.stock !== null && product.stock > 0 && product.stock < 5);
                    const statusLabel = isOutOfStock ? "Out of Stock" : isLowStock ? "Low Stock" : "Active";
                    const statusClass = isOutOfStock ? "bg-red-500/10 text-red-600" : isLowStock ? "bg-yellow-500/10 text-yellow-600" : "bg-green-500/10 text-green-600";
                    return (
                      <Card key={product.id} className="bg-card border shadow-sm overflow-hidden hover:shadow-md transition-shadow" data-testid={`card-product-${product.id}`}>
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="h-10 w-10 rounded-lg bg-muted/50 flex items-center justify-center">
                              {product.featuredImage ? (
                                <img src={product.featuredImage} alt={product.name} className="h-10 w-10 rounded-lg object-cover" />
                              ) : (
                                <PackageSearch className="h-5 w-5 text-muted-foreground" />
                              )}
                            </div>
                            <Badge className={`border-0 ${statusClass}`}>
                              {statusLabel}
                            </Badge>
                          </div>
                          <h4 className="font-medium text-foreground mb-1 line-clamp-1">{product.name}</h4>
                          <p className="text-lg font-bold text-[#C8A661] mb-3">
                            ${Number(product.price || 0).toLocaleString()}
                          </p>
                          <div className="flex items-center justify-between text-sm text-muted-foreground mb-3">
                            <span className="flex items-center gap-1">
                              <Box className="h-3.5 w-3.5" />
                              {product.trackInventory ? `${product.stock ?? 0} in stock` : "Untracked"}
                            </span>
                          </div>
                          <div className="flex gap-2">
                            <Link href={`/vendor-products/${product.id}/edit`}>
                              <Button size="sm" variant="outline" className="flex-1" data-testid={`button-edit-${product.id}`}>
                                <Edit className="w-3.5 h-3.5 mr-1" />
                                Edit
                              </Button>
                            </Link>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <Card className="border-dashed border-2 border-muted-foreground/20">
                  <CardContent className="p-8 text-center">
                    <Package className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                    <h4 className="font-semibold text-foreground mb-1" data-testid="text-no-products">No Products Yet</h4>
                    <p className="text-sm text-muted-foreground mb-4">
                      Add your first product to start selling to laundromat owners.
                    </p>
                    <Link href="/vendor-products/new">
                      <Button className="bg-[#C8A661] hover:bg-[#B8964F] text-[#0A1628]" data-testid="button-add-first-product">
                        <Plus className="w-4 h-4 mr-1.5" />
                        Add Your First Product
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              )}
            </DashboardSection>
          </>
        )}
      </DashboardShell>
    </AuthGuard>
  );
}
