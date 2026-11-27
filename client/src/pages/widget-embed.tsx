import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { Copy, Check, Code, Globe, Key, Zap, ChevronRight, Link2, Smartphone, Palette, ShieldCheck, Handshake, Building2, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";

function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast({ title: "Copied to clipboard" });
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <Button size="icon" variant="ghost" onClick={copy} className="h-7 w-7 shrink-0" data-testid="button-copy-code" aria-label="Confirm">
      {copied ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5 text-white/50" />}
    </Button>
  );
}

function CodeBlock({ code, lang = "html" }: { code: string; lang?: string }) {
  return (
    <div className="relative bg-[#060e1a] border border-[#C8A661]/15 rounded-md overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/5">
        <span className="text-white/30 text-xs">{lang}</span>
        <CopyButton text={code} />
      </div>
      <pre className="p-4 text-xs text-green-300 overflow-x-auto whitespace-pre-wrap leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

const DEMO_ADDRESS = "3400 N Lincoln Ave, Chicago, IL 60657";

const iframeCode = (address: string, apiKey: string) =>
  `<iframe
  src="https://washbizhub.com/widget/cleanbi?address=${encodeURIComponent(address)}&key=${apiKey}"
  width="320"
  height="420"
  frameborder="0"
  scrolling="no"
  style="border-radius:8px; overflow:hidden;"
  title="CLEANBI Location Score"
></iframe>`;

const jsCode = (address: string, apiKey: string) =>
  `<div id="cleanbi-widget"></div>
<script>
(function() {
  var iframe = document.createElement('iframe');
  iframe.src = 'https://washbizhub.com/widget/cleanbi'
    + '?address=${encodeURIComponent(address)}'
    + '&key=${apiKey}';
  iframe.width = '320';
  iframe.height = '420';
  iframe.style.border = 'none';
  iframe.style.borderRadius = '8px';
  iframe.scrolling = 'no';
  document.getElementById('cleanbi-widget').appendChild(iframe);
})();
</script>`;

export default function WidgetEmbedPage() {
  const { user, isAuthenticated } = useAuth();
  const [address, setAddress] = useState(DEMO_ADDRESS);
  const [demoKey, setDemoKey] = useState("demo");
  const [newKeyName, setNewKeyName] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: keys = [] } = useQuery<any[]>({
    queryKey: ["/api/widget/keys"],
    enabled: isAuthenticated,
  });

  const generateKey = useMutation({
    mutationFn: () => apiRequest("POST", "/api/widget/keys", { keyName: newKeyName || "My Widget" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/widget/keys"] });
      setNewKeyName("");
      toast({ title: "API key generated" });
    },
    onError: () => toast({ title: "Error generating key", variant: "destructive" }),
  });

  const deleteKey = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/widget/keys/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/widget/keys"] });
      toast({ title: "Key deleted" });
    },
  });

  const activeKey = keys.find((k: any) => k.active)?.key || demoKey;

  return (
    <>
      <Helmet>
        <title>Embed CLEANBI Score Card Widget | Free Laundromat Location Intelligence — WashBizHub</title>
        <meta name="description" content="Embed the CLEANBI Score Card widget on any website. Show real-time laundromat location scores — perfect for brokers, real estate agents, and laundromat operators. Free API key included." />
        <link rel="canonical" href="https://washbizhub.com/widget" />
      </Helmet>

      <div className="min-h-screen bg-[#09152B]">
        {/* Hero */}
        <div className="bg-gradient-to-b from-[#0A1628] to-[#09152B] border-b border-[#C8A661]/20 py-12 px-4">
          <div className="max-w-5xl mx-auto">
            <nav className="flex items-center gap-2 text-xs text-white/40 mb-6">
              <Link href="/" className="hover:text-white/60">Home</Link>
              <ChevronRight className="h-3 w-3" />
              <span className="text-white/70">Embeddable Widget</span>
            </nav>
            <div className="flex flex-wrap gap-2 mb-4">
              <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30 text-xs">Free to Embed</Badge>
              <Badge className="bg-green-500/15 text-green-400 border-transparent text-xs">320×420px</Badge>
              <Badge className="bg-white/10 text-white/60 border-transparent text-xs">iframe + JS snippet</Badge>
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-3" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
              CLEANBI™ Score Card — Embeddable Widget
            </h1>
            <p className="text-white/60 text-base max-w-2xl leading-relaxed">
              Add real-time laundromat location intelligence to your broker site, listing page, or property analysis portal. 
              One snippet. Any address. Zero coding required.
            </p>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 py-10">
          <div className="grid lg:grid-cols-2 gap-8 mb-10">
            {/* Live Preview */}
            <div>
              <h2 className="text-white font-bold text-lg mb-4">Live Preview</h2>
              <div className="mb-4">
                <label className="text-white/50 text-xs block mb-1.5">Preview Address</label>
                <Input
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  placeholder="Enter any address..."
                  className="bg-[#0A1628] border-[#C8A661]/20 text-white text-sm"
                  data-testid="input-preview-address"
                />
              </div>
              <div className="flex justify-center bg-[#060e1a] border border-[#C8A661]/15 rounded-md p-6">
                <iframe
                  src={`/widget/cleanbi?address=${encodeURIComponent(address)}&key=demo`}
                  width="320"
                  height="420"
                  style={{ border: "none", borderRadius: "8px", overflow: "hidden" }}
                  title="CLEANBI Widget Preview"
                />
              </div>
              <p className="text-white/30 text-xs text-center mt-3">Live preview using demo key — register for a real API key below</p>
            </div>

            {/* Features */}
            <div>
              <h2 className="text-white font-bold text-lg mb-4">What Brokers Love About It</h2>
              <div className="space-y-3 mb-6">
                {[
                  { Icon: Zap, title: "Instant credibility", desc: "Show sophisticated location analysis — not just a map pin — on every listing page" },
                  { Icon: Link2, title: "Backlinks that scale", desc: "Every embed links back to WashBizHub, building domain authority across broker networks" },
                  { Icon: Smartphone, title: "Mobile-responsive", desc: "320×420px fits perfectly in any sidebar, blog post, or mobile-first listing page" },
                  { Icon: Key, title: "Your own API key", desc: "Rate-limited at 50 requests/day on the free tier — upgrade for higher limits" },
                  { Icon: Palette, title: "Light + dark themes", desc: "Add ?theme=light for white backgrounds or omit for the default navy dark theme" },
                  { Icon: ShieldCheck, title: "No data stored", desc: "We don't collect visitor data through the widget — fully GDPR compliant" },
                ].map(({ Icon, title, desc }) => (
                  <div key={title} className="flex items-start gap-3 p-3 bg-[#0A1628] border border-[#C8A661]/10 rounded-md">
                    <Icon className="h-4 w-4 shrink-0 mt-0.5 text-[#C8A661]" />
                    <div>
                      <p className="text-white font-semibold text-sm">{title}</p>
                      <p className="text-white/50 text-xs mt-0.5">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Embed Code */}
          <div className="mb-10">
            <h2 className="text-white font-bold text-xl mb-6 flex items-center gap-2">
              <Code className="h-5 w-5 text-[#C8A661]" /> Embed Code
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Globe className="h-4 w-4 text-[#C8A661]" />
                  <h3 className="text-white font-semibold text-sm">Option 1: iframe (recommended)</h3>
                </div>
                <CodeBlock code={iframeCode(address, activeKey)} />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Zap className="h-4 w-4 text-[#C8A661]" />
                  <h3 className="text-white font-semibold text-sm">Option 2: JavaScript snippet</h3>
                </div>
                <CodeBlock code={jsCode(address, activeKey)} lang="javascript" />
              </div>
            </div>

            <div className="mt-4 p-4 bg-[#0A1628] border border-[#C8A661]/20 rounded-md">
              <p className="text-white/60 text-sm">
                <strong className="text-[#C8A661]">Theme options:</strong> Add <code className="bg-white/5 px-1 rounded text-xs">?theme=light</code> for a white background. 
                Add <code className="bg-white/5 px-1 rounded text-xs">?theme=dark</code> (default) for the Navy dark theme.
                The widget is always 320×420px.
              </p>
            </div>
          </div>

          {/* API Key Management */}
          <Card className="bg-[#0A1628] border-[#C8A661]/20 mb-10">
            <CardHeader>
              <CardTitle className="text-white text-lg flex items-center gap-2">
                <Key className="h-5 w-5 text-[#C8A661]" /> Your API Keys
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!isAuthenticated ? (
                <div className="text-center py-6">
                  <p className="text-white/60 text-sm mb-4">Sign in to generate your personal API key and get 50 requests/day free.</p>
                  <Link href="/sign-in">
                    <Button className="bg-[#C8A661] text-[#0A1628] font-bold">Sign In to Get API Key</Button>
                  </Link>
                </div>
              ) : (
                <>
                  <div className="flex gap-3 mb-6">
                    <Input
                      value={newKeyName}
                      onChange={e => setNewKeyName(e.target.value)}
                      placeholder="Key name (e.g. My Broker Site)"
                      className="bg-white/5 border-white/10 text-white text-sm flex-1"
                      data-testid="input-key-name"
                    />
                    <Button
                      onClick={() => generateKey.mutate()}
                      disabled={generateKey.isPending}
                      className="bg-[#C8A661] text-[#0A1628] font-bold shrink-0"
                      data-testid="button-generate-key"
                    >
                      {generateKey.isPending ? "Generating..." : "Generate Key"}
                    </Button>
                  </div>

                  {keys.length === 0 ? (
                    <p className="text-white/40 text-sm text-center py-4">No API keys yet. Generate your first key above.</p>
                  ) : (
                    <div className="space-y-3">
                      {keys.map((k: any) => (
                        <div key={k.id} className="flex items-center gap-3 p-3 bg-white/5 border border-white/10 rounded-md">
                          <div className="flex-1 min-w-0">
                            <p className="text-white text-sm font-medium">{k.keyName}</p>
                            <p className="text-white/40 text-xs font-mono truncate">{k.key}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-white/50 text-xs">{k.usageCount} uses</p>
                            <Badge className={`text-xs border-transparent ${k.active ? "bg-green-500/15 text-green-400" : "bg-red-500/15 text-red-400"}`}>
                              {k.active ? "Active" : "Inactive"}
                            </Badge>
                          </div>
                          <CopyButton text={k.key} />
                          <Button
                            size="icon" aria-label="Delete embed key"
                            variant="ghost"
                            onClick={() => deleteKey.mutate(k.id)}
                            className="h-7 w-7 text-red-400/60 hover:text-red-400 shrink-0"
                            data-testid={`button-delete-key-${k.id}`}
                          >
                            ×
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                  <p className="text-white/30 text-xs mt-4">Free tier: 50 widget loads/day per key. Need higher limits? <Link href="/pricing" className="text-[#C8A661] hover:underline">Upgrade to Pro</Link>.</p>
                </>
              )}
            </CardContent>
          </Card>

          {/* Use Cases */}
          <div className="mb-10">
            <h2 className="text-white font-bold text-xl mb-6">Who's Using the CLEANBI Widget</h2>
            <div className="grid sm:grid-cols-3 gap-4">
              {[
                { title: "Business Brokers", desc: "Embed on listing pages to show CLEANBI scores for laundromats you're representing. Differentiate your listings from the competition.", Icon: Handshake },
                { title: "Commercial Real Estate", desc: "Add location intelligence to retail space listings, helping laundromat operators evaluate new lease locations from your site.", Icon: Building2 },
                { title: "Laundromat Operators", desc: "Show your store's CLEANBI score on your own website to demonstrate the quality of your location to potential wash-dry-fold customers.", Icon: Sparkles },
              ].map(({ title, desc, Icon }) => (
                <Card key={title} className="bg-[#0A1628] border-[#C8A661]/15">
                  <CardContent className="p-5">
                    <Icon className="h-6 w-6 text-[#C8A661] mb-3" />
                    <h3 className="text-white font-bold text-sm mb-2">{title}</h3>
                    <p className="text-white/55 text-xs leading-relaxed">{desc}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
