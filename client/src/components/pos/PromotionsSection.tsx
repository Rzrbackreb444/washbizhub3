import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  AlertTriangle,
  Calendar,
  Check,
  Clock,
  Copy,
  DollarSign,
  Edit,
  Gift,
  Percent,
  Plus,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp,
  Users,
} from "lucide-react";

interface PromotionsSectionProps {
  orders: any[];
  customers: any[];
  promoCodes: any[];
}

export function PromotionsSection({ orders, customers, promoCodes }: PromotionsSectionProps) {
  return (
          <div className="space-y-6" data-testid="promotions-section">
            {/* Header */}
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-bold text-foreground">Promotions & Loyalty</h2>
                <Badge variant="outline" className="border-[#C8A661]/40 text-[#C8A661]">Drive Revenue</Badge>
              </div>
              <div className="flex items-center gap-3">
                <Button variant="outline" onClick={() => setNewPromoOpen(true)} data-testid="button-create-promo">
                  <Plus className="w-4 h-4 mr-1" />Create Promo
                </Button>
                <Button className="bg-[#C8A661] text-[#09152B]" data-testid="button-ai-promo"
                  onClick={() => {
                    setServiceGuyMessage("Suggest 5 creative promotion ideas for my laundromat to increase Wash & Fold orders during mid-week slow periods. Include discount structures and marketing taglines.");
                    setServiceGuyOpen(true);
                  }}>
                  <Bot className="w-4 h-4 mr-1" />AI Growth Strategy
                </Button>
              </div>
            </div>

            {/* Promo Analytics Summary */}
            {(() => {
              const analytics = promoCodesData?.analytics;
              return (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card className="bg-card border"><CardContent className="p-4 flex items-center justify-between">
                    <div><p className="text-xs text-muted-foreground uppercase">Active Codes</p>
                      <p className="text-3xl font-black text-[#C8A661]">{promoCodesLoading ? "—" : analytics?.activeCodes || 0}</p></div>
                    <div className="w-10 h-10 rounded-full bg-[#C8A661]/20 flex items-center justify-center"><Tag className="w-5 h-5 text-[#C8A661]" /></div>
                  </CardContent></Card>
                  <Card className="bg-card border"><CardContent className="p-4 flex items-center justify-between">
                    <div><p className="text-xs text-muted-foreground uppercase">Total Redemptions</p>
                      <p className="text-3xl font-black text-blue-400">{promoCodesLoading ? "—" : analytics?.totalRedemptions || 0}</p></div>
                    <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center"><CheckCircle2 className="w-5 h-5 text-blue-400" /></div>
                  </CardContent></Card>
                  <Card className="bg-card border"><CardContent className="p-4 flex items-center justify-between">
                    <div><p className="text-xs text-muted-foreground uppercase">Revenue Driven</p>
                      <p className="text-3xl font-black text-green-400">{promoCodesLoading ? "—" : `$${((analytics?.totalDiscountGiven || 0) * 5).toLocaleString()}`}</p></div>
                    <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center"><TrendingUp className="w-5 h-5 text-green-400" /></div>
                  </CardContent></Card>
                  <Card className="bg-card border"><CardContent className="p-4 flex items-center justify-between">
                    <div><p className="text-xs text-muted-foreground uppercase">Avg. Discount</p>
                      <p className="text-3xl font-black text-purple-400">{promoCodesLoading ? "—" : "15%"}</p></div>
                    <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center"><Percent className="w-5 h-5 text-purple-400" /></div>
                  </CardContent></Card>
                </div>
              );
            })()}

            {/* Filters & Search */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input 
                  placeholder="Search by code or description..." 
                  className="pl-9 bg-background border text-foreground"
                  value={promoSearchQuery}
                  onChange={(e) => setPromoSearchQuery(e.target.value)}
                  data-testid="input-promo-search"
                />
              </div>
              <div className="flex gap-2">
                {(["all", "active", "expired"] as const).map(tab => (
                  <Button
                    key={tab}
                    variant={promoStatusFilter === tab ? "default" : "outline"}
                    size="sm"
                    className={promoStatusFilter === tab ? "bg-[#C8A661] text-[#09152B]" : ""}
                    onClick={() => setPromoStatusFilter(tab)}
                    data-testid={`tab-promo-${tab}`}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </Button>
                ))}
              </div>
            </div>

            {/* Promo Codes List */}
            <Card className="bg-card border">
              <CardHeader className="pb-2">
                <CardTitle className="text-foreground text-lg flex items-center gap-2">
                  <Tag className="w-4 h-4 text-[#C8A661]" />
                  Manage Promo Codes
                </CardTitle>
              </CardHeader>
              <CardContent>
                {promoCodesLoading ? (
                  <div className="space-y-3">{[1,2,3].map(i => (
                    <div key={i} className="flex items-center justify-between p-3 bg-background rounded-lg animate-pulse h-16" />
                  ))}</div>
                ) : (() => {
                  const codes = promoCodesData?.promoCodes || [];
                  const filtered = codes.filter(p => {
                    const matchesSearch = p.code.toLowerCase().includes(promoSearchQuery.toLowerCase()) || 
                                         p.description?.toLowerCase().includes(promoSearchQuery.toLowerCase());
                    const now = new Date();
                    const isExpired = p.expiresAt && new Date(p.expiresAt) < now;
                    const matchesStatus = promoStatusFilter === "all" || 
                                         (promoStatusFilter === "active" && p.isActive && !isExpired) ||
                                         (promoStatusFilter === "expired" && isExpired);
                    return matchesSearch && matchesStatus;
                  });

                  if (filtered.length === 0) return (
                    <div className="text-center py-10 text-muted-foreground">
                      <Tag className="w-10 h-10 mx-auto mb-3 opacity-30" />
                      <p className="font-medium">No promo codes found</p>
                      <Button variant="link" onClick={() => setNewPromoOpen(true)} className="text-[#C8A661]">Create your first promotion</Button>
                    </div>
                  );

                  return (
                    <div className="space-y-3">
                      {filtered.map((promo) => (
                        <div key={promo.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-background rounded-lg border border-border/50 gap-4" data-testid={`row-promo-${promo.id}`}>
                          <div className="flex items-center gap-4 min-w-0">
                            <div className="w-12 h-12 rounded-lg bg-[#0A1628] flex items-center justify-center flex-shrink-0 border border-[#C8A661]/20">
                              <span className="text-[#C8A661] font-bold">{promo.discountType === 'percent' ? '%' : '$'}</span>
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="font-bold text-foreground text-lg tracking-tight">{promo.code}</p>
                                <Badge variant={promo.isActive ? "default" : "secondary"} className={promo.isActive ? "bg-emerald-500/20 text-emerald-400 border-0" : ""}>
                                  {promo.isActive ? "Active" : "Disabled"}
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground truncate">{promo.description || "No description"}</p>
                              <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {promo.currentRedemptions} redemptions</span>
                                {promo.expiresAt && <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Exp: {new Date(promo.expiresAt).toLocaleDateString()}</span>}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                            <div className="text-right mr-2">
                              <p className="text-sm font-bold text-foreground">{promo.discountType === 'percent' ? `${promo.discountAmount}% OFF` : `$${promo.discountAmount} OFF`}</p>
                              <p className="text-xs text-muted-foreground uppercase">Discount Value</p>
                            </div>
                            <Button variant="outline" size="sm" className="h-8" data-testid={`button-edit-promo-${promo.id}`}>Edit</Button>
                            <Button 
                              size="sm" 
                              variant="ghost" 
                              className="h-8 text-red-400 hover:text-red-300 hover:bg-red-400/10"
                              data-testid={`button-delete-promo-${promo.id}`}
                             aria-label="Close">
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </CardContent>
            </Card>

            {/* Promo Ideas Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-gradient-to-br from-[#0A1628] to-[#09152B] border-[#C8A661]/30">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-[#C8A661]" />
                    Mid-Week Special Builder
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-white/70">Mid-week (Tue-Thu) typically has 40% lower volume. AI can help you structure a "Slow Day" promotion to level your labor utilization.</p>
                  <Button className="w-full bg-[#C8A661] text-[#09152B] font-bold"
                    onClick={() => {
                      setServiceGuyMessage("Design a mid-week subscription-based promotion for my recurring Wash & Fold customers. I want to offer a discount for orders placed on Tuesdays or Wednesdays to help balance my weekly workload.");
                      setServiceGuyOpen(true);
                    }}>
                    Generate Mid-Week Strategy
                  </Button>
                </CardContent>
              </Card>

              <Card className="bg-card border border-dashed border-muted-foreground/30">
                <CardHeader>
                  <CardTitle className="text-foreground flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#C8A661]" />
                    Customer Referral Program
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-center py-6">
                  <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-2">
                    <Plus className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">Automatically reward customers for referring friends. Set up your referral rules to drive organic growth.</p>
                  <Button variant="outline" className="w-full" disabled>In Development</Button>
                </CardContent>
              </Card>
            </div>
          </div>
  );
}
