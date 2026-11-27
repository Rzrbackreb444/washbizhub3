import { useState, useCallback, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Users, Search, Shield, Crown, ChevronLeft, ChevronRight,
  MoreHorizontal, ExternalLink, RefreshCw, ArrowUpDown,
  UserCheck, Briefcase, Building2, ArrowUp, ArrowDown,
  Copy, Mail, Check, Activity, Clock, Coins, CalendarPlus, Zap
} from "lucide-react";

function formatRelativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  const diffSec = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (diffSec < 60) return "just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 86400 * 7) return `${Math.floor(diffSec / 86400)}d ago`;
  if (diffSec < 86400 * 30) return `${Math.floor(diffSec / (86400 * 7))}w ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

interface AdminUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
  profileImageUrl: string | null;
  isPro: boolean;
  isAdmin: boolean;
  subscriptionTier: string | null;
  subscriptionStatus: string | null;
  trialEndDate: string | null;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  role: string | null;
  companyName: string | null;
  numberOfLocations: number | null;
  referralCode: string | null;
  referredBy: string | null;
  createdAt: string;
  aiMessagesUsed: number | null;
  lastActivityAt: string | null;
  lastActivityType: string | null;
  activityCount30d: number;
}

interface UsersResponse {
  users: AdminUser[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

interface StatsSummary {
  total: number;
  free: number;
  pro: number;
  business: number;
  enterprise: number;
  newThisMonth: number;
}

const TIER_OPTIONS = [
  { value: "all", label: "All Tiers" },
  { value: "free", label: "Free" },
  { value: "trialing", label: "Trialing" },
  { value: "pro", label: "Pro" },
  { value: "business", label: "Business" },
  { value: "enterprise", label: "Enterprise" },
];

const TIER_BADGE: Record<string, { label: string; className: string }> = {
  free:       { label: "Free",       className: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-0" },
  trialing:   { label: "Trial",      className: "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-0" },
  pro:        { label: "Pro",        className: "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-0" },
  business:   { label: "Business",   className: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-0" },
  enterprise: { label: "Enterprise", className: "bg-[#C8A661]/15 text-[#C8A661] border-0" },
};

function TierBadge({
  tier,
  status,
  trialEndDate,
}: {
  tier: string | null;
  status?: string | null;
  trialEndDate?: string | null;
}) {
  // Treat anyone with status='trialing' OR a future trial_end_date as a trial,
  // regardless of which paid tier ID is on the row.
  const inTrial =
    status === "trialing" ||
    (trialEndDate && new Date(trialEndDate).getTime() > Date.now());

  if (inTrial) {
    const cfg = TIER_BADGE.trialing;
    let suffix = "";
    if (trialEndDate) {
      const days = Math.ceil(
        (new Date(trialEndDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
      );
      if (days > 0) suffix = ` · ${days}d left`;
    }
    return (
      <Badge className={`text-xs font-medium ${cfg.className}`} title={trialEndDate ? `Trial ends ${new Date(trialEndDate).toLocaleDateString()}` : undefined}>
        {cfg.label}{suffix}
      </Badge>
    );
  }

  const t = (tier || "free").toLowerCase();
  const cfg = TIER_BADGE[t] || TIER_BADGE.free;
  return <Badge className={`text-xs font-medium ${cfg.className}`}>{cfg.label}</Badge>;
}

function useDebounce<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <button onClick={copy} className="ml-1 text-muted-foreground hover:text-foreground transition-colors" title="Copy">
      {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
    </button>
  );
}

function SortHeader({
  label, field, sortBy, sortDir, onSort,
}: {
  label: string; field: string; sortBy: string; sortDir: string;
  onSort: (f: string) => void;
}) {
  const active = sortBy === field;
  return (
    <button
      className={`flex items-center gap-1 text-xs font-medium uppercase tracking-wide group transition-colors ${active ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
      onClick={() => onSort(field)}
    >
      {label}
      {active
        ? sortDir === "asc" ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
        : <ArrowUpDown className="w-3 h-3 opacity-40 group-hover:opacity-70" />}
    </button>
  );
}

function UserDetailDialog({ user, open, onClose, onUpdate }: {
  user: AdminUser | null;
  open: boolean;
  onClose: () => void;
  onUpdate: (id: string, data: Partial<AdminUser>) => void;
}) {
  const { toast } = useToast();
  const [localTier, setLocalTier] = useState(user?.subscriptionTier || "free");
  const [localAdmin, setLocalAdmin] = useState(user?.isAdmin ?? false);

  useEffect(() => {
    if (user) {
      setLocalTier(user.subscriptionTier || "free");
      setLocalAdmin(user.isAdmin);
    }
  }, [user]);

  const updateMutation = useMutation({
    mutationFn: async (data: Record<string, any>) =>
      (await apiRequest("PATCH", `/api/admin/users/${user?.id}`, data)).json(),
    onSuccess: (updated) => {
      onUpdate(user!.id, updated);
      toast({ title: "User updated" });
    },
    onError: () => toast({ title: "Update failed", variant: "destructive" }),
  });

  if (!user) return null;

  const displayName = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email || user.id;
  const initials = ((user.firstName?.[0] || "") + (user.lastName?.[0] || "")).toUpperCase() || (user.email?.[0] || "?").toUpperCase();

  return (
    <Dialog open={open} onOpenChange={o => { if (!o) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>User Details</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          {/* Identity */}
          <div className="flex items-center gap-4">
            <Avatar className="h-14 w-14 border">
              <AvatarImage src={user.profileImageUrl || undefined} />
              <AvatarFallback className="text-lg font-bold bg-[#0A1628] text-[#C8A661]">{initials}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-bold text-lg">{displayName}</p>
              {user.username && <p className="text-sm text-muted-foreground">@{user.username}</p>}
              <div className="flex items-center gap-2 mt-1">
                <TierBadge tier={user.subscriptionTier} status={user.subscriptionStatus} trialEndDate={user.trialEndDate} />
                {user.isAdmin && (
                  <Badge className="bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 border-0 text-xs">Admin</Badge>
                )}
              </div>
            </div>
          </div>

          {/* Info Grid */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">Email</p>
              <div className="flex items-center">
                <span className="font-medium truncate">{user.email || "—"}</span>
                {user.email && <CopyButton text={user.email} />}
              </div>
            </div>
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">Role</p>
              <p className="font-medium">{user.role || "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">Company</p>
              <p className="font-medium">{user.companyName || "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">Locations</p>
              <p className="font-medium">{user.numberOfLocations ?? 1}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">Joined</p>
              <p className="font-medium">{new Date(user.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">AI Messages Used</p>
              <p className="font-medium">{user.aiMessagesUsed ?? 0}</p>
            </div>
            {user.referralCode && (
              <div>
                <p className="text-muted-foreground text-xs mb-0.5">Referral Code</p>
                <div className="flex items-center">
                  <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono">{user.referralCode}</code>
                  <CopyButton text={user.referralCode} />
                </div>
              </div>
            )}
            {user.referredBy && (
              <div>
                <p className="text-muted-foreground text-xs mb-0.5">Referred By</p>
                <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono">{user.referredBy}</code>
              </div>
            )}
          </div>

          {/* Stripe IDs */}
          {(user.stripeCustomerId || user.stripeSubscriptionId) && (
            <div className="rounded-lg bg-muted/50 p-3 space-y-2 text-sm">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Stripe</p>
              {user.stripeCustomerId && (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Customer ID</p>
                    <div className="flex items-center gap-1">
                      <code className="text-xs font-mono">{user.stripeCustomerId}</code>
                      <CopyButton text={user.stripeCustomerId} />
                    </div>
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <a href={`https://dashboard.stripe.com/customers/${user.stripeCustomerId}`} target="_blank" rel="noreferrer">
                      <ExternalLink className="w-3 h-3 mr-1" />Stripe
                    </a>
                  </Button>
                </div>
              )}
              {user.stripeSubscriptionId && (
                <div>
                  <p className="text-xs text-muted-foreground">Subscription ID</p>
                  <div className="flex items-center gap-1">
                    <code className="text-xs font-mono">{user.stripeSubscriptionId}</code>
                    <CopyButton text={user.stripeSubscriptionId} />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Controls */}
          <div className="border-t pt-4 space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Edit Access</p>
            <div className="flex gap-3 flex-wrap">
              <div className="flex-1 min-w-[160px]">
                <p className="text-xs text-muted-foreground mb-1.5">Subscription Tier</p>
                <Select value={localTier} onValueChange={setLocalTier}>
                  <SelectTrigger className="h-9" data-testid="select-user-tier">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIER_OPTIONS.filter(t => t.value !== "all").map(t => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col">
                <p className="text-xs text-muted-foreground mb-1.5">Admin</p>
                <Button
                  variant={localAdmin ? "default" : "outline"}
                  size="sm"
                  className={localAdmin ? "bg-red-600 hover:bg-red-600 text-white" : ""}
                  onClick={() => setLocalAdmin(a => !a)}
                  data-testid="button-toggle-admin-dialog"
                >
                  <Shield className="w-3.5 h-3.5 mr-1.5" />
                  {localAdmin ? "Admin ON" : "Admin OFF"}
                </Button>
              </div>
            </div>
            <Button
              className="w-full bg-[#0A1628] text-[#C8A661] hover:bg-[#0A1628]/90"
              disabled={updateMutation.isPending}
              onClick={() => updateMutation.mutate({ subscriptionTier: localTier, isAdmin: localAdmin })}
              data-testid="button-save-user-changes"
            >
              {updateMutation.isPending ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
              Save Changes
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminUsers() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortDir, setSortDir] = useState("desc");
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [quickActionUser, setQuickActionUser] = useState<AdminUser | null>(null);

  const debouncedSearch = useDebounce(search, 350);

  // Reset page on filter change
  useEffect(() => { setPage(1); }, [debouncedSearch, tierFilter]);

  const params = new URLSearchParams({
    page: String(page),
    limit: "25",
    sortBy,
    sortDir,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(tierFilter !== "all" ? { tier: tierFilter } : {}),
  });

  const { data, isLoading, refetch } = useQuery<UsersResponse>({
    queryKey: ["/api/admin/users", page, debouncedSearch, tierFilter, sortBy, sortDir],
    queryFn: () => fetch(`/api/admin/users?${params}`, { credentials: "include" }).then(r => r.json()),
  });

  const { data: stats } = useQuery<StatsSummary>({
    queryKey: ["/api/admin/users/stats/summary"],
    queryFn: () => fetch("/api/admin/users/stats/summary", { credentials: "include" }).then(r => r.json()),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...body }: { id: string } & Record<string, any>) =>
      (await apiRequest("PATCH", `/api/admin/users/${id}`, body)).json(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users/stats/summary"] });
      toast({ title: "User updated" });
    },
    onError: () => toast({ title: "Update failed", variant: "destructive" }),
  });

  const handleSort = useCallback((field: string) => {
    if (sortBy === field) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortBy(field); setSortDir("desc"); }
  }, [sortBy]);

  const handleDetailUpdate = (id: string, updated: Partial<AdminUser>) => {
    queryClient.setQueryData(
      ["/api/admin/users", page, debouncedSearch, tierFilter, sortBy, sortDir],
      (old: UsersResponse | undefined) => old
        ? { ...old, users: old.users.map(u => u.id === id ? { ...u, ...updated } : u) }
        : old
    );
    queryClient.invalidateQueries({ queryKey: ["/api/admin/users/stats/summary"] });
    setSelectedUser(prev => prev?.id === id ? { ...prev, ...updated } as AdminUser : prev);
  };

  const userList = data?.users ?? [];
  const total = data?.total ?? 0;
  const pages = data?.pages ?? 1;

  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-foreground">User Management</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {total > 0 ? `${total.toLocaleString()} users total` : "Manage user accounts and subscriptions"}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            data-testid="button-refresh-users"
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Refresh
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: "Total Users", value: stats?.total, icon: Users, color: "text-foreground" },
            { label: "Free", value: stats?.free, icon: UserCheck, color: "text-muted-foreground" },
            { label: "Pro", value: stats?.pro, icon: Crown, color: "text-purple-500" },
            { label: "Business", value: stats?.business, icon: Briefcase, color: "text-blue-500" },
            { label: "Enterprise", value: stats?.enterprise, icon: Building2, color: "text-[#C8A661]" },
            { label: "New This Month", value: stats?.newThisMonth, icon: Users, color: "text-green-500" },
          ].map(({ label, value, icon: Icon, color }) => (
            <Card key={label}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <Icon className={`w-3.5 h-3.5 ${color}`} />
                </div>
                <p className={`text-2xl font-bold ${color}`}>
                  {value === undefined ? <span className="opacity-30">—</span> : value.toLocaleString()}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, email, username…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
              data-testid="input-user-search"
            />
          </div>
          <Select value={tierFilter} onValueChange={setTierFilter}>
            <SelectTrigger className="w-36" data-testid="select-tier-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TIER_OPTIONS.map(t => (
                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="py-16 text-center text-muted-foreground">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-3 opacity-50" />
                <p className="text-sm">Loading users…</p>
              </div>
            ) : userList.length === 0 ? (
              <div className="py-16 text-center text-muted-foreground">
                <Users className="w-8 h-8 mx-auto mb-3 opacity-20" />
                <p className="text-sm">No users found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b hover:bg-transparent">
                      <TableHead className="pl-5 w-64">
                        <SortHeader label="User" field="firstName" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
                      </TableHead>
                      <TableHead>
                        <SortHeader label="Email" field="email" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
                      </TableHead>
                      <TableHead>
                        <SortHeader label="Tier" field="subscriptionTier" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
                      </TableHead>
                      <TableHead className="hidden sm:table-cell">Role</TableHead>
                      <TableHead className="hidden md:table-cell">Activity (30d)</TableHead>
                      <TableHead className="hidden lg:table-cell">Last Seen</TableHead>
                      <TableHead className="hidden lg:table-cell">
                        <SortHeader label="Joined" field="createdAt" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
                      </TableHead>
                      <TableHead className="w-10" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {userList.map((u) => {
                      const displayName = [u.firstName, u.lastName].filter(Boolean).join(" ") || u.email || u.id;
                      const initials = ((u.firstName?.[0] || "") + (u.lastName?.[0] || "")).toUpperCase() || (u.email?.[0] || "?").toUpperCase();
                      return (
                        <TableRow
                          key={u.id}
                          className="cursor-pointer hover:bg-muted/40 transition-colors"
                          onClick={() => setSelectedUser(u)}
                          data-testid={`row-user-${u.id}`}
                        >
                          <TableCell className="pl-5">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-8 w-8 border shrink-0">
                                <AvatarImage src={u.profileImageUrl || undefined} />
                                <AvatarFallback className="text-xs font-bold bg-[#0A1628]/10 text-[#0A1628] dark:bg-[#C8A661]/10 dark:text-[#C8A661]">
                                  {initials}
                                </AvatarFallback>
                              </Avatar>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-medium text-sm truncate max-w-[140px]">{displayName}</span>
                                  {u.isAdmin && <Shield className="w-3 h-3 text-red-500 shrink-0" />}
                                </div>
                                {u.username && (
                                  <span className="text-xs text-muted-foreground">@{u.username}</span>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground max-w-[180px] truncate">
                            {u.email || <span className="italic opacity-50">no email</span>}
                          </TableCell>
                          <TableCell>
                            <TierBadge tier={u.subscriptionTier} status={u.subscriptionStatus} trialEndDate={u.trialEndDate} />
                          </TableCell>
                          <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                            {u.role || "—"}
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-sm">
                            {u.activityCount30d > 0 ? (
                              <div className="flex items-center gap-1.5">
                                <Activity className="w-3 h-3 text-green-500 shrink-0" />
                                <span className="font-medium">{u.activityCount30d}</span>
                                {u.lastActivityType && (
                                  <span className="text-xs text-muted-foreground truncate max-w-[110px]" title={u.lastActivityType}>
                                    {u.lastActivityType.replace(/_/g, " ")}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground opacity-50">no activity</span>
                            )}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell text-sm text-muted-foreground" data-testid={`text-last-seen-${u.id}`}>
                            {u.lastActivityAt ? formatRelativeTime(u.lastActivityAt) : <span className="opacity-50">never</span>}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                            {new Date(u.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                          </TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" data-testid={`button-user-menu-${u.id}`} aria-label="More options">
                                  <MoreHorizontal className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-48">
                                <DropdownMenuLabel className="text-xs text-muted-foreground">Actions</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => setSelectedUser(u)}>
                                  View Details
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => setQuickActionUser(u)}
                                  data-testid={`menu-quick-actions-${u.id}`}
                                >
                                  <Zap className="w-3.5 h-3.5 mr-1.5" />
                                  Quick Actions
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuLabel className="text-xs text-muted-foreground">Set Tier</DropdownMenuLabel>
                                {["free", "pro", "business", "enterprise"].map(tier => (
                                  <DropdownMenuItem
                                    key={tier}
                                    className={u.subscriptionTier === tier ? "font-semibold" : ""}
                                    onClick={() => updateMutation.mutate({ id: u.id, subscriptionTier: tier })}
                                    data-testid={`menu-set-tier-${tier}-${u.id}`}
                                  >
                                    {u.subscriptionTier === tier && <Check className="w-3 h-3 mr-1.5" />}
                                    {tier.charAt(0).toUpperCase() + tier.slice(1)}
                                  </DropdownMenuItem>
                                ))}
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => updateMutation.mutate({ id: u.id, isAdmin: !u.isAdmin })}
                                  className={u.isAdmin ? "text-red-500" : ""}
                                  data-testid={`button-toggle-admin-${u.id}`}
                                >
                                  <Shield className="w-3.5 h-3.5 mr-1.5" />
                                  {u.isAdmin ? "Remove Admin" : "Make Admin"}
                                </DropdownMenuItem>
                                {u.email && (
                                  <DropdownMenuItem asChild>
                                    <a href={`mailto:${u.email}`}>
                                      <Mail className="w-3.5 h-3.5 mr-1.5" />
                                      Email User
                                    </a>
                                  </DropdownMenuItem>
                                )}
                                {u.stripeCustomerId && (
                                  <DropdownMenuItem asChild>
                                    <a href={`https://dashboard.stripe.com/customers/${u.stripeCustomerId}`} target="_blank" rel="noreferrer">
                                      <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                                      View in Stripe
                                    </a>
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* Pagination */}
            {pages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t">
                <p className="text-sm text-muted-foreground">
                  Page {page} of {pages} — {total.toLocaleString()} users
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    data-testid="button-prev-page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.min(pages, p + 1))}
                    disabled={page === pages}
                    data-testid="button-next-page"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Detail Dialog */}
      <UserDetailDialog
        user={selectedUser}
        open={selectedUser !== null}
        onClose={() => setSelectedUser(null)}
        onUpdate={handleDetailUpdate}
      />

      {/* Quick Action Dialog (mobile ops) */}
      <QuickActionDialog
        user={quickActionUser}
        open={quickActionUser !== null}
        onClose={() => setQuickActionUser(null)}
      />
    </div>
  );
}

function QuickActionDialog({ user, open, onClose }: {
  user: AdminUser | null;
  open: boolean;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const [creditAmount, setCreditAmount] = useState(10);
  const [trialDays, setTrialDays] = useState(7);
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (open) { setCreditAmount(10); setTrialDays(7); setReason(""); }
  }, [open, user?.id]);

  const grantMutation = useMutation({
    mutationFn: async ({ userId, amount, reason }: { userId: string; amount: number; reason: string }) => {
      const idempotencyKey = `qa-${userId}-${Date.now()}-${crypto.randomUUID()}`;
      return (await apiRequest("POST", `/api/admin/users/${userId}/grant-credits`, {
        amount, reason: reason || undefined, idempotencyKey,
      })).json();
    },
    onSuccess: (data: any) => {
      toast({
        title: data?.duplicate ? "Already granted" : `Granted ${data?.granted || 0} credits`,
        description: data?.duplicate ? "Duplicate request ignored." : "User notified via credit ledger.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      onClose();
    },
    onError: () => toast({ title: "Grant failed", variant: "destructive" }),
  });

  const trialMutation = useMutation({
    mutationFn: async ({ userId, days, reason }: { userId: string; days: number; reason: string }) =>
      (await apiRequest("POST", `/api/admin/users/${userId}/extend-trial`, {
        days, reason: reason || undefined,
      })).json(),
    onSuccess: (data: any) => {
      toast({
        title: `Trial extended ${data?.daysAdded || 0} days`,
        description: data?.newEnd ? `Now ends ${new Date(data.newEnd).toLocaleDateString()}` : undefined,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      onClose();
    },
    onError: () => toast({ title: "Trial extension failed", variant: "destructive" }),
  });

  if (!user) return null;
  const displayName = user.email || `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.id;
  const trialEnd = user.trialEndDate ? new Date(user.trialEndDate) : null;
  const trialActive = trialEnd && trialEnd > new Date();
  const busy = grantMutation.isPending || trialMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={o => { if (!o && !busy) onClose(); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-500" />
            Quick Actions
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-md border p-3 bg-muted/30">
            <p className="text-sm font-medium truncate" data-testid="quick-action-user-email">{displayName}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {user.subscriptionTier || "free"} · {trialActive ? `trial ends ${trialEnd!.toLocaleDateString()}` : "no active trial"}
            </p>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground">Reason (optional, audit-logged)</label>
            <Input
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="e.g. AI run failed for user"
              className="mt-1"
              maxLength={200}
              data-testid="input-quick-action-reason"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={1}
                max={1000}
                value={creditAmount}
                onChange={e => setCreditAmount(Math.max(1, Math.min(1000, Number(e.target.value) || 0)))}
                className="w-20"
                data-testid="input-grant-credit-amount"
              />
              <Button
                className="flex-1"
                disabled={busy || creditAmount < 1}
                onClick={() => grantMutation.mutate({ userId: user.id, amount: creditAmount, reason })}
                data-testid="button-grant-credits"
              >
                <Coins className="w-4 h-4 mr-2" />
                Grant {creditAmount} Credits
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={1}
                max={90}
                value={trialDays}
                onChange={e => setTrialDays(Math.max(1, Math.min(90, Number(e.target.value) || 0)))}
                className="w-20"
                data-testid="input-extend-trial-days"
              />
              <Button
                className="flex-1"
                variant="secondary"
                disabled={busy || trialDays < 1}
                onClick={() => trialMutation.mutate({ userId: user.id, days: trialDays, reason })}
                data-testid="button-extend-trial"
              >
                <CalendarPlus className="w-4 h-4 mr-2" />
                Extend Trial {trialDays}d
              </Button>
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground">
            Grants are idempotent per click. Both actions are logged with your admin email.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
