import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Upload, CheckCircle2, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function UploadTestimonial() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id") || "";
  const token = params.get("token") || "";

  const [verifying, setVerifying] = useState(true);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [offer, setOffer] = useState<{ name: string; addressToScore: string } | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!id || !token) {
      setVerifyError("Missing id or token in link. Check your fulfillment email and click the upload link again.");
      setVerifying(false);
      return;
    }
    fetch(`/api/free-grade-for-video/upload/${encodeURIComponent(id)}?token=${encodeURIComponent(token)}`)
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
        setOffer({ name: data.name, addressToScore: data.addressToScore });
      })
      .catch((err) => setVerifyError(err.message || "Could not verify upload link"))
      .finally(() => setVerifying(false));
  }, [id, token]);

  const handleUpload = () => {
    if (!file) return;
    setUploading(true);
    setProgress(0);
    const xhr = new XMLHttpRequest();
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      setUploading(false);
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && data.success) {
          setDone(true);
          toast({ title: "Video uploaded — thank you!", description: "We'll review and feature it shortly." });
        } else {
          toast({ title: "Upload failed", description: data.error || `HTTP ${xhr.status}`, variant: "destructive" });
        }
      } catch {
        toast({ title: "Upload failed", description: `HTTP ${xhr.status}`, variant: "destructive" });
      }
    };
    xhr.onerror = () => {
      setUploading(false);
      toast({ title: "Upload failed", description: "Network error", variant: "destructive" });
    };
    xhr.open("POST", `/api/free-grade-for-video/upload/${encodeURIComponent(id)}?token=${encodeURIComponent(token)}`);
    const fd = new FormData();
    fd.append("video", file);
    xhr.send(fd);
  };

  return (
    <div className="min-h-screen bg-[#0A1628] py-12 px-4 flex items-start justify-center">
      <Card className="w-full max-w-xl bg-white/5 border-white/10 text-white">
        <CardHeader>
          <CardTitle className="text-2xl text-[#C8A661]" data-testid="text-upload-title">
            Upload your CLEANBI testimonial video
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {verifying && (
            <div className="flex items-center gap-2 text-white/70" data-testid="status-verifying">
              <Loader2 className="h-4 w-4 animate-spin" /> Verifying your upload link…
            </div>
          )}

          {!verifying && verifyError && (
            <div className="flex items-start gap-3 text-red-300 bg-red-900/20 border border-red-900/40 rounded-md p-4" data-testid="status-error">
              <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
              <div>
                <div className="font-semibold">Link issue</div>
                <div className="text-sm text-red-300/90 mt-1">{verifyError}</div>
                <div className="text-sm text-white/60 mt-3">
                  Email us at <a href="mailto:nick@washbizhub.com" className="underline">nick@washbizhub.com</a> and we'll send a fresh link.
                </div>
              </div>
            </div>
          )}

          {!verifying && offer && !done && (
            <>
              <div className="text-sm text-white/80">
                Hi <strong className="text-white">{offer.name}</strong> — uploading testimonial for{" "}
                <span className="text-[#C8A661]">{offer.addressToScore}</span>.
              </div>
              <div className="text-sm text-white/70 leading-relaxed">
                Record a quick 60-second selfie video on your phone — no script, no editing, just real.
                Once you upload, our AI reviews it and publishes it on washbizhub.com automatically within seconds.
              </div>

              <div className="bg-[#C8A661]/10 border border-[#C8A661]/30 rounded-md p-4 space-y-3">
                <div className="text-sm font-semibold text-[#C8A661]">Cover these 4 things (in any order):</div>
                <ol className="text-sm text-white/85 space-y-2 list-decimal list-inside">
                  <li>Your <strong>name</strong>, the <strong>city/state</strong> you operate in, and how many stores you own (or are looking at).</li>
                  <li>What you used the <strong>CLEANBI report</strong> for — buying decision, valuation, expansion scouting, etc.</li>
                  <li>One specific thing the report <strong>told you that you didn't already know</strong> (a number, a competitor, a demographic insight).</li>
                  <li>Whether you'd <strong>recommend WashBizHub</strong> to other operators — and to whom.</li>
                </ol>
                <div className="text-xs text-white/60 pt-1 border-t border-white/10">
                  Tips: shoot vertical or horizontal (either is fine), good lighting on your face, steady arm or prop the phone up. 60–90 seconds is the sweet spot. We'll never edit your words.
                </div>
              </div>

              <div className="border-2 border-dashed border-white/20 rounded-lg p-6 text-center">
                <input
                  ref={inputRef}
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  data-testid="input-video-file"
                />
                {!file ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => inputRef.current?.click()}
                    className="border-white/20 text-white hover:bg-white/10"
                    data-testid="button-choose-video"
                  >
                    <Upload className="h-4 w-4 mr-2" /> Choose video file
                  </Button>
                ) : (
                  <div className="space-y-2 text-sm">
                    <div className="text-white" data-testid="text-selected-file">{file.name}</div>
                    <div className="text-white/60">{(file.size / 1024 / 1024).toFixed(1)} MB</div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setFile(null);
                        if (inputRef.current) inputRef.current.value = "";
                      }}
                      className="text-white/70 hover:text-white"
                      data-testid="button-clear-file"
                    >
                      Pick a different file
                    </Button>
                  </div>
                )}
              </div>

              {uploading && (
                <div className="space-y-1" data-testid="status-uploading">
                  <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#C8A661] transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <div className="text-xs text-white/60">{progress}% uploaded…</div>
                </div>
              )}

              <Button
                type="button"
                onClick={handleUpload}
                disabled={!file || uploading}
                className="w-full bg-[#C8A661] hover:bg-[#C8A661]/90 text-[#0A1628] font-semibold"
                data-testid="button-submit-video"
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Uploading…
                  </>
                ) : (
                  "Submit testimonial video"
                )}
              </Button>
              <div className="text-xs text-white/50 text-center">200 MB max. MP4, MOV, or WebM.</div>
            </>
          )}

          {done && (
            <div className="text-center space-y-4 py-6" data-testid="status-done">
              <CheckCircle2 className="h-12 w-12 text-[#C8A661] mx-auto" />
              <div className="text-xl font-semibold">Got it — thank you.</div>
              <div className="text-sm text-white/70">
                We'll review and feature your testimonial within a few days.
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => setLocation("/")}
                className="border-white/20 text-white hover:bg-white/10"
                data-testid="button-back-home"
              >
                Back to WashBizHub
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
