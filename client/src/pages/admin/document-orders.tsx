import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Upload, RefreshCw, Mail, FileText, Sparkles, AlertTriangle, PenTool, RotateCw } from "lucide-react";

interface DocumentOrder {
  id: number;
  productType: "landlord_prospectus" | "landlord_prospectus_founder" | "project_binder";
  userId: string | null;
  email: string | null;
  address: string;
  dealContext: any;
  intakeNotes: string | null;
  status: "pending" | "paid" | "drafting" | "draft_ready" | "draft_failed" | "in_review" | "ready" | "delivered";
  assignedReviewer: string | null;
  finalPdfUrl: string | null;
  reviewerNotes: string | null;
  draftPdfUrl: string | null;
  draftGeneratedAt: string | null;
  draftFailedAt: string | null;
  draftError: string | null;
  draftAttempts: number;
  coverLetterDraft: string | null;
  amount: number;
  purchasedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
}

const STATUS_VARIANT: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  pending: "outline",
  paid: "default",
  drafting: "secondary",
  draft_ready: "default",
  draft_failed: "destructive",
  in_review: "secondary",
  ready: "secondary",
  delivered: "outline",
};

const STATUS_LABEL: Record<string, string> = {
  pending: "pending payment",
  paid: "paid (queued)",
  drafting: "auto-drafting…",
  draft_ready: "draft ready",
  draft_failed: "draft failed",
  in_review: "in review",
  ready: "ready",
  delivered: "delivered",
};

const PRODUCT_LABEL: Record<string, string> = {
  landlord_prospectus: "Landlord Prospectus",
  landlord_prospectus_founder: "Landlord Prospectus (Founder-Reviewed)",
  project_binder: "Project Binder",
};

export default function AdminDocumentOrdersPage() {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [productFilter, setProductFilter] = useState<string>("all");

  const query = useQuery<{ orders: DocumentOrder[] }>({
    queryKey: ["/api/admin/document-orders", statusFilter, productFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (productFilter !== "all") params.set("productType", productFilter);
      const res = await fetch(`/api/admin/document-orders?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load orders");
      return res.json();
    },
  });

  const patchMutation = useMutation({
    mutationFn: async ({ id, body }: { id: number; body: any }) => {
      const res = await apiRequest("PATCH", `/api/admin/document-orders/${id}`, body);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/document-orders"] });
      toast({ title: "Updated" });
    },
    onError: (err: any) => {
      toast({ title: "Update failed", description: err?.message, variant: "destructive" });
    },
  });

  const regenerateMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("POST", `/api/admin/document-orders/${id}/regenerate-draft`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/document-orders"] });
      toast({ title: "Re-queued", description: "Order reset to paid — generator will retry (or manual upload)." });
    },
    onError: (err: any) => {
      toast({ title: "Regenerate failed", description: err?.message, variant: "destructive" });
    },
  });

  const deliverMutation = useMutation({
    mutationFn: async ({ id, finalPdfUrl, reviewerNotes }: { id: number; finalPdfUrl: string; reviewerNotes?: string }) => {
      const res = await apiRequest("POST", `/api/admin/document-orders/${id}/deliver`, { finalPdfUrl, reviewerNotes });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/document-orders"] });
      toast({ title: "Delivered", description: "Customer email sent." });
    },
    onError: (err: any) => {
      toast({ title: "Deliver failed", description: err?.message, variant: "destructive" });
    },
  });

  const orders = query.data?.orders || [];

  return (
    <div className="container mx-auto py-8 px-4" data-testid="page-admin-document-orders">
      <Helmet>
        <title>Document Orders Queue — Admin | WashBizHub</title>
        <meta name="robots" content="noindex,nofollow" />
      </Helmet>

      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Hand-Touched Document Orders</h1>
          <p className="text-sm text-muted-foreground">Landlord Prospectus + Project Binder queue. Auto-drafts arrive as "draft ready" — review and Approve &amp; Sign. Manual upload stays open as fallback.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => query.refetch()} data-testid="button-refresh">
          <RefreshCw className="h-4 w-4 mr-2" /> Refresh
        </Button>
      </div>

      <div className="flex gap-3 mb-6 flex-wrap">
        <div>
          <Label className="text-xs">Status</Label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-44" data-testid="select-status"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="paid">Paid (in queue)</SelectItem>
              <SelectItem value="drafting">Auto-drafting</SelectItem>
              <SelectItem value="draft_ready">Draft ready for review</SelectItem>
              <SelectItem value="draft_failed">Draft failed</SelectItem>
              <SelectItem value="in_review">In review (manual)</SelectItem>
              <SelectItem value="ready">Ready</SelectItem>
              <SelectItem value="delivered">Delivered</SelectItem>
              <SelectItem value="pending">Pending payment</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Product</Label>
          <Select value={productFilter} onValueChange={setProductFilter}>
            <SelectTrigger className="w-56" data-testid="select-product"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All products</SelectItem>
              <SelectItem value="landlord_prospectus">Landlord Prospectus (Instant)</SelectItem>
              <SelectItem value="landlord_prospectus_founder">Landlord Prospectus (Founder-Reviewed)</SelectItem>
              <SelectItem value="project_binder">Project Binder</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {query.isLoading ? (
        <div className="flex items-center justify-center py-16"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : orders.length === 0 ? (
        <Card><CardContent className="p-12 text-center text-muted-foreground">No orders match.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Card key={o.id} data-testid={`row-order-${o.id}`}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-2">
                      <Badge variant={STATUS_VARIANT[o.status]} data-testid={`badge-status-${o.id}`}>{STATUS_LABEL[o.status] || o.status}</Badge>
                      <Badge variant="outline">{PRODUCT_LABEL[o.productType]}</Badge>
                      <span className="text-xs text-muted-foreground">#{o.id} · ${(o.amount / 100).toFixed(0)}</span>
                      {o.draftAttempts > 0 && (
                        <span className="text-xs text-muted-foreground">· {o.draftAttempts} draft attempt{o.draftAttempts === 1 ? "" : "s"}</span>
                      )}
                    </div>
                    <h3 className="font-semibold text-base mb-1 break-words" data-testid={`text-address-${o.id}`}>{o.address || "(no address)"}</h3>
                    <div className="text-sm text-muted-foreground flex items-center gap-1.5 mb-2">
                      <Mail className="h-3.5 w-3.5" /> {o.email || "(no email)"}
                    </div>
                    {o.dealContext && (
                      <div className="text-xs text-muted-foreground mb-2">
                        {o.dealContext.askPriceDollars && <span className="mr-3">Ask: ${Number(o.dealContext.askPriceDollars).toLocaleString()}</span>}
                        {o.dealContext.leaseTermYears && <span className="mr-3">Lease: {o.dealContext.leaseTermYears}yr</span>}
                        {o.dealContext.monthlyRentDollars && <span className="mr-3">Rent: ${Number(o.dealContext.monthlyRentDollars).toLocaleString()}/mo</span>}
                      </div>
                    )}
                    {o.dealContext?.goal && (
                      <p className="text-sm text-muted-foreground mt-2 italic">"{o.dealContext.goal}"</p>
                    )}
                    {o.draftPdfUrl && o.status !== "delivered" && (
                      <a href={o.draftPdfUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary underline inline-flex items-center gap-1 mt-2 mr-3" data-testid={`link-draft-pdf-${o.id}`}>
                        <Sparkles className="h-3 w-3" /> Auto-draft PDF
                      </a>
                    )}
                    {o.finalPdfUrl && (
                      <a href={o.finalPdfUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary underline inline-flex items-center gap-1 mt-2">
                        <FileText className="h-3 w-3" /> Final PDF
                      </a>
                    )}
                    {o.status === "draft_failed" && o.draftError && (
                      <p className="text-xs text-destructive mt-2 inline-flex items-start gap-1">
                        <AlertTriangle className="h-3 w-3 mt-0.5 shrink-0" /> Draft error: {o.draftError.slice(0, 200)}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col items-stretch gap-2 shrink-0 w-full sm:w-auto">
                    {o.status === "draft_ready" && (
                      <Button
                        size="sm"
                        onClick={() => deliverMutation.mutate({ id: o.id, finalPdfUrl: o.draftPdfUrl || "" })}
                        disabled={!o.draftPdfUrl || deliverMutation.isPending}
                        data-testid={`button-approve-sign-${o.id}`}
                      >
                        <PenTool className="h-4 w-4 mr-2" /> Approve &amp; Sign
                      </Button>
                    )}
                    {o.status === "paid" && (
                      <Button size="sm" variant="outline" onClick={() => patchMutation.mutate({ id: o.id, body: { status: "in_review" } })} data-testid={`button-start-review-${o.id}`}>
                        Start manual review
                      </Button>
                    )}
                    {(o.status === "draft_ready" || o.status === "draft_failed") && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => regenerateMutation.mutate(o.id)}
                        disabled={regenerateMutation.isPending}
                        data-testid={`button-regenerate-draft-${o.id}`}
                      >
                        <RotateCw className="h-4 w-4 mr-2" /> Regenerate draft
                      </Button>
                    )}
                    {(o.status === "paid" || o.status === "drafting" || o.status === "draft_ready" || o.status === "draft_failed" || o.status === "in_review" || o.status === "ready") && (
                      <DeliverDialog
                        order={o}
                        onDeliver={(finalPdfUrl, reviewerNotes) => deliverMutation.mutate({ id: o.id, finalPdfUrl, reviewerNotes })}
                        pending={deliverMutation.isPending}
                      />
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function DeliverDialog({ order, onDeliver, pending }: { order: DocumentOrder; onDeliver: (url: string, notes?: string) => void; pending: boolean }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState(order.finalPdfUrl || "");
  const [notes, setNotes] = useState(order.reviewerNotes || "");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" data-testid={`button-deliver-${order.id}`}>
          <Upload className="h-4 w-4 mr-2" /> Manual upload
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Manual upload — {PRODUCT_LABEL[order.productType]}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label htmlFor="pdf-url">Final PDF URL</Label>
            <Input id="pdf-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://drive.google.com/…" data-testid="input-pdf-url" />
            <p className="text-xs text-muted-foreground mt-1">Fallback path — use when the auto-draft failed or a fully custom PDF is needed. Upload the PDF to object storage / Google Drive first, paste the public/signed link here.</p>
          </div>
          <div>
            <Label htmlFor="reviewer-notes">Reviewer notes <span className="text-muted-foreground">(optional, internal)</span></Label>
            <Textarea id="reviewer-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} data-testid="input-reviewer-notes" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            disabled={pending || !url.startsWith("http")}
            onClick={() => { onDeliver(url, notes || undefined); setOpen(false); }}
            data-testid="button-confirm-deliver"
          >
            {pending ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Sending…</> : "Deliver & email customer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
