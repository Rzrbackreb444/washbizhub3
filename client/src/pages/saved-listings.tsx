import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { SEO } from "@/components/SEO";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { SavedItem } from "@shared/schema";
import { NextStepPrompt } from "@/components/NextStepPrompt";
import {
  Heart,
  Pin,
  Trash2,
  StickyNote,
  BarChart3,
  MessageSquare,
  ExternalLink,
  MapPin,
  DollarSign,
  Bookmark,
  GitCompareArrows,
  X,
  Check,
  Loader2,
} from "lucide-react";

function formatPrice(price: string | number | null | undefined): string {
  if (!price) return "Contact for Price";
  const num = typeof price === "string" ? parseFloat(price) : price;
  if (isNaN(num)) return "Contact for Price";
  if (num >= 1000000) return `$${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `$${Math.round(num / 1000)}K`;
  return `$${num.toLocaleString()}`;
}

function getTierBadge(tier: string | null | undefined): { label: string; className: string } | null {
  if (tier === "diamond") {
    return { label: "Diamond VIP", className: "bg-gradient-to-r from-purple-600 to-blue-500 text-white border-0" };
  }
  if (tier === "showcase") {
    return { label: "Showcase", className: "bg-[#C8A661] text-[#001F3F] border-0" };
  }
  return null;
}

function formatDate(dateStr: string | Date | null | undefined): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function SavedListings() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [notesText, setNotesText] = useState("");

  const { data: savedItems = [], isLoading, isError } = useQuery<SavedItem[]>({
    queryKey: ["/api/profile/saved", { type: "listing,external_analysis" }],
    queryFn: async () => {
      const [listingsRes, externalRes] = await Promise.all([
        fetch("/api/profile/saved?type=listing", { credentials: "include" }),
        fetch("/api/profile/saved?type=external_analysis", { credentials: "include" }),
      ]);
      const listingsData = listingsRes.ok ? await listingsRes.json() : [];
      const externalData = externalRes.ok ? await externalRes.json() : [];
      return [...listingsData, ...externalData];
    },
    enabled: !!user,
  });

  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/profile/saved/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/profile/saved"] });
      toast({ title: "Removed from saved listings" });
    },
  });

  const pinMutation = useMutation({
    mutationFn: async ({ id, pinned }: { id: string; pinned: boolean }) => {
      await apiRequest("PATCH", `/api/profile/saved/${id}`, { pinned });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/profile/saved"] });
    },
  });

  const notesMutation = useMutation({
    mutationFn: async ({ id, notes }: { id: string; notes: string }) => {
      await apiRequest("PATCH", `/api/profile/saved/${id}`, { notes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/profile/saved"] });
      setEditingNotesId(null);
      toast({ title: "Notes saved" });
    },
  });

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        if (next.size < 3) {
          next.add(id);
        } else {
          toast({ title: "You can compare up to 3 listings at a time", variant: "destructive" });
        }
      }
      return next;
    });
  };

  const handleCompare = () => {
    if (selectedIds.size < 2) {
      toast({ title: "Select at least 2 listings to compare", variant: "destructive" });
      return;
    }
    const itemIds = Array.from(selectedIds)
      .map((savedId) => {
        const item = savedItems.find((s) => s.id === savedId);
        return item?.itemId;
      })
      .filter(Boolean);
    const externalIds = Array.from(selectedIds)
      .map((savedId) => {
        const item = savedItems.find((s) => s.id === savedId);
        return item?.itemType === "external_analysis" ? item.itemId : null;
      })
      .filter(Boolean);
    const params = new URLSearchParams();
    params.set("ids", itemIds.join(","));
    if (externalIds.length > 0) {
      params.set("externalIds", externalIds.join(","));
    }
    navigate(`/compare-listings?${params.toString()}`);
  };

  const startEditNotes = (item: SavedItem) => {
    setEditingNotesId(item.id);
    setNotesText(item.notes || "");
  };

  const saveNotes = () => {
    if (!editingNotesId) return;
    notesMutation.mutate({ id: editingNotesId, notes: notesText });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md w-full mx-4">
          <CardContent className="pt-6 text-center">
            <Bookmark className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2" data-testid="text-saved-error">Unable to load saved listings</h2>
            <p className="text-muted-foreground mb-6">Check your connection and try again.</p>
            <Button variant="outline" onClick={() => window.location.reload()} data-testid="button-saved-retry">Retry</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md w-full mx-4">
          <CardContent className="pt-6 text-center">
            <Bookmark className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2" data-testid="text-login-prompt">Sign in to view saved listings</h2>
            <p className="text-muted-foreground mb-6">
              Save listings from the marketplace to compare and track them here.
            </p>
            <Link href="/marketplace">
              <Button data-testid="button-browse-listings">Browse Listings</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
      <SEO
        title="Saved Listings — WashBizHub"
        description="View and manage your saved laundromat listings. Compare, analyze, and track listings you're interested in."
        canonicalUrl="/saved-listings"
      />
      <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex items-center justify-between gap-4 flex-wrap mb-8">
            <div>
              <h1 className="text-3xl font-bold" data-testid="text-saved-listings-title">
                Saved Listings
              </h1>
              <p className="text-muted-foreground mt-1" data-testid="text-saved-count">
                {savedItems.length} saved listing{savedItems.length !== 1 ? "s" : ""}
              </p>
            </div>
            {selectedIds.size >= 2 && (
              <Button
                onClick={handleCompare}
                className="bg-[#d4af37] hover:bg-[#c49f2f] text-black font-semibold"
                data-testid="button-compare-selected"
              >
                <GitCompareArrows className="h-4 w-4 mr-2" />
                Compare Selected ({selectedIds.size})
              </Button>
            )}
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-1/2 mt-2" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-20 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : savedItems.length === 0 ? (
            <Card className="max-w-lg mx-auto">
              <CardContent className="pt-8 pb-8 text-center">
                <Heart className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
                <h2 className="text-xl font-semibold mb-2" data-testid="text-empty-state">
                  No saved listings yet
                </h2>
                <p className="text-muted-foreground mb-6">
                  Save listings from the marketplace to compare and track them here.
                </p>
                <Link href="/marketplace">
                  <Button data-testid="button-browse-marketplace">Browse Marketplace</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {savedItems.map((item) => {
                const data = item.itemData as Record<string, any> | null;
                const isExternal = item.itemType === "external_analysis";
                const price = isExternal
                  ? data?.listing?.askingPrice
                  : data?.price || data?.priceInUSD || data?.priceOriginal;
                const city = isExternal
                  ? data?.listing?.city
                  : data?.city || data?.location;
                const state = isExternal
                  ? data?.listing?.state
                  : data?.state || data?.region;
                const tier = isExternal ? null : data?.tier;
                const tierBadge = getTierBadge(tier);
                const externalGrade = isExternal ? data?.assessment?.grade : null;
                const externalScore = isExternal ? data?.assessment?.score : null;
                const externalGradeColor = isExternal ? data?.assessment?.gradeColor : null;
                const isSelected = selectedIds.has(item.id);

                return (
                  <Card
                    key={item.id}
                    className={`relative transition-colors ${isSelected ? "ring-2 ring-[#d4af37]" : ""}`}
                    data-testid={`card-saved-listing-${item.id}`}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleSelect(item.id)}
                            data-testid={`checkbox-compare-${item.id}`}
                          />
                          <div className="min-w-0 flex-1">
                            <CardTitle className="text-base leading-tight truncate" data-testid={`text-listing-title-${item.id}`}>
                              {item.title}
                            </CardTitle>
                          </div>
                        </div>
                        {item.pinned && (
                          <Pin className="h-4 w-4 text-[#d4af37] shrink-0 fill-current" />
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap mt-1 ml-10">
                        {isExternal && (
                          <Badge
                            className="border-0 text-white"
                            style={{ backgroundColor: externalGradeColor || "#C8A661" }}
                            data-testid={`badge-grade-${item.id}`}
                          >
                            {externalGrade || "NW"} {externalScore != null ? `(${externalScore})` : ""}
                          </Badge>
                        )}
                        {tierBadge && (
                          <Badge className={tierBadge.className} data-testid={`badge-tier-${item.id}`}>
                            {tierBadge.label}
                          </Badge>
                        )}
                        {price && (
                          <span className="text-sm font-semibold text-foreground" data-testid={`text-price-${item.id}`}>
                            <DollarSign className="h-3 w-3 inline -mt-0.5" />
                            {formatPrice(price)}
                          </span>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {(city || state) && (
                        <div className="flex items-center gap-1 text-sm text-muted-foreground" data-testid={`text-location-${item.id}`}>
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{[city, state].filter(Boolean).join(", ")}</span>
                        </div>
                      )}

                      <div className="text-xs text-muted-foreground" data-testid={`text-saved-date-${item.id}`}>
                        Saved {formatDate(item.createdAt)}
                      </div>

                      {editingNotesId === item.id ? (
                        <div className="space-y-2">
                          <Textarea
                            value={notesText}
                            onChange={(e) => setNotesText(e.target.value)}
                            placeholder="Add your notes..."
                            className="text-sm resize-none"
                            rows={3}
                            data-testid={`textarea-notes-${item.id}`}
                          />
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              onClick={saveNotes}
                              disabled={notesMutation.isPending}
                              data-testid={`button-save-notes-${item.id}`}
                            >
                              {notesMutation.isPending ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Check className="h-3 w-3" />
                              )}
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setEditingNotesId(null)}
                              data-testid={`button-cancel-notes-${item.id}`}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      ) : item.notes ? (
                        <button
                          onClick={() => startEditNotes(item)}
                          className="text-sm text-muted-foreground italic text-left w-full truncate"
                          data-testid={`text-notes-${item.id}`}
                        >
                          {item.notes}
                        </button>
                      ) : null}

                      <div className="flex items-center gap-1 flex-wrap pt-1 border-t">
                        {isExternal ? (
                          <Link href="/analyze-listing">
                            <Button size="sm" variant="ghost" data-testid={`button-view-${item.id}`}>
                              <ExternalLink className="h-3.5 w-3.5 mr-1" />
                              Analyze
                            </Button>
                          </Link>
                        ) : (
                          <Link href={`/listing/${item.itemId}`}>
                            <Button size="sm" variant="ghost" data-testid={`button-view-${item.id}`}>
                              <ExternalLink className="h-3.5 w-3.5 mr-1" />
                              View
                            </Button>
                          </Link>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => startEditNotes(item)}
                          data-testid={`button-notes-${item.id}`}
                        >
                          <StickyNote className="h-3.5 w-3.5 mr-1" />
                          Notes
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => pinMutation.mutate({ id: item.id, pinned: !item.pinned })}
                          className={item.pinned ? "text-[#d4af37]" : ""}
                          data-testid={`button-pin-${item.id}`}
                        >
                          <Pin className={`h-3.5 w-3.5 mr-1 ${item.pinned ? "fill-current" : ""}`} />
                          {item.pinned ? "Unpin" : "Pin"}
                        </Button>
                        <Link href={`/cleanbi-explorer?address=${encodeURIComponent(city || "")}`}>
                          <Button size="sm" variant="ghost" data-testid={`button-cleanbi-${item.id}`}>
                            <BarChart3 className="h-3.5 w-3.5 mr-1" />
                            CLEANBI
                          </Button>
                        </Link>
                        <Link href={`/washbizhub-consulting?listingId=${item.itemId}`}>
                          <Button size="sm" variant="ghost" data-testid={`button-council-${item.id}`}>
                            <MessageSquare className="h-3.5 w-3.5 mr-1" />
                            Council
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          onClick={() => removeMutation.mutate(item.id)}
                          disabled={removeMutation.isPending}
                          data-testid={`button-remove-${item.id}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
          {savedItems.length > 0 && selectedIds.size >= 2 && (
            <div className="mt-8">
              <NextStepPrompt context="after-compare" title="After Comparing" />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
