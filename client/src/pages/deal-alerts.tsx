import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useSubscription } from "@/hooks/useSubscription";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { SiGoogle } from "react-icons/si";
import { Zap, Bell, Trash2, RefreshCw, MapPin, DollarSign, Crown, Lock, Plus, ExternalLink } from "lucide-react";

interface BuyBoxStats {
  total: number;
  unseen: number;
  active: number;
}

interface BuyBoxCriteria {
  name?: string;
  sourceTypes?: ("laundromat" | "equipment")[];
  states?: string[];
  cities?: string[];
  zips?: string[];
  minPrice?: number;
  maxPrice?: number;
  minCleanbiGrade?: "A" | "B" | "C" | "D";
  keywords?: string[];
}

interface BuyBox {
  id: number;
  email: string;
  alertType: string;
  criteria: BuyBoxCriteria;
  active: boolean;
  createdAt: string;
  stats?: BuyBoxStats;
}

interface DealMatch {
  id: number;
  buyBoxId: number;
  listingId: string;
  sourceTable: string;
  matchScore: number;
  matchReasons: string[];
  matchedAt: string;
  notifiedAt: string | null;
  dismissedAt: string | null;
  listing: {
    id: string;
    title: string | null;
    price: string | null;
    city: string | null;
    state: string | null;
    zipCode: string | null;
  } | null;
}

function ProGateCard() {
  return (
    <Card className="max-w-2xl mx-auto" data-testid="card-deal-alerts-paywall">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 p-3 rounded-full bg-amber-100 dark:bg-amber-950 w-fit">
          <Crown className="h-7 w-7 text-amber-600" />
        </div>
        <CardTitle className="text-2xl">Deal Alerts is a Pro feature</CardTitle>
        <CardDescription className="text-base mt-2">
          Save your buy box (location, price range, EBITDA, min CLEANBI grade) and we'll email you the moment a new listing matches.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="space-y-2 text-sm">
          <li className="flex gap-2"><span className="text-amber-600">✓</span> Same-day email when a marketplace or equipment listing matches</li>
          <li className="flex gap-2"><span className="text-amber-600">✓</span> Multiple buy boxes — different geographies, different price ceilings</li>
          <li className="flex gap-2"><span className="text-amber-600">✓</span> One-click "Score with CLEANBI" on every match</li>
          <li className="flex gap-2"><span className="text-amber-600">✓</span> Pause / resume any time. No double-emails on same listing.</li>
        </ul>
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Button asChild className="flex-1" size="lg" data-testid="button-upgrade-pro">
            <Link href="/pricing?utm_source=deal_alerts_paywall">Get Pro — 30-day money-back</Link>
          </Button>
          <Button asChild variant="outline" className="flex-1" size="lg">
            <Link href="/laundromat-listings">Browse marketplace</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function NewBuyBoxDialog({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [statesText, setStatesText] = useState("");
  const [zipsText, setZipsText] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [minGrade, setMinGrade] = useState<string>("");
  const [keywordsText, setKeywordsText] = useState("");

  const createMutation = useMutation({
    mutationFn: async () => {
      const criteria: BuyBoxCriteria = {};
      const states = statesText.split(",").map(s => s.trim().toUpperCase()).filter(s => s.length === 2);
      const zips = zipsText.split(",").map(s => s.trim()).filter(s => /^\d{3,5}/.test(s));
      const keywords = keywordsText.split(",").map(s => s.trim()).filter(Boolean);
      if (states.length) criteria.states = states;
      if (zips.length) criteria.zips = zips;
      if (keywords.length) criteria.keywords = keywords;
      if (maxPrice) criteria.maxPrice = parseInt(maxPrice, 10);
      if (minPrice) criteria.minPrice = parseInt(minPrice, 10);
      if (minGrade) criteria.minCleanbiGrade = minGrade as any;
      criteria.sourceTypes = ["laundromat"];

      if (!states.length && !zips.length) {
        throw new Error("Add at least one state code or ZIP so we know where to look.");
      }
      const res = await apiRequest("POST", "/api/deal-alerts/buy-boxes", { name, criteria });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Buy box created", description: "We'll email you when new listings match." });
      queryClient.invalidateQueries({ queryKey: ["/api/deal-alerts/buy-boxes"] });
      setOpen(false);
      setName(""); setStatesText(""); setZipsText(""); setMaxPrice(""); setMinPrice(""); setMinGrade(""); setKeywordsText("");
      onCreated();
    },
    onError: (err: any) => {
      toast({ title: "Could not create buy box", description: err?.message || "Try again", variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-new-buy-box" size="lg">
          <Plus className="h-4 w-4" /> New Buy Box
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Create a Buy Box</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="bb-name">Name</Label>
            <Input id="bb-name" placeholder="e.g. NYC Brooklyn under $400K" value={name} onChange={e => setName(e.target.value)} data-testid="input-buy-box-name" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="bb-states">States (2-letter, comma-sep)</Label>
              <Input id="bb-states" placeholder="NY, NJ, CT" value={statesText} onChange={e => setStatesText(e.target.value)} data-testid="input-buy-box-states" />
            </div>
            <div>
              <Label htmlFor="bb-zips">ZIPs (comma-sep)</Label>
              <Input id="bb-zips" placeholder="11201, 11215" value={zipsText} onChange={e => setZipsText(e.target.value)} data-testid="input-buy-box-zips" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="bb-min">Min price ($)</Label>
              <Input id="bb-min" type="number" placeholder="100000" value={minPrice} onChange={e => setMinPrice(e.target.value)} data-testid="input-buy-box-min-price" />
            </div>
            <div>
              <Label htmlFor="bb-max">Max price ($)</Label>
              <Input id="bb-max" type="number" placeholder="500000" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} data-testid="input-buy-box-max-price" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="bb-grade">Min CLEANBI grade</Label>
              <Select value={minGrade} onValueChange={setMinGrade}>
                <SelectTrigger id="bb-grade" data-testid="select-buy-box-grade"><SelectValue placeholder="Any" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="A">A only</SelectItem>
                  <SelectItem value="B">B or better</SelectItem>
                  <SelectItem value="C">C or better</SelectItem>
                  <SelectItem value="D">D or better</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="bb-kw">Keywords (comma-sep)</Label>
              <Input id="bb-kw" placeholder="absentee, real estate" value={keywordsText} onChange={e => setKeywordsText(e.target.value)} data-testid="input-buy-box-keywords" />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={() => createMutation.mutate()} disabled={!name || createMutation.isPending} data-testid="button-save-buy-box">
            {createMutation.isPending ? "Creating…" : "Create Buy Box"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function BuyBoxCard({ box, onChanged }: { box: BuyBox; onChanged: () => void }) {
  const { toast } = useToast();
  const [showMatches, setShowMatches] = useState(false);

  const toggleActive = useMutation({
    mutationFn: () => apiRequest("PATCH", `/api/deal-alerts/buy-boxes/${box.id}`, { active: !box.active }).then(r => r.json()),
    onSuccess: () => { onChanged(); },
  });

  const removeBox = useMutation({
    mutationFn: () => apiRequest("DELETE", `/api/deal-alerts/buy-boxes/${box.id}`).then(r => r.json()),
    onSuccess: () => { toast({ title: "Buy box deleted" }); onChanged(); },
  });

  const matchesQuery = useQuery<{ matches: DealMatch[] }>({
    queryKey: ["/api/deal-alerts/buy-boxes", box.id, "matches"],
    enabled: showMatches,
  });

  const dismissMatch = useMutation({
    mutationFn: (matchId: number) => apiRequest("POST", `/api/deal-alerts/matches/${matchId}/dismiss`).then(r => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deal-alerts/buy-boxes", box.id, "matches"] });
      onChanged();
    },
  });

  const c = box.criteria || {};
  const summaryBits: string[] = [];
  if (c.states?.length) summaryBits.push(c.states.join("/"));
  if (c.zips?.length) summaryBits.push(`ZIP ${c.zips.slice(0, 2).join("/")}${c.zips.length > 2 ? "+" : ""}`);
  if (c.maxPrice) summaryBits.push(`≤$${c.maxPrice.toLocaleString()}`);
  if (c.minPrice) summaryBits.push(`≥$${c.minPrice.toLocaleString()}`);
  if (c.minCleanbiGrade) summaryBits.push(`CLEANBI ≥${c.minCleanbiGrade}`);

  return (
    <Card data-testid={`card-buy-box-${box.id}`}>
      <CardHeader>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-base flex items-center gap-2">
              {c.name || `Buy Box #${box.id}`}
              {!box.active && <Badge variant="outline">Paused</Badge>}
              {box.stats && box.stats.active > 0 && (
                <Badge data-testid={`badge-matches-${box.id}`}>{box.stats.active} match{box.stats.active === 1 ? "" : "es"}</Badge>
              )}
            </CardTitle>
            <CardDescription className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs">
              {summaryBits.map((b, i) => <span key={i} className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{b}</span>)}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={box.active} onCheckedChange={() => toggleActive.mutate()} data-testid={`switch-active-${box.id}`} />
            <Button size="icon" variant="ghost" onClick={() => removeBox.mutate()} data-testid={`button-delete-${box.id}`}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Button variant="outline" size="sm" onClick={() => setShowMatches(s => !s)} data-testid={`button-toggle-matches-${box.id}`}>
          {showMatches ? "Hide matches" : `View matches${box.stats ? ` (${box.stats.active})` : ""}`}
        </Button>

        {showMatches && (
          <div className="mt-4 space-y-2">
            {matchesQuery.isLoading && <p className="text-sm text-muted-foreground">Loading matches…</p>}
            {matchesQuery.data?.matches.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No matches yet. We scan new listings every 4 hours — you'll be emailed the moment something fits.
              </p>
            )}
            {matchesQuery.data?.matches.filter(m => !m.dismissedAt).map(m => (
              <div key={m.id} className="border rounded-md p-3" data-testid={`row-match-${m.id}`}>
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium truncate">{m.listing?.title || "Listing removed"}</div>
                    <div className="text-xs text-muted-foreground">
                      {[m.listing?.city, m.listing?.state].filter(Boolean).join(", ")}
                      {m.listing?.price && ` · $${Number(m.listing.price).toLocaleString()}`}
                    </div>
                    {Array.isArray(m.matchReasons) && (
                      <div className="text-xs mt-1 text-muted-foreground">{m.matchReasons.slice(0, 3).join(" · ")}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">Match {m.matchScore}</Badge>
                    {m.listing && (
                      <Button asChild size="sm" variant="outline">
                        <Link href={m.sourceTable === "equipment_listings" ? `/equipment/${m.listingId}` : `/listing/${m.listingId}`}>
                          <ExternalLink className="h-3 w-3" /> View
                        </Link>
                      </Button>
                    )}
                    {m.listing?.address && (
                      <Button asChild size="sm" variant="ghost" className="text-[#C8A661] hover:text-[#C8A661]" data-testid={`button-score-match-${m.id}`}>
                        <Link href={`/cleanbi-explorer?address=${encodeURIComponent(m.listing.address)}`}>
                          <Zap className="h-3 w-3 mr-1" /> Score
                        </Link>
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => dismissMatch.mutate(m.id)} data-testid={`button-dismiss-${m.id}`}>Dismiss</Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function DealAlertsPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { isPro, isLoading: tierLoading } = useSubscription();
  const { toast } = useToast();

  const buyBoxesQuery = useQuery<{ buyBoxes: BuyBox[] }>({
    queryKey: ["/api/deal-alerts/buy-boxes"],
    enabled: isAuthenticated && isPro,
  });

  const scanNow = useMutation({
    mutationFn: () => apiRequest("POST", "/api/deal-alerts/scan-now").then(r => r.json()),
    onSuccess: () => toast({ title: "Scan queued", description: "We'll email you if any new matches turn up." }),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["/api/deal-alerts/buy-boxes"] });

  if (authLoading || tierLoading) {
    return <div className="container mx-auto py-12 px-4"><div className="h-32 animate-pulse bg-muted rounded-lg" /></div>;
  }

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto py-12 px-4 max-w-2xl text-center">
        <Lock className="h-10 w-10 mx-auto text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">Sign in to set up Deal Alerts</h1>
        <p className="text-muted-foreground mb-6">Save a buy box and we'll email you when matching listings hit the marketplace.</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto">
          <Button asChild size="lg" className="flex-1" data-testid="button-signin-google">
            <a href="/sign-in?redirect_url=%2Fdeal-alerts">
              <SiGoogle className="h-4 w-4 mr-2" /> Continue with Google
            </a>
          </Button>
          <Button asChild size="lg" variant="outline" className="flex-1" data-testid="button-signin-email">
            <Link href="/sign-in?redirect_url=%2Fdeal-alerts">Sign in</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-md bg-amber-100 dark:bg-amber-950">
            <Zap className="h-6 w-6 text-amber-600" />
          </div>
          <h1 className="text-3xl font-bold" data-testid="heading-deal-alerts">Deal Alerts</h1>
        </div>
        <p className="text-muted-foreground">
          Save your buy box. We scan every new marketplace and equipment listing every 4 hours and email you matches.
        </p>
      </div>

      {!isPro ? (
        <ProGateCard />
      ) : (
        <>
          <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
            <div className="text-sm text-muted-foreground flex items-center gap-2">
              <Bell className="h-4 w-4" />
              {buyBoxesQuery.data?.buyBoxes?.length || 0} buy box{buyBoxesQuery.data?.buyBoxes?.length === 1 ? "" : "es"} active
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => scanNow.mutate()} disabled={scanNow.isPending} data-testid="button-scan-now">
                <RefreshCw className={`h-4 w-4 ${scanNow.isPending ? "animate-spin" : ""}`} /> Scan now
              </Button>
              <NewBuyBoxDialog onCreated={refresh} />
            </div>
          </div>

          {buyBoxesQuery.isLoading && (
            <div className="space-y-3">
              <div className="h-32 animate-pulse bg-muted rounded-lg" />
              <div className="h-32 animate-pulse bg-muted rounded-lg" />
            </div>
          )}

          {buyBoxesQuery.data?.buyBoxes?.length === 0 && (
            <Card>
              <CardContent className="text-center py-12">
                <Zap className="h-10 w-10 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No buy boxes yet</h3>
                <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                  Create your first buy box — pick a state or ZIP, set a max price, and we'll email you the moment new listings match.
                </p>
                <NewBuyBoxDialog onCreated={refresh} />
              </CardContent>
            </Card>
          )}

          <div className="space-y-3">
            {buyBoxesQuery.data?.buyBoxes?.map(box => (
              <BuyBoxCard key={box.id} box={box} onChanged={refresh} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
