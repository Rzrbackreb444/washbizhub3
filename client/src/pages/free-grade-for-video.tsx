import { useState, useEffect, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { CheckCircle2, Video, Award, Clock, ShieldCheck, ArrowRight, Sparkles, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const NAVY = "#0A1628";
const GOLD = "#C8A661";

interface FormState {
  name: string;
  email: string;
  phone: string;
  cityState: string;
  addressToScore: string;
  storesOwned: string;
  notes: string;
  promoCode: string;
}

const EMPTY: FormState = {
  name: "",
  email: "",
  phone: "",
  cityState: "",
  addressToScore: "",
  storesOwned: "0",
  notes: "",
  promoCode: "",
};

export default function FreeGradeForVideoPage() {
  const { toast } = useToast();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [promoFromLink, setPromoFromLink] = useState(false);
  const [submitted, setSubmitted] = useState<{
    id: number;
    uploadToken: string | null;
    name: string;
    addressToScore: string;
    duplicate: boolean;
  } | null>(null);

  // Pre-fill promo from ?promo=XYZ so FB-group / email links land users
  // straight into a usable form. Required field stays visible (honesty)
  // but a small hint shows it was auto-applied from their link.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const code = (params.get("promo") || params.get("code") || "").trim().toUpperCase();
    if (code.length >= 3) {
      setForm((s) => ({ ...s, promoCode: code }));
      setPromoFromLink(true);
    }
  }, []);

  const mutation = useMutation({
    mutationFn: async (payload: FormState) => {
      const body = {
        name: payload.name.trim(),
        email: payload.email.trim(),
        phone: payload.phone.trim() || undefined,
        cityState: payload.cityState.trim() || undefined,
        addressToScore: payload.addressToScore.trim(),
        storesOwned: Number(payload.storesOwned) || 0,
        source: "fb-group",
        notes: payload.notes.trim() || undefined,
        promoCode: payload.promoCode.trim().toUpperCase() || undefined,
      };
      const res = await apiRequest("POST", "/api/free-grade-for-video", body);
      const json = await res.json();
      return { ...json, _name: body.name, _addressToScore: body.addressToScore };
    },
    onSuccess: (data) => {
      setSubmitted({
        id: data.id,
        uploadToken: data.uploadToken || null,
        name: data._name,
        addressToScore: data._addressToScore,
        duplicate: !!data.duplicate,
      });
      toast({
        title: data.duplicate ? "We've got you" : "Request received",
        description: data.message || "Check your email for next steps.",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Couldn't submit",
        description: err?.message || "Please try again in a moment.",
        variant: "destructive",
      });
    },
  });

  const update = (field: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((s) => ({ ...s, [field]: e.target.value }));

  const valid =
    form.name.trim().length >= 2 &&
    /\S+@\S+\.\S+/.test(form.email.trim()) &&
    form.addressToScore.trim().length >= 8 &&
    form.promoCode.trim().length >= 3;

  return (
    <>
      <Helmet>
        {/* SEO/OG meta is owned by server/ssr-meta.ts (authoritative SSR
            layer). Per-page client Helmet only needs noindex (this page is
            promo-only, not for organic search) — registry sets robots too,
            this is belt-and-suspenders. */}
        <title>Free $99 CLEANBI Score for Honest Video Feedback | WashBizHub</title>
        <meta name="robots" content="noindex,follow" />
      </Helmet>

      <div className="min-h-screen" style={{ backgroundColor: NAVY }}>
        {/* HERO */}
        <section className="relative overflow-hidden border-b border-white/5">
          <div className="absolute inset-0 bg-gradient-to-br from-[#0A1628] via-[#0A1628] to-[#0A1628]/80" />
          <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full bg-[#C8A661]/8 blur-3xl pointer-events-none" />

          <div className="relative max-w-6xl mx-auto px-6 lg:px-8 py-16 md:py-24">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="grid lg:grid-cols-2 gap-12 items-center"
            >
              <div>
                <Badge variant="outline" className="mb-5 border-[#C8A661]/40 text-[#C8A661] bg-[#C8A661]/10">
                  <Sparkles className="w-3 h-3 mr-1.5" />
                  Limited — for laundromat operators only
                </Badge>
                <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight tracking-tight">
                  Get a <span style={{ color: GOLD }}>free $99 CLEANBI report</span> on any address you want.
                </h1>
                <p className="text-lg md:text-xl text-white/70 mt-6 leading-relaxed">
                  In exchange: a <strong className="text-white">60-second honest video</strong> on your phone
                  about what you got out of it. No script, no production, no edit — just real.
                </p>

                <div className="mt-8 grid grid-cols-2 gap-4 max-w-md">
                  <Stat label="Factors analyzed" value="17" />
                  <Stat label="Report in your inbox" value="~2–3 min" />
                </div>

                <div className="mt-8 flex flex-wrap gap-3 text-sm text-white/60">
                  <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" /> Real US address</span>
                  <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" /> Honest review (good or bad)</span>
                  <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" /> One per email</span>
                </div>
              </div>

              {/* FORM CARD */}
              <Card className="bg-[#0A1628]/80 border-[#C8A661]/30 backdrop-blur-sm" data-testid="card-fgfv-form">
                <CardContent className="p-6 md:p-8">
                  {submitted ? (
                    <InlineUploadStep
                      submitted={submitted}
                      onReset={() => { setForm(EMPTY); setSubmitted(null); }}
                    />
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!valid || mutation.isPending) return;
                        mutation.mutate(form);
                      }}
                      className="space-y-4"
                      data-testid="form-fgfv"
                    >
                      <h2 className="text-xl font-bold text-white mb-1">Claim your free report</h2>
                      <p className="text-sm text-white/50 mb-4">Takes 30 seconds.</p>

                      <Field id="fgfv-name" label="Your name *">
                        <Input
                          id="fgfv-name"
                          value={form.name}
                          onChange={update("name")}
                          placeholder="Mike Thompson"
                          autoComplete="name"
                          className="bg-white/5 border-white/10 text-white placeholder:text-white/30"
                          data-testid="input-fgfv-name"
                          required
                        />
                      </Field>

                      <Field id="fgfv-email" label="Email *">
                        <Input
                          id="fgfv-email"
                          type="email"
                          value={form.email}
                          onChange={update("email")}
                          placeholder="you@example.com"
                          autoComplete="email"
                          className="bg-white/5 border-white/10 text-white placeholder:text-white/30"
                          data-testid="input-fgfv-email"
                          required
                        />
                      </Field>

                      <div className="grid grid-cols-2 gap-3">
                        <Field id="fgfv-phone" label="Phone (for video coord.)">
                          <Input
                            id="fgfv-phone"
                            value={form.phone}
                            onChange={update("phone")}
                            placeholder="555-555-1234"
                            autoComplete="tel"
                            className="bg-white/5 border-white/10 text-white placeholder:text-white/30"
                            data-testid="input-fgfv-phone"
                          />
                        </Field>
                        <Field id="fgfv-stores" label="Stores you own">
                          <Input
                            id="fgfv-stores"
                            type="number"
                            min="0"
                            max="500"
                            value={form.storesOwned}
                            onChange={update("storesOwned")}
                            className="bg-white/5 border-white/10 text-white placeholder:text-white/30"
                            data-testid="input-fgfv-stores"
                          />
                        </Field>
                      </div>

                      <Field id="fgfv-address" label="Address you want scored *">
                        <Input
                          id="fgfv-address"
                          value={form.addressToScore}
                          onChange={update("addressToScore")}
                          placeholder="1234 Main St, Phoenix, AZ 85001"
                          className="bg-white/5 border-white/10 text-white placeholder:text-white/30"
                          data-testid="input-fgfv-address"
                          required
                        />
                      </Field>

                      <Field id="fgfv-promo" label="Promo code *">
                        <Input
                          id="fgfv-promo"
                          value={form.promoCode}
                          onChange={(e) => { setForm((s) => ({ ...s, promoCode: e.target.value.toUpperCase() })); setPromoFromLink(false); }}
                          placeholder="From the FB group or your invite link"
                          className="bg-white/5 border-white/10 text-white placeholder:text-white/30 tracking-wider font-mono uppercase"
                          data-testid="input-fgfv-promo"
                          required
                        />
                        {promoFromLink ? (
                          <p className="text-xs text-emerald-400/80 mt-1 flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> Code applied from your invite link
                          </p>
                        ) : (
                          <p className="text-xs text-white/40 mt-1">
                            No code? Grab one in the{" "}
                            <a
                              href="https://www.facebook.com/groups/laundromatowners"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#C8A661] hover:underline"
                              data-testid="link-fgfv-fb-group"
                            >
                              WashBizHub Facebook group
                            </a>
                            .
                          </p>
                        )}
                      </Field>

                      <Field id="fgfv-notes" label="Anything we should know? (optional)">
                        <Textarea
                          id="fgfv-notes"
                          value={form.notes}
                          onChange={update("notes")}
                          placeholder="e.g. evaluating against my existing store 5 mi away"
                          rows={2}
                          className="bg-white/5 border-white/10 text-white placeholder:text-white/30 resize-none"
                          data-testid="textarea-fgfv-notes"
                        />
                      </Field>

                      <Button
                        type="submit"
                        disabled={!valid || mutation.isPending}
                        className="w-full font-semibold"
                        style={{ backgroundColor: GOLD, color: NAVY }}
                        data-testid="button-fgfv-submit"
                      >
                        {mutation.isPending ? "Submitting…" : "Send my free report"}
                        <ArrowRight className="h-4 w-4 ml-2" />
                      </Button>

                      <p className="text-xs text-white/40 text-center mt-2">
                        Report lands in your inbox in ~2–3 minutes. By submitting you agree to record one
                        ~60-second honest video after receiving the report.
                      </p>
                    </form>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="py-16 md:py-20 border-b border-white/5">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold text-white">How this works</h2>
              <p className="text-white/60 mt-3">Three steps. No catch.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              <Step
                num="1"
                icon={<Award className="h-6 w-6" style={{ color: GOLD }} />}
                title="Tell us the address"
                body="Any US address you're considering — yours or one you're about to buy. We'll personally pull the full $99 CLEANBI report."
              />
              <Step
                num="2"
                icon={<Clock className="h-6 w-6" style={{ color: GOLD }} />}
                title="Report in your inbox in ~2–3 minutes"
                body="Full PDF: 17-factor breakdown, demographics, competition, revenue projection — same report paying customers get ($49 retail)."
              />
              <Step
                num="3"
                icon={<Video className="h-6 w-6" style={{ color: GOLD }} />}
                title="Send a 60-second video"
                body="Selfie-mode on your phone. Tell other owners what you found useful and whether you'd recommend it. That's it."
              />
            </div>
          </div>
        </section>

        {/* TRUST */}
        <section className="py-16 md:py-20">
          <div className="max-w-4xl mx-auto px-6 lg:px-8 text-center">
            <ShieldCheck className="h-10 w-10 mx-auto mb-4" style={{ color: GOLD }} />
            <h2 className="text-2xl md:text-3xl font-bold text-white">Why we're doing this</h2>
            <p className="text-white/70 mt-4 leading-relaxed">
              Every B2B platform claims testimonials. We'd rather show you 50 real laundromat owners on
              video saying exactly what they thought — including the parts they didn't like. We give you
              a $99 report. You give us 60 honest seconds. Both sides get something real.
            </p>
            <p className="text-white/40 mt-6 text-sm">
              Limited to one per person. We reserve the right to decline anything obviously fake or off-purpose.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-white/5 border border-white/10 p-4">
      <div className="text-2xl font-bold" style={{ color: GOLD }}>{value}</div>
      <div className="text-xs text-white/50 mt-1">{label}</div>
    </div>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-medium text-white/70">{label}</Label>
      {children}
    </div>
  );
}

function Step({ num, icon, title, body }: { num: string; icon: React.ReactNode; title: string; body: string }) {
  return (
    <Card className="bg-white/5 border-white/10">
      <CardContent className="p-6">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-[#C8A661]/15 border border-[#C8A661]/30 flex items-center justify-center font-bold" style={{ color: GOLD }}>
            {num}
          </div>
          {icon}
        </div>
        <h3 className="text-white font-semibold mb-2">{title}</h3>
        <p className="text-sm text-white/60 leading-relaxed">{body}</p>
      </CardContent>
    </Card>
  );
}

function InlineUploadStep({
  submitted,
  onReset,
}: {
  submitted: { id: number; uploadToken: string | null; name: string; addressToScore: string; duplicate: boolean };
  onReset: () => void;
}) {
  const { toast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Duplicate submissions don't get a token (privacy). Tell them to use the email link.
  if (submitted.duplicate || !submitted.uploadToken) {
    return (
      <div className="text-center py-6" data-testid="state-fgfv-duplicate">
        <div className="mx-auto w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mb-5">
          <CheckCircle2 className="h-7 w-7 text-emerald-400" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">We already have your request.</h2>
        <p className="text-white/60 text-sm leading-relaxed">
          Check your email — your upload link is in the confirmation message we sent earlier.
          Once you upload, AI publishes your testimonial within seconds.
        </p>
        <Button variant="ghost" className="mt-6 text-white/60 hover:text-white" onClick={onReset} data-testid="button-fgfv-reset">
          Submit a different address
        </Button>
      </div>
    );
  }

  if (done) {
    return (
      <div className="text-center py-6" data-testid="state-fgfv-uploaded">
        <div className="mx-auto w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mb-5">
          <CheckCircle2 className="h-7 w-7 text-emerald-400" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">Got it — AI is reviewing now.</h2>
        <p className="text-white/70 text-sm leading-relaxed">
          Our AI watches your video and, if it's clear and on-topic, publishes it on washbizhub.com
          within ~30 seconds — verified, with a "Verified Customer" badge. If anything's unclear (silent audio,
          off-topic, etc.), Nick reviews it personally before it goes live. Either way you'll get an email,
          plus your full CLEANBI report shortly.
        </p>
        <Button variant="ghost" className="mt-6 text-white/60 hover:text-white" onClick={onReset} data-testid="button-fgfv-reset">
          Submit another address
        </Button>
      </div>
    );
  }

  const handleUpload = () => {
    if (!file) return;
    // Client-side guard so users don't waste a 200MB upload before seeing 413.
    const MAX_BYTES = 200 * 1024 * 1024;
    if (file.size > MAX_BYTES) {
      toast({
        title: "Video too large",
        description: `That file is ${(file.size / 1024 / 1024).toFixed(0)} MB. Please record a shorter clip (60-90s is plenty) or use a lower-resolution setting on your phone — max is 200 MB.`,
        variant: "destructive",
      });
      return;
    }
    if (!file.type.startsWith("video/")) {
      toast({ title: "Not a video file", description: "Please choose a video (mp4, mov, etc.).", variant: "destructive" });
      return;
    }
    setUploading(true);
    setProgress(0);
    const xhr = new XMLHttpRequest();
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      setUploading(false);
      try {
        const data = JSON.parse(xhr.responseText || "{}");
        if (xhr.status >= 200 && xhr.status < 300 && data.success) {
          setDone(true);
          toast({ title: "Video received — going live in seconds." });
        } else {
          toast({
            title: "Upload failed",
            description: data.error || `HTTP ${xhr.status}`,
            variant: "destructive",
          });
        }
      } catch {
        toast({ title: "Upload failed", description: `HTTP ${xhr.status}`, variant: "destructive" });
      }
    };
    xhr.onerror = () => {
      setUploading(false);
      toast({ title: "Upload failed", description: "Network error", variant: "destructive" });
    };
    const fd = new FormData();
    fd.append("video", file);
    xhr.open(
      "POST",
      `/api/free-grade-for-video/upload/${submitted.id}?token=${encodeURIComponent(submitted.uploadToken!)}`,
    );
    xhr.send(fd);
  };

  return (
    <div className="space-y-5" data-testid="state-fgfv-upload">
      <div className="flex items-start gap-3">
        <div className="mx-auto w-10 h-10 shrink-0 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
          <CheckCircle2 className="h-5 w-5 text-emerald-400" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">You're in, {submitted.name.split(" ")[0]}.</h2>
          <p className="text-sm text-white/60 mt-1">
            Your CLEANBI report on <span className="text-[#C8A661]">{submitted.addressToScore}</span> is being
            generated and will arrive by email shortly.
          </p>
        </div>
      </div>

      <div className="bg-[#C8A661]/8 border border-[#C8A661]/30 rounded-md p-4 space-y-3">
        <div className="text-sm font-semibold text-[#C8A661]">Now record your 60-second video — cover these 4 things:</div>
        <ol className="text-sm text-white/85 space-y-1.5 list-decimal list-inside">
          <li>Your <strong>name</strong>, the <strong>city/state</strong> you operate in, and how many stores you own.</li>
          <li>What you used the <strong>CLEANBI report</strong> for.</li>
          <li>One specific thing the report told you that you <strong>didn't already know</strong>.</li>
          <li>Whether you'd <strong>recommend WashBizHub</strong> to other operators.</li>
        </ol>
        <div className="text-xs text-white/55 pt-1 border-t border-white/10">
          Vertical or horizontal is fine. 60–90 seconds is the sweet spot. AI reviews it on upload and publishes within seconds — no human edits, no waiting.
        </div>
      </div>

      <div className="border-2 border-dashed border-white/20 rounded-lg p-5 text-center">
        <input
          ref={fileRef}
          type="file"
          accept="video/*"
          capture="user"
          className="hidden"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          data-testid="input-fgfv-video"
        />
        {!file ? (
          <Button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90"
            data-testid="button-fgfv-pick"
          >
            <Upload className="h-4 w-4 mr-2" /> Record or choose video
          </Button>
        ) : (
          <div className="space-y-3">
            <div className="text-sm text-white/80 truncate" data-testid="text-fgfv-filename">
              {file.name} <span className="text-white/40">({(file.size / 1024 / 1024).toFixed(1)} MB)</span>
            </div>
            {uploading ? (
              <div className="space-y-2">
                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-[#C8A661] transition-all" style={{ width: `${progress}%` }} />
                </div>
                <div className="text-xs text-white/60">{progress}%</div>
              </div>
            ) : (
              <div className="flex gap-2 justify-center flex-wrap">
                <Button variant="outline" size="sm" onClick={() => setFile(null)} data-testid="button-fgfv-clear">
                  Pick a different file
                </Button>
                <Button
                  onClick={handleUpload}
                  className="bg-[#C8A661] text-[#0A1628] hover:bg-[#C8A661]/90"
                  data-testid="button-fgfv-upload"
                >
                  <Upload className="h-4 w-4 mr-2" /> Upload video
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="text-xs text-center text-white/40">
        Prefer to upload later? We also emailed you a private link.
      </div>
    </div>
  );
}
