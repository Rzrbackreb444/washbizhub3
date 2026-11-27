import { useState } from "react";
import { Link } from "wouter";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Shield, CheckCircle2, ArrowLeft, Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

type Step = "email" | "code" | "done";

export default function RefundPage() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ message: string; refunded?: boolean; amountCents?: number } | null>(null);

  const sendCode = async () => {
    setLoading(true); setError(null);
    try {
      const res = await apiRequest("POST", "/api/refund-request/start", { email: email.trim() });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Could not send code");
      setStep("code");
    } catch (e: any) {
      setError(e.message || "Something went wrong. Email support@washbizhub.com.");
    } finally { setLoading(false); }
  };

  const verify = async () => {
    setLoading(true); setError(null);
    try {
      const res = await apiRequest("POST", "/api/refund-request/verify", {
        email: email.trim(), code: code.trim(), reason: reason.trim() || undefined,
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.message || data.error || "Verification failed");
      setResult(data);
      setStep("done");
    } catch (e: any) {
      setError(e.message || "Wrong code or expired. Try again.");
    } finally { setLoading(false); }
  };

  return (
    <>
      <Helmet>
        <title>Refund Yourself — 60 Seconds, No Questions | WashBizHub</title>
        <meta name="description" content="Push-button refund. Verify your email, paste the code, done. We refund you instantly — no admin click, no waiting on a human." />
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="min-h-screen bg-gradient-to-b from-emerald-50/40 to-white dark:from-emerald-950/20 dark:to-background py-12 px-4">
        <div className="max-w-lg mx-auto">
          <Link href="/refund-policy" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4" data-testid="link-back-policy">
            <ArrowLeft className="h-3.5 w-3.5" /> Refund policy
          </Link>

          <div className="flex items-center gap-2 mb-3">
            <Shield className="h-5 w-5 text-emerald-600" />
            <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide">30-day no-questions-asked</span>
          </div>
          <h1 className="text-3xl font-bold mb-2" data-testid="heading-refund">Refund yourself</h1>
          <p className="text-muted-foreground mb-8">
            Verify your email, paste the code, done. We refund you instantly — funds back on your card in 5-10 business days.
          </p>

          <Card>
            <CardContent className="pt-6">
              {step === "email" && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="email">Email you used to buy</Label>
                    <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus data-testid="input-email" />
                  </div>
                  {error && <p className="text-sm text-destructive" data-testid="text-error">{error}</p>}
                  <Button onClick={sendCode} disabled={!email.includes("@") || loading} className="w-full" size="lg" data-testid="button-send-code">
                    {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Sending…</> : "Send verification code"}
                  </Button>
                  <p className="text-xs text-muted-foreground text-center">
                    We email a 6-digit code. Code expires in 15 minutes.
                  </p>
                </div>
              )}

              {step === "code" && (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Code sent to <strong className="text-foreground">{email}</strong>. Check your inbox.
                  </p>
                  <div>
                    <Label htmlFor="code">6-digit code</Label>
                    <Input id="code" inputMode="numeric" maxLength={6} placeholder="123456" value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      autoFocus className="text-center text-2xl tracking-[0.5em] font-mono"
                      data-testid="input-code" />
                  </div>
                  <div>
                    <Label htmlFor="reason">Reason (optional — really, no questions)</Label>
                    <Textarea id="reason" placeholder="Anything you want to tell us — or leave blank." value={reason} onChange={(e) => setReason(e.target.value)} rows={3} data-testid="input-reason" />
                  </div>
                  {error && <p className="text-sm text-destructive" data-testid="text-error">{error}</p>}
                  <Button onClick={verify} disabled={code.length !== 6 || loading} className="w-full" size="lg" data-testid="button-verify">
                    {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Refunding…</> : "Verify & refund me"}
                  </Button>
                  <button onClick={() => { setStep("email"); setCode(""); setError(null); }} className="text-xs text-muted-foreground hover:text-foreground w-full text-center" data-testid="link-resend">
                    Wrong email? Start over
                  </button>
                </div>
              )}

              {step === "done" && (
                <div className="text-center py-4">
                  <CheckCircle2 className="h-16 w-16 text-emerald-600 mx-auto mb-4" />
                  <h2 className="text-2xl font-bold mb-2" data-testid="heading-done">
                    {result?.refunded ? "Refunded ✓" : "Verified ✓"}
                  </h2>
                  <p className="text-muted-foreground mb-4" data-testid="text-result">
                    {result?.message}
                  </p>
                  {result?.refunded && (
                    <p className="text-xs text-muted-foreground mb-4">
                      Stripe will email you a confirmation. Funds typically land in 5-10 business days.
                    </p>
                  )}
                  <Link href="/" className="text-sm underline" data-testid="link-home">Back home</Link>
                </div>
              )}
            </CardContent>
          </Card>

          <p className="text-xs text-muted-foreground text-center mt-6">
            Trouble? Email <a href="mailto:support@washbizhub.com" className="underline">support@washbizhub.com</a> — we'll refund you manually within the hour.
          </p>
        </div>
      </div>
    </>
  );
}
