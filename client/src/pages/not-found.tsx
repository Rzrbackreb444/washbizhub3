import { useEffect } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Home, MessageSquare } from "lucide-react";
import { SEO } from "@/components/SEO";

export default function NotFound() {
  useEffect(() => {
    // Ping the 404 tracker so admins can see broken inbound links and add 301s.
    // Fire-and-forget — never block render or break the page if it fails.
    // Send pathname only (no query/hash) so sensitive tokens/emails in URLs
    // never leave the browser, and per-path aggregation stays clean.
    try {
      const path = window.location.pathname;
      fetch("/api/track-404", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // ignore
    }
  }, []);

  return (
    <div className="min-h-screen w-full flex items-center justify-center" style={{ background: "#0A1628" }}>
      <SEO
        title="Page Not Found — WashBizHub"
        description="The page you're looking for doesn't exist or has been moved. Visit WashBizHub for laundromat industry tools, market analysis, and business intelligence."
      />
      <div className="text-center px-6 max-w-md">
        <div className="text-5xl sm:text-7xl font-extrabold mb-2" style={{ color: "#C8A661" }}>404</div>
        <h1 className="text-2xl font-bold text-white mb-3" data-testid="text-404-title">Page Not Found</h1>
        <p className="text-white/50 text-sm mb-8 leading-relaxed" data-testid="text-404-description">
          The page you're looking for doesn't exist or has been moved. Let's get you back on track.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 flex-wrap">
          <Link href="/">
            <Button style={{ background: "#C8A661", color: "#0A1628" }} data-testid="button-404-home">
              <Home className="w-4 h-4 mr-2" /> Back to Home
            </Button>
          </Link>
          <Link href="/cleanbi-auto">
            <Button variant="outline" className="border-white/20 text-white" data-testid="button-404-cleanbi">
              Try CLEANBI Score
            </Button>
          </Link>
          <Link href="/contact">
            <Button variant="ghost" className="text-white/80 hover:text-white" data-testid="button-404-contact">
              <MessageSquare className="w-4 h-4 mr-2" /> Contact Us
            </Button>
          </Link>
        </div>
        <p className="text-white/30 text-xs mt-6">
          Need help right now? Email{" "}
          <a href="mailto:info@washbizhub.com" className="text-[#C8A661] hover:underline" data-testid="link-404-email">
            info@washbizhub.com
          </a>
        </p>
      </div>
    </div>
  );
}
