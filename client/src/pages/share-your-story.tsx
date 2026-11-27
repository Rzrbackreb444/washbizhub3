import { useState } from "react";
import { Link } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { Star, CheckCircle2, ArrowRight, Gift, Shield } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { SEO } from "@/components/SEO";

const NAVY = "#0A1628";
const GOLD = "#C8A661";

interface SubmitResponse {
  success: boolean;
  id?: number;
  message?: string;
  error?: string;
  field?: string;
}

export default function ShareYourStory() {
  const { toast } = useToast();
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    displayName: "",
    business: "",
    cityState: "",
    email: "",
    rating: 5,
    quote: "",
    photoUrl: "",
    consent: false,
  });

  const mutation = useMutation<SubmitResponse, Error, typeof form>({
    mutationFn: async (payload) => {
      const res = await apiRequest("POST", "/api/share-your-story/submit", payload);
      return (await res.json()) as SubmitResponse;
    },
    onSuccess: (data) => {
      if (data.success) {
        setSubmitted(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        toast({
          title: "Couldn't submit",
          description: data.error || "Please check the form and try again.",
          variant: "destructive",
        });
      }
    },
    onError: (err) => {
      toast({
        title: "Submission failed",
        description: err.message || "Please try again in a moment.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.consent) {
      toast({
        title: "One more thing",
        description: "Please confirm we can publish your story.",
        variant: "destructive",
      });
      return;
    }
    if (form.quote.trim().length < 40) {
      toast({
        title: "Tell us a bit more",
        description: "Stories that help other operators are at least 40 characters.",
        variant: "destructive",
      });
      return;
    }
    mutation.mutate(form);
  };

  if (submitted) {
    return (
      <>
        <SEO
          title="Thanks for sharing — WashBizHub"
          description="Your story has been submitted for review."
          canonicalUrl="/share-your-story"
        />
        <main className="min-h-screen bg-background">
          <section className="max-w-2xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
            <Card className="border-2 border-[#C8A661]/40">
              <CardContent className="pt-10 pb-8 px-6 sm:px-10 text-center">
                <div
                  className="w-16 h-16 rounded-full mx-auto mb-5 flex items-center justify-center"
                  style={{ background: `${GOLD}20`, border: `1px solid ${GOLD}40` }}
                >
                  <CheckCircle2 className="w-8 h-8" style={{ color: GOLD }} />
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-[#0A1628] mb-3">
                  Got it. Thank you.
                </h1>
                <p className="text-[#0A1628]/70 mb-6 leading-relaxed" data-testid="text-thanks">
                  We'll review your story within a few business days. Once it's approved, we'll
                  email you at <span className="font-semibold">{form.email}</span> to set up your{" "}
                  <span className="font-semibold">1-year Pro free</span>.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Link href="/">
                    <Button
                      className="font-bold h-11 px-6"
                      style={{ background: GOLD, color: NAVY }}
                      data-testid="button-home"
                    >
                      Back to homepage <ArrowRight className="w-4 h-4 ml-1.5" />
                    </Button>
                  </Link>
                  <Link href="/cleanbi-explorer">
                    <Button variant="outline" className="font-semibold h-11 px-6" data-testid="button-explorer">
                      Score another address
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </section>
        </main>
      </>
    );
  }

  return (
    <>
      <SEO
        title="Share Your Story — Get 1 Year of WashBizHub Pro Free"
        description="Tell other operators how WashBizHub helped you score, buy, or run a laundromat. Approved stories get 1 year of Pro free."
        canonicalUrl="/share-your-story"
      />

      <main className="min-h-screen bg-background">
        {/* Hero */}
        <section className="relative overflow-hidden" style={{ background: NAVY }}>
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 text-center">
            <Badge
              className="mb-4 border"
              style={{
                background: `${GOLD}20`,
                color: GOLD,
                borderColor: `${GOLD}40`,
              }}
              data-testid="badge-incentive"
            >
              <Gift className="w-3.5 h-3.5 mr-1.5" /> 1 Year of Pro Free for Approved Stories
            </Badge>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4 leading-tight">
              Share your story.
              <span className="block mt-1" style={{ color: GOLD }}>
                Help the next operator.
              </span>
            </h1>
            <p className="text-base sm:text-lg text-white/75 max-w-xl mx-auto leading-relaxed">
              Did WashBizHub help you avoid a bad deal, find a good one, or run your stores
              better? Tell us in your own words. Approved stories run on the homepage with full
              credit — and earn you a year of Pro on us.
            </p>
          </div>
        </section>

        {/* Form */}
        <section className="px-4 sm:px-6 py-10 sm:py-14">
          <div className="max-w-2xl mx-auto">
            <Card>
              <CardContent className="p-6 sm:p-8">
                <form onSubmit={handleSubmit} className="space-y-5" data-testid="form-share-story">
                  {/* Name + business */}
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="displayName" className="text-sm font-semibold">
                        Your name <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="displayName"
                        value={form.displayName}
                        onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                        placeholder="e.g. Sam Patel"
                        required
                        maxLength={64}
                        className="mt-1.5"
                        data-testid="input-display-name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="business" className="text-sm font-semibold">
                        Business / store name
                      </Label>
                      <Input
                        id="business"
                        value={form.business}
                        onChange={(e) => setForm({ ...form, business: e.target.value })}
                        placeholder="e.g. Sunshine Laundry"
                        maxLength={120}
                        className="mt-1.5"
                        data-testid="input-business"
                      />
                    </div>
                  </div>

                  {/* City + email */}
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="cityState" className="text-sm font-semibold">
                        City, State
                      </Label>
                      <Input
                        id="cityState"
                        value={form.cityState}
                        onChange={(e) => setForm({ ...form, cityState: e.target.value })}
                        placeholder="e.g. Tampa, FL"
                        maxLength={64}
                        className="mt-1.5"
                        data-testid="input-city-state"
                      />
                    </div>
                    <div>
                      <Label htmlFor="email" className="text-sm font-semibold">
                        Email <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="you@yourbusiness.com"
                        required
                        maxLength={255}
                        className="mt-1.5"
                        data-testid="input-email"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        For Pro-trial setup only. Never published.
                      </p>
                    </div>
                  </div>

                  {/* Star rating */}
                  <div>
                    <Label className="text-sm font-semibold">
                      How would you rate WashBizHub? <span className="text-red-500">*</span>
                    </Label>
                    <div className="flex items-center gap-1 mt-2">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setForm({ ...form, rating: n })}
                          className="hover-elevate p-1 rounded-md"
                          aria-label={`${n} star${n > 1 ? "s" : ""}`}
                          data-testid={`button-rating-${n}`}
                        >
                          <Star
                            className="w-7 h-7"
                            style={{
                              fill: n <= form.rating ? GOLD : "transparent",
                              color: n <= form.rating ? GOLD : "#cbd5e1",
                            }}
                          />
                        </button>
                      ))}
                      <span className="ml-2 text-sm text-muted-foreground">
                        {form.rating}/5
                      </span>
                    </div>
                  </div>

                  {/* Quote */}
                  <div>
                    <Label htmlFor="quote" className="text-sm font-semibold">
                      Your story <span className="text-red-500">*</span>
                    </Label>
                    <Textarea
                      id="quote"
                      value={form.quote}
                      onChange={(e) => setForm({ ...form, quote: e.target.value })}
                      placeholder="What happened? E.g. 'CLEANBI flagged a deal I was about to offer $480K on — turned out the next-best block had a better grade and the seller dropped $60K when I showed him the comparison.' Specific stories help other operators most."
                      required
                      minLength={40}
                      maxLength={2000}
                      rows={6}
                      className="mt-1.5 resize-y"
                      data-testid="input-quote"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      {form.quote.length}/2000 characters · Specific numbers and outcomes are
                      most useful.
                    </p>
                  </div>

                  {/* Photo URL */}
                  <div>
                    <Label htmlFor="photoUrl" className="text-sm font-semibold">
                      Photo URL <span className="text-muted-foreground font-normal">(optional)</span>
                    </Label>
                    <Input
                      id="photoUrl"
                      type="url"
                      value={form.photoUrl}
                      onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
                      placeholder="https://drive.google.com/... or LinkedIn photo URL"
                      maxLength={500}
                      className="mt-1.5"
                      data-testid="input-photo-url"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      A headshot or business photo helps your story land. Paste a public link
                      from Google Drive, LinkedIn, or Imgur.
                    </p>
                  </div>

                  {/* Consent */}
                  <div className="flex items-start gap-3 p-4 rounded-lg bg-muted/40 border">
                    <Checkbox
                      id="consent"
                      checked={form.consent}
                      onCheckedChange={(v) => setForm({ ...form, consent: v === true })}
                      className="mt-0.5"
                      data-testid="checkbox-consent"
                    />
                    <Label htmlFor="consent" className="text-sm font-normal leading-snug cursor-pointer">
                      I'm a real WashBizHub customer and I'm happy for my name, business, photo,
                      and story above to be published on WashBizHub's homepage and marketing
                      pages. I understand a year of Pro is awarded once my story is approved.
                    </Label>
                  </div>

                  <Button
                    type="submit"
                    disabled={mutation.isPending}
                    className="w-full font-bold h-12 text-base"
                    style={{ background: GOLD, color: NAVY }}
                    data-testid="button-submit"
                  >
                    {mutation.isPending ? "Submitting…" : "Submit my story"}
                  </Button>

                  <p className="text-xs text-muted-foreground text-center flex items-center justify-center gap-1.5">
                    <Shield className="w-3 h-3" />
                    We review every submission. Nothing is published without your consent.
                  </p>
                </form>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>
    </>
  );
}
