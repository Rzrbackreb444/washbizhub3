import { useState } from "react";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, Loader2, CheckCircle2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { SEO } from "@/components/SEO";

export default function FindMyPurchasesPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest("POST", "/api/account/find-purchases", { email: email.trim().toLowerCase() });
      await res.json();
      setSubmitted(true);
    } catch (err: any) {
      // Anti-enumeration: even on failure, show success state.
      setSubmitted(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <SEO
        title="Find My Purchases — WashBizHub"
        description="Lost a report or memo? Enter your email and we'll send direct links to everything you've purchased on WashBizHub."
        url="/find-my-purchases"
      />
      <div className="min-h-screen bg-background py-12 px-4">
        <div className="max-w-xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl" data-testid="text-find-purchases-title">Find your purchases</CardTitle>
              <CardDescription className="text-base">
                Enter the email you used at checkout. We'll email you direct links to every report, memo, and add-on under that address — no signup required.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {submitted ? (
                <div className="space-y-4 py-4" data-testid="status-find-purchases-submitted">
                  <div className="flex items-start gap-3 p-4 rounded-md bg-muted">
                    <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                    <div className="text-sm">
                      <div className="font-medium mb-1">Check your inbox</div>
                      <div className="text-muted-foreground">
                        If we have purchases for <strong>{email}</strong>, you'll receive an email within a few minutes with direct links to every one.
                      </div>
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    No email after 10 minutes? Check spam, then{" "}
                    <Link href="/contact" className="underline" data-testid="link-contact-support">contact support</Link>{" "}
                    with the email and approximate date of purchase.
                  </div>
                  <Button
                    variant="ghost"
                    onClick={() => { setSubmitted(false); setEmail(""); }}
                    data-testid="button-search-another"
                  >
                    Search another email
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email used at checkout</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                      <Input
                        id="email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="pl-9"
                        disabled={loading}
                        data-testid="input-email"
                      />
                    </div>
                    {error && <div className="text-sm text-destructive" data-testid="text-error">{error}</div>}
                  </div>
                  <Button type="submit" className="w-full" disabled={loading} data-testid="button-find-purchases">
                    {loading ? (
                      <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Searching…</>
                    ) : (
                      "Email me my purchases"
                    )}
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    For your security, we send the report links by email rather than displaying them here. Limit 5 lookups per hour per email.
                  </p>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
