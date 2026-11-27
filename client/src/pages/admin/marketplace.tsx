import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useLocation, Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, Store, Package, CheckCircle, Star, Ban, Search, Loader2 } from "lucide-react";

export default function AdminMarketplace() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [storeQuery, setStoreQuery] = useState("");
  const [storeFilter, setStoreFilter] = useState<"all" | "verified" | "pending">("all");
  const [productQuery, setProductQuery] = useState("");
  const [productFilter, setProductFilter] = useState<"all" | "featured" | "regular">("all");
  const [selectedStores, setSelectedStores] = useState<Set<string>>(new Set());
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);

  const { data: stores = [] } = useQuery<any[]>({
    queryKey: ["/api/vendor-stores"],
    enabled: isAuthenticated && user?.isAdmin,
  });

  const { data: products = [] } = useQuery<any[]>({
    queryKey: ["/api/vendor-products"],
    enabled: isAuthenticated && user?.isAdmin,
  });

  const verifyStoreMutation = useMutation({
    mutationFn: async ({ id, verified }: { id: string; verified: boolean }) => {
      const response = await apiRequest("PATCH", `/api/vendor-stores/${id}`, { verified });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vendor-stores"] });
      toast({ title: "Store verification updated" });
    },
  });

  const toggleFeaturedProduct = useMutation({
    mutationFn: async ({ productId, featured }: { productId: string; featured: boolean }) => {
      const response = await apiRequest("PATCH", `/api/vendor-products/${productId}`, { featured });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vendor-products"] });
      toast({ title: "Product featured status updated" });
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: async ({ productId }: { productId: string }) => {
      await apiRequest("DELETE", `/api/vendor-products/${productId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vendor-products"] });
      toast({ title: "Product removed" });
    },
  });

  async function runBulk(ids: string[], op: (id: string) => Promise<unknown>, successMsg: string, invalidateKey: string) {
    if (ids.length === 0) return;
    setBulkBusy(true);
    let ok = 0; let fail = 0;
    for (const id of ids) {
      try { await op(id); ok++; } catch { fail++; }
    }
    queryClient.invalidateQueries({ queryKey: [invalidateKey] });
    setBulkBusy(false);
    toast({
      title: successMsg,
      description: fail > 0 ? `${ok} succeeded, ${fail} failed` : `${ok} processed`,
      variant: fail > 0 ? "destructive" : "default",
    });
    if (invalidateKey === "/api/vendor-stores") setSelectedStores(new Set());
    else setSelectedProducts(new Set());
  }

  const bulkVerifyStores = (verified: boolean) =>
    runBulk(
      Array.from(selectedStores),
      (id) => apiRequest("PATCH", `/api/vendor-stores/${id}`, { verified }),
      verified ? "Stores verified" : "Stores unverified",
      "/api/vendor-stores",
    );

  const bulkFeatureProducts = (featured: boolean) =>
    runBulk(
      Array.from(selectedProducts),
      (id) => apiRequest("PATCH", `/api/vendor-products/${id}`, { featured }),
      featured ? "Products featured" : "Products unfeatured",
      "/api/vendor-products",
    );

  const bulkDeleteProducts = () => {
    if (!confirm(`Delete ${selectedProducts.size} product(s)? This cannot be undone.`)) return;
    return runBulk(
      Array.from(selectedProducts),
      (id) => apiRequest("DELETE", `/api/vendor-products/${id}`),
      "Products removed",
      "/api/vendor-products",
    );
  };

  const filteredStores = useMemo(() => {
    return stores.filter((s: any) => {
      if (storeFilter === "verified" && !s.verified) return false;
      if (storeFilter === "pending" && s.verified) return false;
      if (storeQuery && !`${s.storeName || ""} ${s.description || ""}`.toLowerCase().includes(storeQuery.toLowerCase())) return false;
      return true;
    });
  }, [stores, storeFilter, storeQuery]);

  const filteredProducts = useMemo(() => {
    return products.filter((p: any) => {
      if (productFilter === "featured" && !p.featured) return false;
      if (productFilter === "regular" && p.featured) return false;
      if (productQuery && !`${p.name || ""} ${p.category || ""}`.toLowerCase().includes(productQuery.toLowerCase())) return false;
      return true;
    });
  }, [products, productFilter, productQuery]);

  if (authLoading) {
    return <div className="flex items-center justify-center h-screen">Loading...</div>;
  }

  if (!isAuthenticated || !user?.isAdmin) {
    setLocation("/");
    return null;
  }

  const verifiedStores = stores.filter((s: any) => s.verified).length;
  const pendingStores = stores.filter((s: any) => !s.verified).length;

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <Link href="/admin">
        <Button variant="ghost" size="sm" className="mb-4" data-testid="link-back-admin">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Admin
        </Button>
      </Link>

      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
          <Store className="w-8 h-8 text-[#C8A661]" />
          Marketplace Management
        </h1>
        <p className="text-muted-foreground">Approve vendor stores, feature products, moderate listings</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Stores</CardTitle>
            <Store className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-stores">{stores.length}</div>
            <p className="text-xs text-muted-foreground">{verifiedStores} verified · {pendingStores} pending</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-products">{products.length}</div>
            <p className="text-xs text-muted-foreground">Listed for sale</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Featured</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-featured-count">{products.filter((p: any) => p.featured).length}</div>
            <p className="text-xs text-muted-foreground">Featured products</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Vendor Stores</CardTitle>
            <CardDescription>Approve or reject vendor storefronts</CardDescription>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={storeQuery}
                  onChange={(e) => setStoreQuery(e.target.value)}
                  placeholder="Search stores…"
                  className="pl-8"
                  data-testid="input-search-stores"
                />
              </div>
              <Select value={storeFilter} onValueChange={(v) => setStoreFilter(v as any)}>
                <SelectTrigger className="w-[160px]" data-testid="select-store-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All stores</SelectItem>
                  <SelectItem value="verified">Verified only</SelectItem>
                  <SelectItem value="pending">Pending only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {filteredStores.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Store className="w-16 h-16 mx-auto mb-4 opacity-40" />
                {stores.length === 0 ? "No vendor stores yet" : "No stores match your filters"}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 px-3 py-2 rounded-md bg-muted/30 border" data-testid="bulk-bar-stores">
                  <Checkbox
                    checked={selectedStores.size > 0 && selectedStores.size === filteredStores.length}
                    onCheckedChange={(c) => {
                      setSelectedStores(c ? new Set(filteredStores.map((s: any) => s.id)) : new Set());
                    }}
                    data-testid="checkbox-select-all-stores"
                  />
                  <span className="text-sm text-muted-foreground">
                    {selectedStores.size > 0 ? `${selectedStores.size} selected` : "Select all"}
                  </span>
                  {selectedStores.size > 0 && (
                    <div className="flex flex-wrap gap-2 ml-auto">
                      <Button size="sm" variant="outline" disabled={bulkBusy} onClick={() => bulkVerifyStores(true)} data-testid="button-bulk-verify-stores">
                        {bulkBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                        <span className="ml-1">Verify</span>
                      </Button>
                      <Button size="sm" variant="outline" disabled={bulkBusy} onClick={() => bulkVerifyStores(false)} data-testid="button-bulk-unverify-stores">
                        <Ban className="w-4 h-4" />
                        <span className="ml-1">Unverify</span>
                      </Button>
                    </div>
                  )}
                </div>
                {filteredStores.map((store: any) => (
                  <div key={store.id} className="flex items-center justify-between gap-3 p-3 rounded-md border" data-testid={`store-${store.id}`}>
                    <Checkbox
                      checked={selectedStores.has(store.id)}
                      onCheckedChange={(c) => {
                        const next = new Set(selectedStores);
                        if (c) next.add(store.id); else next.delete(store.id);
                        setSelectedStores(next);
                      }}
                      data-testid={`checkbox-store-${store.id}`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{store.storeName}</div>
                      <div className="text-sm text-muted-foreground truncate">
                        {store.description?.substring(0, 100)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {store.verified ? (
                        <Badge variant="default" className="bg-green-600">Verified</Badge>
                      ) : (
                        <Badge variant="secondary">Pending</Badge>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => verifyStoreMutation.mutate({ id: store.id, verified: !store.verified })}
                        data-testid={`button-verify-${store.id}`}
                      >
                        {store.verified ? <Ban className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Product Management</CardTitle>
            <CardDescription>Feature or remove products</CardDescription>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  placeholder="Search products…"
                  className="pl-8"
                  data-testid="input-search-products"
                />
              </div>
              <Select value={productFilter} onValueChange={(v) => setProductFilter(v as any)}>
                <SelectTrigger className="w-[160px]" data-testid="select-product-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All products</SelectItem>
                  <SelectItem value="featured">Featured only</SelectItem>
                  <SelectItem value="regular">Non-featured</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {filteredProducts.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Package className="w-16 h-16 mx-auto mb-4 opacity-40" />
                {products.length === 0 ? "No products yet" : "No products match your filters"}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 px-3 py-2 rounded-md bg-muted/30 border" data-testid="bulk-bar-products">
                  <Checkbox
                    checked={selectedProducts.size > 0 && selectedProducts.size === filteredProducts.length}
                    onCheckedChange={(c) => {
                      setSelectedProducts(c ? new Set(filteredProducts.map((p: any) => p.id)) : new Set());
                    }}
                    data-testid="checkbox-select-all-products"
                  />
                  <span className="text-sm text-muted-foreground">
                    {selectedProducts.size > 0 ? `${selectedProducts.size} selected` : "Select all"}
                  </span>
                  {selectedProducts.size > 0 && (
                    <div className="flex flex-wrap gap-2 ml-auto">
                      <Button size="sm" variant="outline" disabled={bulkBusy} onClick={() => bulkFeatureProducts(true)} data-testid="button-bulk-feature">
                        {bulkBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Star className="w-4 h-4" />}
                        <span className="ml-1">Feature</span>
                      </Button>
                      <Button size="sm" variant="outline" disabled={bulkBusy} onClick={() => bulkFeatureProducts(false)} data-testid="button-bulk-unfeature">
                        <Star className="w-4 h-4" />
                        <span className="ml-1">Unfeature</span>
                      </Button>
                      <Button size="sm" variant="destructive" disabled={bulkBusy} onClick={bulkDeleteProducts} data-testid="button-bulk-delete">
                        <Ban className="w-4 h-4" />
                        <span className="ml-1">Delete</span>
                      </Button>
                    </div>
                  )}
                </div>
                {filteredProducts.map((product: any) => (
                  <div key={product.id} className="flex items-center justify-between gap-3 p-3 rounded-md border" data-testid={`product-${product.id}`}>
                    <Checkbox
                      checked={selectedProducts.has(product.id)}
                      onCheckedChange={(c) => {
                        const next = new Set(selectedProducts);
                        if (c) next.add(product.id); else next.delete(product.id);
                        setSelectedProducts(next);
                      }}
                      data-testid={`checkbox-product-${product.id}`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{product.name}</div>
                      <div className="text-sm text-muted-foreground">
                        ${product.price} · {product.category}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {product.featured && <Badge variant="default" className="bg-[#C8A661] text-[#0A1628]">Featured</Badge>}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleFeaturedProduct.mutate({ productId: product.id, featured: !product.featured })}
                        data-testid={`button-feature-${product.id}`}
                      >
                        <Star className={`w-4 h-4 ${product.featured ? "fill-current" : ""}`} />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (confirm("Remove this product?")) {
                            deleteProductMutation.mutate({ productId: product.id });
                          }
                        }}
                        data-testid={`button-delete-${product.id}`}
                      >
                        <Ban className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
