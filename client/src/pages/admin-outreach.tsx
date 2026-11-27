import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Sparkles, Send, Copy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const PRESETS = [
  { value: "sba_lender", label: "SBA Lender — pitch SBA Lender Pack ($179)" },
  { value: "broker", label: "Business Broker — pitch CLEANBI for listings" },
  { value: "investor", label: "Investor — pitch CLEANBI Pro / Distributor" },
  { value: "owner_retool", label: "Existing Owner — pitch Retool ROI tool" },
  { value: "operator_marketing", label: "Owner-Operator — pitch Service Guy AI" },
];

export default function AdminOutreachPage() {
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [recipientCompany, setRecipientCompany] = useState("");
  const [context, setContext] = useState("");
  const [angle, setAngle] = useState("sba_lender");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [drafting, setDrafting] = useState(false);
  const [sending, setSending] = useState(false);
  const { toast } = useToast();

  const draft = async () => {
    if (!recipientName.trim() || !context.trim()) {
      toast({ title: "Missing info", description: "Need a name and some context to write a personalized email.", variant: "destructive" });
      return;
    }
    setDrafting(true);
    try {
      const res = await fetch("/api/admin/outreach/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientName, recipientCompany, context, angle }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data?.error || "Draft failed");
      setSubject(data.subject);
      setBody(data.body);
    } catch (e: any) {
      toast({ title: "AI draft failed", description: e?.message || "Try again.", variant: "destructive" });
    } finally {
      setDrafting(false);
    }
  };

  const send = async () => {
    if (!recipientEmail.trim() || !subject.trim() || !body.trim()) {
      toast({ title: "Missing", description: "Need recipient email, subject, and body to send.", variant: "destructive" });
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/admin/outreach/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: recipientEmail, recipientName, subject, body }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data?.error || "Send failed");
      toast({ title: "Sent", description: `Email delivered to ${recipientEmail}.` });
    } catch (e: any) {
      toast({ title: "Send failed", description: e?.message || "Try again.", variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  const copy = async () => {
    await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
    toast({ title: "Copied", description: "Subject + body on the clipboard." });
  };

  return (
    <div className="min-h-screen bg-[#0A1628] text-white">
      <header className="border-b border-white/10 px-4 sm:px-6 py-4">
        <div className="max-w-5xl mx-auto">
          <Badge className="no-default-hover-elevate no-default-active-elevate border-0 bg-[#C8A661]/15 text-[#C8A661] mb-2">Admin Tool</Badge>
          <h1 className="text-2xl font-bold" style={{ fontFamily: "Bebas Neue, sans-serif", letterSpacing: 1 }}>AI SDR — Outreach Composer</h1>
          <p className="text-sm text-white/65">Personalized B2B email drafts. Pick the angle, drop in lead context, send via Resend.</p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 sm:p-6 grid lg:grid-cols-2 gap-6">
        <Card className="bg-[#0d1e3a] border-[#C8A661]/30">
          <CardContent className="p-5 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#C8A661]">Lead</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-white/70">Name</Label>
                <Input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder="Sarah Chen" className="bg-[#0A1628] border-white/20 text-white mt-1" data-testid="input-name" />
              </div>
              <div>
                <Label className="text-xs text-white/70">Company</Label>
                <Input value={recipientCompany} onChange={(e) => setRecipientCompany(e.target.value)} placeholder="Live Oak Bank" className="bg-[#0A1628] border-white/20 text-white mt-1" data-testid="input-company" />
              </div>
            </div>
            <div>
              <Label className="text-xs text-white/70">Email</Label>
              <Input type="email" value={recipientEmail} onChange={(e) => setRecipientEmail(e.target.value)} placeholder="sarah@…" className="bg-[#0A1628] border-white/20 text-white mt-1" data-testid="input-email" />
            </div>
            <div>
              <Label className="text-xs text-white/70">Angle</Label>
              <Select value={angle} onValueChange={setAngle}>
                <SelectTrigger className="bg-[#0A1628] border-white/20 text-white mt-1" data-testid="select-angle"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PRESETS.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-white/70">Lead context (anything personal — recent deal, role, mutual connection, pain point)</Label>
              <Textarea value={context} onChange={(e) => setContext(e.target.value)} rows={5} placeholder="Saw she funded a $1.2M Florida laundromat acquisition in March. Active in BizBuySell SBA leaderboard. Likely wants tools to underwrite faster…" className="bg-[#0A1628] border-white/20 text-white mt-1 text-sm" data-testid="textarea-context" />
            </div>
            <Button onClick={draft} disabled={drafting} className="w-full bg-[#C8A661] text-[#0A1628]" data-testid="button-draft">
              {drafting ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Sparkles className="h-4 w-4 mr-1.5" />} Draft with AI
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-[#0d1e3a] border-white/10">
          <CardContent className="p-5 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#C8A661]">Email</h2>
            <div>
              <Label className="text-xs text-white/70">Subject</Label>
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} className="bg-[#0A1628] border-white/20 text-white mt-1" data-testid="input-subject" />
            </div>
            <div>
              <Label className="text-xs text-white/70">Body</Label>
              <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={14} className="bg-[#0A1628] border-white/20 text-white mt-1 text-sm font-mono" data-testid="textarea-body" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={copy} variant="outline" className="border-white/20 text-white" data-testid="button-copy">
                <Copy className="h-4 w-4 mr-1.5" /> Copy
              </Button>
              <Button onClick={send} disabled={sending} className="bg-[#22C55E] text-[#0A1628] hover:bg-[#22C55E]/90" data-testid="button-send">
                {sending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Send className="h-4 w-4 mr-1.5" />} Send via Resend
              </Button>
            </div>
            <p className="text-xs text-white/50 leading-relaxed">From: WashBizHub &lt;hello@washbizhub.com&gt; — Reply-To set to your admin email. Logged for audit.</p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
