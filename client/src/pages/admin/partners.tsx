import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Pencil, Trash2, Plus, Handshake, Star } from "lucide-react";
import type { ResourcePartner } from "@shared/schema";

const CATEGORIES = [
  "Equipment & Infrastructure",
  "Capital & Lending",
  "In-Store Revenue Hardware",
  "Risk & Strategy",
];

const STATUSES = [
  { value: "active", label: "Active" },
  { value: "coming_soon", label: "Coming Soon" },
  { value: "open_slot", label: "Open Slot" },
];

const emptyForm = {
  name: "",
  category: CATEGORIES[0],
  tagline: "",
  detail: "",
  ctaLabel: "",
  ctaUrl: "",
  isExternal: true,
  isAffiliate: false,
  trackingId: "",
  logoUrl: "",
  featured: false,
  status: "active",
  sortOrder: 0,
  active: true,
};

type FormData = typeof emptyForm;

export default function AdminPartners() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ResourcePartner | null>(null);
  const [formData, setFormData] = useState<FormData>(emptyForm);

  const { data: partners = [], isLoading } = useQuery<ResourcePartner[]>({
    queryKey: ['/api/resource-partners', 'admin'],
    queryFn: async () => {
      const res = await fetch('/api/resource-partners?all=1', { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to load partners');
      return res.json();
    },
    enabled: isAuthenticated && user?.isAdmin,
  });

  const createMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const response = await apiRequest("POST", "/api/resource-partners", normalize(data));
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/resource-partners'] });
      setIsCreateDialogOpen(false);
      resetForm();
      toast({ title: "Partner created" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: FormData }) => {
      const response = await apiRequest("PATCH", `/api/resource-partners/${id}`, normalize(data));
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/resource-partners'] });
      setEditing(null);
      resetForm();
      toast({ title: "Partner updated" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/resource-partners/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/resource-partners'] });
      toast({ title: "Partner deleted" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  function normalize(data: FormData) {
    return {
      ...data,
      detail: data.detail || null,
      ctaLabel: data.ctaLabel || null,
      ctaUrl: data.ctaUrl || null,
      trackingId: data.trackingId || null,
      logoUrl: data.logoUrl || null,
      sortOrder: Number(data.sortOrder) || 0,
    };
  }

  const resetForm = () => setFormData(emptyForm);

  const handleEdit = (p: ResourcePartner) => {
    setEditing(p);
    setFormData({
      name: p.name,
      category: p.category,
      tagline: p.tagline,
      detail: p.detail || "",
      ctaLabel: p.ctaLabel || "",
      ctaUrl: p.ctaUrl || "",
      isExternal: p.isExternal,
      isAffiliate: p.isAffiliate,
      trackingId: p.trackingId || "",
      logoUrl: p.logoUrl || "",
      featured: p.featured,
      status: p.status,
      sortOrder: p.sortOrder,
      active: p.active,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  if (authLoading) {
    return <div className="flex items-center justify-center h-screen">Loading...</div>;
  }

  if (!isAuthenticated || !user?.isAdmin) {
    setLocation('/');
    return null;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Resource Index Partners</h1>
          <p className="text-muted-foreground">Manage the curated partner directory shown on /vendors</p>
        </div>
        <Button onClick={() => setIsCreateDialogOpen(true)} data-testid="button-create-partner">
          <Plus className="w-4 h-4 mr-2" />
          New Partner
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-6 bg-muted rounded w-3/4"></div>
                <div className="h-4 bg-muted rounded w-1/2"></div>
              </CardHeader>
            </Card>
          ))}
        </div>
      ) : partners.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Handshake className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-xl font-semibold mb-2">No partners yet</h3>
            <p className="text-muted-foreground mb-4">Add your first resource partner</p>
            <Button onClick={() => setIsCreateDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create First Partner
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {partners.map((p) => (
            <Card key={p.id} data-testid={`card-partner-${p.id}`} className={p.active ? "" : "opacity-60"}>
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <CardTitle className="text-xl">{p.name}</CardTitle>
                      <Badge variant="outline">{p.category}</Badge>
                      <Badge variant="secondary" className="text-xs">{p.status}</Badge>
                      {p.isAffiliate && <Badge variant="secondary" className="text-xs">Affiliate</Badge>}
                      {p.featured && (
                        <Badge variant="default" className="bg-[#C8A661]">
                          <Star className="w-3 h-3 mr-1" />
                          Featured
                        </Badge>
                      )}
                      {!p.active && <Badge variant="destructive" className="text-xs">Hidden</Badge>}
                    </div>
                    <CardDescription className="line-clamp-2">{p.tagline}</CardDescription>
                    <div className="flex flex-wrap gap-2 mt-2 text-xs text-muted-foreground">
                      <span>Order: {p.sortOrder}</span>
                      {p.ctaUrl && <span>CTA: {p.ctaLabel} → {p.ctaUrl} {p.isExternal ? "(external)" : "(internal)"}</span>}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleEdit(p)} data-testid={`button-edit-${p.id}`}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (confirm('Delete this partner?')) deleteMutation.mutate(p.id);
                      }}
                      data-testid={`button-delete-${p.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isCreateDialogOpen || !!editing} onOpenChange={(open) => {
        if (!open) {
          setIsCreateDialogOpen(false);
          setEditing(null);
          resetForm();
        }
      }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Partner' : 'Create Partner'}</DialogTitle>
            <DialogDescription>
              {editing ? 'Update partner details' : 'Add a new partner to the Resource Index'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input id="name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required data-testid="input-name" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tagline">Tagline *</Label>
              <Input id="tagline" value={formData.tagline} onChange={(e) => setFormData({ ...formData, tagline: e.target.value })} required data-testid="input-tagline" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="detail">Detail</Label>
              <Textarea id="detail" value={formData.detail} onChange={(e) => setFormData({ ...formData, detail: e.target.value })} rows={2} data-testid="input-detail" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category">Category *</Label>
                <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
                  <SelectTrigger data-testid="select-category"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status *</Label>
                <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                  <SelectTrigger data-testid="select-status"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="ctaLabel">CTA Label</Label>
                <Input id="ctaLabel" value={formData.ctaLabel} onChange={(e) => setFormData({ ...formData, ctaLabel: e.target.value })} placeholder="Get a Free Consultation" data-testid="input-cta-label" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ctaUrl">CTA URL</Label>
                <Input id="ctaUrl" value={formData.ctaUrl} onChange={(e) => setFormData({ ...formData, ctaUrl: e.target.value })} placeholder="https://… or /internal-path" data-testid="input-cta-url" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="trackingId">Tracking ID</Label>
                <Input id="trackingId" value={formData.trackingId} onChange={(e) => setFormData({ ...formData, trackingId: e.target.value })} placeholder="aadvantage" data-testid="input-tracking-id" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sortOrder">Sort Order</Label>
                <Input id="sortOrder" type="number" value={formData.sortOrder} onChange={(e) => setFormData({ ...formData, sortOrder: Number(e.target.value) })} data-testid="input-sort-order" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="logoUrl">Logo URL</Label>
              <Input id="logoUrl" value={formData.logoUrl} onChange={(e) => setFormData({ ...formData, logoUrl: e.target.value })} placeholder="https://example.com/logo.png" data-testid="input-logo-url" />
            </div>

            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <input type="checkbox" id="isExternal" checked={formData.isExternal} onChange={(e) => setFormData({ ...formData, isExternal: e.target.checked })} className="rounded" data-testid="checkbox-external" />
                <Label htmlFor="isExternal" className="cursor-pointer">External link</Label>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="isAffiliate" checked={formData.isAffiliate} onChange={(e) => setFormData({ ...formData, isAffiliate: e.target.checked })} className="rounded" data-testid="checkbox-affiliate" />
                <Label htmlFor="isAffiliate" className="cursor-pointer">Affiliate (rel=sponsored)</Label>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="featured" checked={formData.featured} onChange={(e) => setFormData({ ...formData, featured: e.target.checked })} className="rounded" data-testid="checkbox-featured" />
                <Label htmlFor="featured" className="cursor-pointer">Featured</Label>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="active" checked={formData.active} onChange={(e) => setFormData({ ...formData, active: e.target.checked })} className="rounded" data-testid="checkbox-active" />
                <Label htmlFor="active" className="cursor-pointer">Active (visible)</Label>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => { setIsCreateDialogOpen(false); setEditing(null); resetForm(); }}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-submit">
                {editing ? 'Update Partner' : 'Create Partner'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
