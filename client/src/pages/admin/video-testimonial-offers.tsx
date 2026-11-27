import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Copy, ExternalLink, Loader2, Mail } from "lucide-react";
import { Link } from "wouter";

type Offer = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  cityState: string | null;
  addressToScore: string;
  storesOwned: number | null;
  source: string;
  notes: string | null;
  promoCode: string | null;
  status: string;
  reportUrl: string | null;
  videoUrl: string | null;
  uploadToken: string | null;
  fulfilledAt: string | null;
  videoReceivedAt: string | null;
  promotedTestimonialId: number | null;
  createdAt: string;
};

const STATUS_VARIANTS: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "outline",
  approved: "secondary",
  fulfilled: "default",
  video_received: "default",
  promoted: "default",
  declined: "destructive",
};

export default function AdminVideoTestimonialOffers() {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [editing, setEditing] = useState<Offer | null>(null);

  const { data, isLoading } = useQuery<{ offers: Offer[] }>({
    queryKey: ["/api/admin/video-testimonial-offers", statusFilter],
    queryFn: async () => {
      const url = statusFilter === "all"
        ? "/api/admin/video-testimonial-offers"
        : `/api/admin/video-testimonial-offers?status=${encodeURIComponent(statusFilter)}`;
      const r = await fetch(url, { credentials: "include" });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    },
  });

  const patchMutation = useMutation({
    mutationFn: async ({ id, patch }: { id: number; patch: Partial<Offer> }) => {
      const r = await apiRequest("PATCH", `/api/admin/video-testimonial-offers/${id}`, patch);
      return r.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/video-testimonial-offers"] });
      toast({ title: "Updated" });
      setEditing(null);
    },
    onError: (err: any) => {
      toast({ title: "Update failed", description: err?.message || "Try again", variant: "destructive" });
    },
  });

  const [promote, setPromote] = useState({
    displayName: "",
    cityState: "",
    rating: 5,
    quote: "",
    gradeReceived: "",
  });

  const promoteMutation = useMutation({
    mutationFn: async ({ id, body }: { id: number; body: typeof promote }) => {
      const r = await apiRequest("POST", `/api/admin/video-testimonial-offers/${id}/promote`, body);
      return r.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/video-testimonial-offers"] });
      toast({ title: `Promoted to testimonial #${data?.testimonial?.id}` });
      setEditing(null);
    },
    onError: (err: any) => {
      toast({ title: "Promote failed", description: err?.message || "Try again", variant: "destructive" });
    },
  });

  const copyToClip = (text: string, label: string) => {
    navigator.clipboard.writeText(text).then(
      () => toast({ title: `${label} copied` }),
      () => toast({ title: "Copy failed", variant: "destructive" }),
    );
  };

  const buildUploadLink = (offer: Offer) =>
    offer.uploadToken
      ? `${window.location.origin}/upload-testimonial?id=${offer.id}&token=${offer.uploadToken}`
      : null;

  const offers = data?.offers || [];

  const openEdit = (o: Offer) => {
    setPromote({
      displayName: o.name.split(" ")[0] + (o.name.split(" ")[1] ? ` ${o.name.split(" ")[1][0]}.` : ""),
      cityState: o.cityState || "",
      rating: 5,
      quote: "",
      gradeReceived: "",
    });
    setEditing(o);
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-page-title">Video Testimonial Offers</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Free CLEANBI grades sent in exchange for 60s testimonial videos.
          </p>
        </div>
        <Link href="/admin">
          <Button variant="outline" size="sm" data-testid="link-back-admin">← Admin home</Button>
        </Link>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-3 space-y-0">
          <CardTitle>Requests ({offers.length})</CardTitle>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48" data-testid="select-status-filter">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="fulfilled">Fulfilled (report sent)</SelectItem>
              <SelectItem value="video_received">Video received</SelectItem>
              <SelectItem value="promoted">Promoted</SelectItem>
              <SelectItem value="declined">Declined</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center gap-2 text-muted-foreground py-8 justify-center">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : offers.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">No offers in this status.</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {offers.map((o) => (
                    <TableRow key={o.id} data-testid={`row-offer-${o.id}`}>
                      <TableCell className="font-mono text-xs">{o.id}</TableCell>
                      <TableCell>
                        <div className="font-medium" data-testid={`text-name-${o.id}`}>{o.name}</div>
                        {o.cityState && <div className="text-xs text-muted-foreground">{o.cityState}</div>}
                      </TableCell>
                      <TableCell className="text-xs">
                        <a href={`mailto:${o.email}`} className="underline" data-testid={`link-email-${o.id}`}>
                          {o.email}
                        </a>
                      </TableCell>
                      <TableCell className="text-xs max-w-xs truncate" title={o.addressToScore}>
                        {o.addressToScore}
                      </TableCell>
                      <TableCell>
                        <Badge variant={STATUS_VARIANTS[o.status] || "outline"} data-testid={`badge-status-${o.id}`}>
                          {o.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(o.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEdit(o)}
                          data-testid={`button-edit-${o.id}`}
                        >
                          Manage
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-2xl">
          {editing && (
            <>
              <DialogHeader>
                <DialogTitle>Manage offer #{editing.id} — {editing.name}</DialogTitle>
              </DialogHeader>

              <div className="space-y-4 max-h-[60vh] overflow-y-auto">
                <DetailRow label="Email" value={editing.email} />
                <DetailRow label="Phone" value={editing.phone || "—"} />
                <DetailRow label="City/State" value={editing.cityState || "—"} />
                <DetailRow label="Address" value={editing.addressToScore} />
                <DetailRow label="Stores owned" value={String(editing.storesOwned ?? 0)} />
                <DetailRow label="Source" value={editing.source} />
                <DetailRow label="Promo code" value={editing.promoCode || "—"} />
                {editing.notes && <DetailRow label="Notes" value={editing.notes} />}

                <div className="border-t pt-4 space-y-3">
                  <div>
                    <label className="text-sm font-medium mb-1 block">Status</label>
                    <Select
                      value={editing.status}
                      onValueChange={(v) => setEditing({ ...editing, status: v })}
                    >
                      <SelectTrigger data-testid="select-edit-status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="approved">Approved</SelectItem>
                        <SelectItem value="fulfilled">Fulfilled (report sent)</SelectItem>
                        <SelectItem value="video_received">Video received</SelectItem>
                        <SelectItem value="promoted">Promoted</SelectItem>
                        <SelectItem value="declined">Declined</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-1 block">Report URL (link to PDF)</label>
                    <Input
                      value={editing.reportUrl || ""}
                      onChange={(e) => setEditing({ ...editing, reportUrl: e.target.value })}
                      placeholder="https://…"
                      data-testid="input-edit-reportUrl"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-1 block">Video URL (after upload)</label>
                    <Input
                      value={editing.videoUrl || ""}
                      onChange={(e) => setEditing({ ...editing, videoUrl: e.target.value })}
                      placeholder="/api/public-objects/testimonials/…"
                      data-testid="input-edit-videoUrl"
                    />
                  </div>

                  {buildUploadLink(editing) && !editing.videoUrl && (
                    <div className="bg-muted/50 border rounded-md p-3 space-y-2">
                      <div className="text-sm font-medium">Send this upload link to the customer:</div>
                      <div className="flex gap-2">
                        <Input
                          readOnly
                          value={buildUploadLink(editing)!}
                          className="font-mono text-xs"
                          data-testid="input-upload-link"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => copyToClip(buildUploadLink(editing)!, "Upload link")}
                          data-testid="button-copy-link"
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          asChild
                          data-testid="button-email-customer"
                        >
                          <a
                            href={`mailto:${editing.email}?subject=${encodeURIComponent("Your CLEANBI report + 60s video upload link")}&body=${encodeURIComponent(`Hi ${editing.name},\n\nYour free CLEANBI report for ${editing.addressToScore} is attached / linked above.\n\nWhen ready, record a quick 60-second selfie video and upload it here:\n${buildUploadLink(editing)}\n\nThanks,\nWashBizHub`)}`}
                          >
                            <Mail className="h-3 w-3" />
                          </a>
                        </Button>
                      </div>
                    </div>
                  )}

                  {editing.videoUrl && (
                    <div className="bg-muted/50 border rounded-md p-3">
                      <div className="text-sm font-medium mb-2">Uploaded video:</div>
                      <a
                        href={editing.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm underline inline-flex items-center gap-1"
                        data-testid="link-uploaded-video"
                      >
                        {editing.videoUrl} <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}

                  {editing.videoUrl && !editing.promotedTestimonialId && (
                    <div className="border-2 border-dashed border-primary/40 rounded-md p-4 space-y-3">
                      <div>
                        <div className="text-sm font-semibold">Promote to public testimonial</div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          Creates an approved row in cleanbi_testimonials with verifiedPurchase=true and the video attached.
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-medium mb-1 block">Display name</label>
                          <Input
                            value={promote.displayName}
                            onChange={(e) => setPromote({ ...promote, displayName: e.target.value })}
                            placeholder="Mike R."
                            data-testid="input-promote-displayname"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium mb-1 block">City, State</label>
                          <Input
                            value={promote.cityState}
                            onChange={(e) => setPromote({ ...promote, cityState: e.target.value })}
                            placeholder="Phoenix, AZ"
                            data-testid="input-promote-citystate"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium mb-1 block">Rating (1-5)</label>
                          <Input
                            type="number"
                            min={1}
                            max={5}
                            value={promote.rating}
                            onChange={(e) => setPromote({ ...promote, rating: Number(e.target.value) })}
                            data-testid="input-promote-rating"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium mb-1 block">Grade (e.g. A, B+)</label>
                          <Input
                            value={promote.gradeReceived}
                            onChange={(e) => setPromote({ ...promote, gradeReceived: e.target.value })}
                            placeholder="A-"
                            data-testid="input-promote-grade"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-medium mb-1 block">Quote (transcribe a clean line from the video)</label>
                        <textarea
                          value={promote.quote}
                          onChange={(e) => setPromote({ ...promote, quote: e.target.value })}
                          rows={3}
                          className="w-full text-sm border rounded-md p-2 bg-background"
                          placeholder="The CLEANBI report flagged a competitor I didn't even know existed two blocks away — that alone changed my offer."
                          data-testid="textarea-promote-quote"
                        />
                      </div>
                      <Button
                        onClick={() =>
                          promoteMutation.mutate({
                            id: editing.id,
                            body: promote,
                          })
                        }
                        disabled={promoteMutation.isPending || promote.quote.trim().length < 10 || !promote.displayName.trim()}
                        data-testid="button-promote-testimonial"
                      >
                        {promoteMutation.isPending ? (
                          <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Promoting…</>
                        ) : (
                          "Promote to public testimonial"
                        )}
                      </Button>
                    </div>
                  )}

                  {editing.promotedTestimonialId && (
                    <div className="bg-green-500/10 border border-green-500/30 rounded-md p-3 text-sm">
                      Already promoted to cleanbi_testimonials #{editing.promotedTestimonialId}
                    </div>
                  )}
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setEditing(null)} data-testid="button-cancel-edit">
                  Cancel
                </Button>
                <Button
                  onClick={() =>
                    patchMutation.mutate({
                      id: editing.id,
                      patch: {
                        status: editing.status,
                        reportUrl: editing.reportUrl,
                        videoUrl: editing.videoUrl,
                      },
                    })
                  }
                  disabled={patchMutation.isPending}
                  data-testid="button-save-edit"
                >
                  {patchMutation.isPending ? (
                    <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving…</>
                  ) : (
                    "Save changes"
                  )}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-3 gap-2 text-sm">
      <div className="text-muted-foreground">{label}</div>
      <div className="col-span-2 break-words">{value}</div>
    </div>
  );
}
