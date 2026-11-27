import { memo, useState } from "react";
import { Link } from "wouter";
import {
  Facebook, Mail, Shield, UserCheck, ArrowRight,
  MapPin, Calculator, DollarSign,
  Star, TrendingUp, Zap, Send, MessageSquare, CheckCircle, Quote
} from "lucide-react";
import { OPERATOR_TESTIMONIALS } from "@/lib/operator-testimonials";
import { WEEK_MS, selectTestimonialIndex } from "@/lib/footer-testimonial-rotation";
import { SiLinkedin, SiX, SiTiktok, SiFacebook } from "react-icons/si";
import { Button } from "@/components/ui/button";
import { NewsletterSignup } from "@/components/NewsletterSignup";
import { LazyImage } from "@/components/LazyImage";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import logoUrl from "@assets/wbh-logo-horizontal.png";
import aadvantageLogoUrl from "@assets/als_logo_1763778178009.png";

// ─── Link Data ────────────────────────────────────────────────────────────────

const AADVANTAGE_LINK = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

// Trimmed Nov 2026 per audit: each column max 5 items, dedup overlap (e.g. Compare
// Brands + Size My Equipment + Used Equipment all rolled under Equipment Intelligence;
// "Real Estate Financing" + "Working Capital" + "All Funding Options" rolled under Funding Hub).
// All trimmed routes still live + indexed; just not surfaced in footer.
const buyLinks = [
  { href: "/laundromat-listings", label: "Marketplace",            featured: true },
  { href: "/cleanbi-explorer",    label: "CLEANBI Score — Free", featured: true },
  { href: "/analyze-listing",     label: "Analyze Any Listing" },
  { href: "/cleanbi-map",         label: "Map of 35K+ Locations" },
  { href: "/laundromat-planner",  label: "New Laundromat Planner" },
];

const equipmentLinks = [
  { href: "/equipment",        label: "Equipment Intelligence", featured: true },
  { href: "/machine-scanner",  label: "Equipment Vault (Photo-Scan)" },
  { href: "/equipment-wizard", label: "Size & Compare My Fleet" },
  { href: "/retool-calculator",label: "Retool ROI Calculator" },
  { href: AADVANTAGE_LINK,     label: "Parts & Service",        featured: true, external: true },
];

const fundingLinks = [
  { href: "/funding",              label: "Funding Hub",         featured: true },
  { href: "/equipment-financing",  label: "Equipment Financing" },
  { href: "/acquisitions-funding", label: "SBA & Acquisition Loans" },
  { href: "/sba-lender-pack",      label: "SBA Lender Pack ($179)", featured: true },
  { href: "/buyer-bundle",         label: "Buyer Bundle ($249)",   featured: true },
  { href: AADVANTAGE_LINK,         label: "Talk to AAdvantage",  featured: true, external: true },
];

const operateLinks = [
  { href: "/my-laundromat",       label: "My Laundromat",          featured: true },
  { href: "/service-guy",         label: "Service Guy AI" },
  { href: "/tpd-calculator",      label: "WDF Pricing Optimizer" },
  { href: "/calculators",         label: "80+ Calculators" },
  { href: "/list-your-laundromat",label: "Sell Your Laundromat" },
];

const learnLinks = [
  { href: "/doctrine", label: "The Doctrine",   featured: true },
  { href: "/blog",     label: "Blog & Guides",  featured: true },
  { href: "/courses",  label: "Courses & Training" },
  { href: "/templates",label: "Templates & Tools" },
  { href: "/widget",   label: "Embed Widget (API)" },
];

const communityLinks = [
  { href: "/showcase",       label: "Store Showcase" },
  { href: "/classifieds",    label: "Classifieds" },
  { href: "/facebook-group", label: "Facebook (89K+)",   featured: true },
];

const companyLinks = [
  { href: "/pricing",      label: "Pricing",            featured: true },
  { href: "/consultation", label: "Free Consultation",  featured: true },
  { href: "/about-us",     label: "About Nick" },
  { href: "/transparency", label: "How We Make Money" },
  { href: "/contact",      label: "Contact & Support" },
];

const legalLinks = [
  { href: "/privacy",          label: "Privacy Policy" },
  { href: "/terms",            label: "Terms of Service" },
  { href: "/refund-policy",    label: "Refund Policy" },
  { href: "/legal-disclaimer", label: "Disclaimer" },
];

// ─── Column heading component ─────────────────────────────────────────────────

function FooterHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[#1D3461] font-semibold text-sm mb-4 tracking-wide">
      {children}
    </h3>
  );
}

function FooterLinks({ links }: { links: { href: string; label: string; featured?: boolean; external?: boolean }[] }) {
  return (
    <ul className="space-y-2.5">
      {links.map((link) => (
        <li key={link.label}>
          {link.external ? (
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`text-sm transition-colors block leading-snug ${
                link.featured
                  ? "text-[#1D3461]/85 hover:text-[#1D3461] font-semibold"
                  : "text-[#1D3461]/50 hover:text-[#1D3461]/80"
              }`}
              data-testid={`link-footer-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
            >
              {link.label}
            </a>
          ) : (
            <Link
              href={link.href}
              className={`text-sm transition-colors block leading-snug ${
                link.featured
                  ? "text-[#1D3461]/85 hover:text-[#1D3461] font-semibold"
                  : "text-[#1D3461]/50 hover:text-[#1D3461]/80"
              }`}
              data-testid={`link-footer-${link.href.replace(/\//g, "-").slice(1)}`}
            >
              {link.label}
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}

// ─── Quick Feedback Widget ───────────────────────────────────────────────────

function FooterFeedback() {
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || message.trim().length < 10) {
      toast({ title: "Please share a bit more detail", variant: "destructive" });
      return;
    }
    setSending(true);
    try {
      await apiRequest("POST", "/api/feedback/submit", {
        name: email ? email.split("@")[0] : "Anonymous",
        email: email || "info@washbizhub.com",
        category: "improvement",
        subject: "Quick Feedback from Footer",
        message: message.trim(),
        page: window.location.pathname,
      });
      setSubmitted(true);
      setMessage("");
      setEmail("");
    } catch {
      toast({ title: "Could not send feedback. Please try again.", variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  if (submitted) {
    return (
      <div className="border-t" style={{ borderColor: "#E2E8F0", background: "#F8FAFC" }}>
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex flex-col items-center gap-3 text-center">
            <CheckCircle className="w-8 h-8 text-[#2BB5B2]" />
            <p className="text-[#1D3461] font-semibold text-sm">Thank you for your feedback</p>
            <p className="text-[#1D3461]/50 text-xs max-w-md">
              Every suggestion helps us build a better platform for the laundromat industry. We read every message.
            </p>
            <button
              onClick={() => setSubmitted(false)}
              className="text-[#2BB5B2] text-xs hover:text-[#2BB5B2]/80 transition-colors mt-1"
              data-testid="button-feedback-another"
            >
              Send another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border-t" style={{ borderColor: "#E2E8F0", background: "#F8FAFC" }}>
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="max-w-xl mx-auto">
          <div className="flex items-center gap-2 justify-center mb-3">
            <MessageSquare className="w-4 h-4 text-[#2BB5B2]" />
            <h3 className="text-[#1D3461] font-semibold text-sm">How can we improve?</h3>
          </div>
          <p className="text-[#1D3461]/45 text-xs text-center mb-5 leading-relaxed">
            We built WashBizHub for you. Tell us what's working, what's not, or what you wish existed.
          </p>
          <form onSubmit={handleSubmit} className="space-y-3">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="What would make WashBizHub more useful for you?"
              rows={3}
              className="w-full bg-white border border-[#E2E8F0] rounded-lg px-4 py-3 text-sm text-[#1D3461] placeholder:text-[#1D3461]/30 focus:outline-none focus:border-[#2BB5B2]/40 focus:ring-1 focus:ring-[#2BB5B2]/20 resize-none transition-all"
              data-testid="input-feedback-message"
            />
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email (optional — for follow-up)"
                className="flex-1 bg-white border border-[#E2E8F0] rounded-lg px-4 py-2.5 text-sm text-[#1D3461] placeholder:text-[#1D3461]/30 focus:outline-none focus:border-[#2BB5B2]/40 focus:ring-1 focus:ring-[#2BB5B2]/20 transition-all"
                data-testid="input-feedback-email"
              />
              <Button
                type="submit"
                disabled={sending || !message.trim()}
                className="font-bold shrink-0"
                style={{ background: "#2BB5B2", color: "white" }}
                data-testid="button-feedback-submit"
              >
                {sending ? "Sending..." : "Send Feedback"}
                <Send className="w-3.5 h-3.5 ml-1.5" />
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// ─── Testimonial selection ────────────────────────────────────────────────────
// Rotates through all testimonials on a weekly cadence — no cookies or backend
// required. Logic lives in footer-testimonial-rotation.ts so it can be unit-tested
// independently of this component.
const footerTestimonialIndex = selectTestimonialIndex(Date.now(), OPERATOR_TESTIMONIALS.length);
const footerTestimonial = OPERATOR_TESTIMONIALS[footerTestimonialIndex];

// ─── Footer Component ─────────────────────────────────────────────────────────

function FooterComponent() {
  return (
    <footer
      className="relative mt-auto border-t"
      style={{ background: "white", borderColor: "#E2E8F0" }}
      role="contentinfo"
      data-testid="footer-main"
    >
      {/* ── Footer CTA Banner ────────────────────────────────────────────── */}
      <div style={{ background: "#1D3461" }} data-testid="section-footer-cta-banner">
        <div className="max-w-4xl mx-auto px-6 py-16 text-center">
          <p className="text-[#2BB5B2] text-xs font-bold tracking-widest uppercase mb-4">
            Free · No Credit Card · No Contracts
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4 leading-tight">
            Don't buy the wrong laundromat.
          </h2>
          <p className="text-white/60 text-base mb-8 max-w-xl mx-auto leading-relaxed">
            One CLEANBI score could save you from a six-figure mistake — or confirm you've found a winner.
            Get your first address scored free, right now.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/cleanbi-explorer">
              <Button
                className="font-bold text-base px-8 h-12"
                style={{ background: "#2BB5B2", color: "white" }}
                data-testid="button-footer-cta-primary"
              >
                Score Your First Address — Free
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link href="/pricing">
              <Button
                variant="outline"
                className="font-semibold text-base px-8 h-12 border-white/30 text-white hover:bg-white/10 hover:text-white"
                data-testid="button-footer-cta-secondary"
              >
                See All Plans
              </Button>
            </Link>
          </div>
          <p className="text-white/30 text-xs mt-6">
            Cancel anytime · Money-back guarantee on every paid report
          </p>
        </div>
      </div>

      {/* ── Stats Strip ─────────────────────────────────────────────────── */}
      <div className="border-b" style={{ borderColor: "#E2E8F0" }}>
        <div className="max-w-7xl mx-auto px-6 py-7">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-center">
            {[
              { stat: "89,000+",  label: "Facebook Community Members",   icon: Facebook },
              { stat: "80+",   label: "Calculators & Tools",          icon: Calculator },
              { stat: "17",    label: "CLEANBI Intelligence Factors",  icon: MapPin },
              { stat: "$500M+",label: "In Funding Partner Access",    icon: DollarSign },
            ].map(({ stat, label, icon: Icon }) => (
              <div key={stat} className="flex flex-col items-center gap-1">
                <Icon className="w-4 h-4 text-[#2BB5B2]/70 mb-0.5" />
                <div className="text-2xl md:text-3xl font-extrabold text-[#1D3461]">{stat}</div>
                <div className="text-xs text-[#1D3461]/45 leading-tight">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Main Link Grid ───────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-6 gap-y-10">

          {/* Brand Column — spans 1 on lg */}
          <div className="col-span-2 sm:col-span-3 lg:col-span-1">
            <div className="mb-4" style={{ overflow: "hidden", height: 68 }}>
              <img
                src={logoUrl}
                alt="WashBizHub — Strategy · Funding · Growth"
                style={{ height: 68, width: "auto", objectFit: "contain" }}
                data-testid="img-footer-logo"
              />
            </div>
            <p className="text-[#1D3461]/55 text-sm leading-relaxed mb-5">
              The dedicated platform for laundromat professionals — built from the
              WashBizHub Facebook group: WashBizHub — Laundromat Owners, Techs, Investors & Pros.
            </p>
            <div className="flex flex-col gap-2.5">
              <a
                href="https://facebook.com/groups/thelaundromat"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[#1D3461]/55 hover:text-[#2BB5B2] transition-colors text-sm"
                data-testid="link-footer-facebook-group"
              >
                <Facebook className="w-4 h-4" />
                Join 89,000+ Owners, Techs & Pros
              </a>
              <a
                href="mailto:info@washbizhub.com"
                className="inline-flex items-center gap-2 text-[#1D3461]/55 hover:text-[#2BB5B2] transition-colors text-sm"
                data-testid="link-footer-email"
              >
                <Mail className="w-4 h-4" />
                info@washbizhub.com
              </a>
            </div>

            {/* Social icons row */}
            <div className="flex items-center gap-3 mt-4">
              <a href="https://facebook.com/washbizhub1" target="_blank" rel="noopener noreferrer"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#1D3461]/35 hover:text-[#2BB5B2] hover:bg-[#2BB5B2]/10 transition-colors"
                aria-label="WashBizHub on Facebook" data-testid="link-footer-social-facebook">
                <SiFacebook className="w-4 h-4" />
              </a>
              <a href="https://linkedin.com/in/washbizhub" target="_blank" rel="noopener noreferrer"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#1D3461]/35 hover:text-[#2BB5B2] hover:bg-[#2BB5B2]/10 transition-colors"
                aria-label="WashBizHub on LinkedIn" data-testid="link-footer-social-linkedin">
                <SiLinkedin className="w-4 h-4" />
              </a>
              <a href="https://twitter.com/washbizhub" target="_blank" rel="noopener noreferrer"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#1D3461]/35 hover:text-[#2BB5B2] hover:bg-[#2BB5B2]/10 transition-colors"
                aria-label="WashBizHub on X (Twitter)" data-testid="link-footer-social-twitter">
                <SiX className="w-4 h-4" />
              </a>
              <a href="https://tiktok.com/@washbizhub" target="_blank" rel="noopener noreferrer"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#1D3461]/35 hover:text-[#2BB5B2] hover:bg-[#2BB5B2]/10 transition-colors"
                aria-label="WashBizHub on TikTok" data-testid="link-footer-social-tiktok">
                <SiTiktok className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Buy */}
          <div>
            <FooterHeading>Buy</FooterHeading>
            <FooterLinks links={buyLinks} />
          </div>

          {/* Equipment */}
          <div>
            <FooterHeading>Equipment</FooterHeading>
            <FooterLinks links={equipmentLinks} />
          </div>

          {/* Funding */}
          <div>
            <FooterHeading>Funding</FooterHeading>
            <FooterLinks links={fundingLinks} />
          </div>

          {/* Operate */}
          <div>
            <FooterHeading>Operate</FooterHeading>
            <FooterLinks links={operateLinks} />

            <h3 className="text-[#1D3461] font-semibold text-sm mb-4 mt-6 tracking-wide">Learn</h3>
            <FooterLinks links={learnLinks} />
          </div>

          {/* Community & Company */}
          <div>
            <FooterHeading>Community</FooterHeading>
            <FooterLinks links={communityLinks} />

            <h3 className="text-[#1D3461] font-semibold text-sm mb-4 mt-6 tracking-wide">Company</h3>
            <FooterLinks links={companyLinks} />
          </div>
        </div>

        {/* ── Newsletter ─────────────────────────────────────────────────── */}
        <div className="mt-12 pt-8 border-t" style={{ borderColor: "#E2E8F0" }}>
          <div className="flex flex-col md:flex-row md:items-center gap-6">
            <div className="md:max-w-xs">
              <p className="text-[#1D3461] font-semibold text-sm mb-1">Industry insights, free</p>
              <p className="text-[#1D3461]/50 text-xs">
                Deal alerts, cap rate trends, and operator tips — straight to your inbox.
              </p>
            </div>
            <div className="flex-1 md:max-w-sm">
              <NewsletterSignup variant="compact" source="footer" />
            </div>
          </div>
        </div>

        {/* ── Operator Pull-Quote ─────────────────────────────────────────── */}
        <div className="mt-10 pt-8 border-t" style={{ borderColor: "#E2E8F0" }}>
          <blockquote
            className="relative rounded-xl px-7 py-6"
            style={{ background: "rgba(43,181,178,0.06)", border: "1px solid rgba(43,181,178,0.18)" }}
            data-testid="footer-operator-quote"
          >
            <Quote className="absolute top-4 left-5 w-5 h-5 opacity-30" style={{ color: "#2BB5B2" }} aria-hidden="true" />
            <p className="text-[#1D3461] text-sm leading-relaxed pl-6 italic">
              "{footerTestimonial.quote}"
            </p>
            <footer className="mt-3 pl-6 flex items-center gap-2">
              <span
                className="inline-flex items-center justify-center w-7 h-7 rounded-full text-white text-xs font-bold shrink-0"
                style={{ background: footerTestimonial.color }}
                aria-hidden="true"
              >
                {footerTestimonial.initials}
              </span>
              <span className="text-[#1D3461]/70 text-xs">
                <strong className="font-semibold text-[#1D3461]">{footerTestimonial.name}</strong>
                {" — "}{footerTestimonial.role}, {footerTestimonial.location}
              </span>
            </footer>
          </blockquote>
        </div>

        {/* ── Trust Section ──────────────────────────────────────────────── */}
        <div className="mt-8 pt-8 border-t" style={{ borderColor: "#E2E8F0" }}>
          <div className="grid sm:grid-cols-3 gap-6">
            {[
              { icon: UserCheck, title: "Human-Verified Intelligence", desc: "Every consultation reviewed by industry experts. AI-powered tools, human-backed accuracy." },
              { icon: TrendingUp, title: "Real Market Data", desc: "CLEANBI scores, cap rates, and benchmarks updated continuously from live market signals." },
              { icon: Shield, title: "Editorial Independence", desc: "50+ years of combined laundromat expertise. We never accept payment for positive coverage." },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-3">
                <div className="shrink-0 p-2 rounded-lg mt-0.5" style={{ background: "rgba(43,181,178,0.1)" }}>
                  <Icon className="w-5 h-5 text-[#2BB5B2]" />
                </div>
                <div>
                  <p className="text-[#1D3461] text-sm font-semibold mb-1">{title}</p>
                  <p className="text-[#1D3461]/50 text-xs leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Headquarters ───────────────────────────────────────────────── */}
      <div className="border-t" style={{ borderColor: "#E2E8F0", background: "#F8FAFC" }}>
        <div className="max-w-7xl mx-auto px-6 py-10">
          <div className="grid md:grid-cols-2 gap-8 items-start">
            <div>
              <h3 className="text-[#1D3461] font-semibold text-sm mb-4 tracking-wide flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#2BB5B2]" /> WashBizHub Headquarters
              </h3>
              <div className="space-y-2.5 text-sm">
                <p className="text-[#1D3461]/70" data-testid="text-hq-address">622 S River Rd, Lavaca, AR 72941</p>
                <p className="text-[#1D3461]/55">
                  <a href="https://wa.me/14792623993" target="_blank" rel="noopener noreferrer" className="hover:text-[#1D3461] transition-colors" data-testid="link-hq-phone">(479) 262-3993 (WhatsApp)</a>
                </p>
                <p className="text-[#1D3461]/55">
                  <a href="mailto:info@washbizhub.com" className="hover:text-[#1D3461] transition-colors" data-testid="link-hq-email">info@washbizhub.com</a>
                </p>
                <p className="text-[#1D3461]/55">
                  <a href="https://washbizhub.com" className="hover:text-[#1D3461] transition-colors" data-testid="link-hq-website">washbizhub.com</a>
                </p>
              </div>
              <p className="text-[#1D3461]/35 text-xs mt-4 leading-relaxed max-w-sm">
                Serving the nationwide laundromat industry from the heart of the Arkansas River Valley. Built around 35,000+ U.S. laundromats, the buyers chasing them, and the lenders funding them.
              </p>
            </div>
            <div className="rounded-xl overflow-hidden border h-[220px]" style={{ borderColor: "#E2E8F0" }} data-testid="map-hq-embed">
              <iframe
                src="https://www.google.com/maps?q=WashBizHub,+622+S+River+Rd,+Lavaca,+AR+72941&output=embed"
                width="100%"
                height="220"
                style={{ border: 0 }}
                allowFullScreen={false}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="WashBizHub Headquarters - Lavaca, AR"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Feedback Widget ──────────────────────────────────────────────── */}
      <FooterFeedback />

      {/* ── Legal Bottom Bar ─────────────────────────────────────────────── */}
      <div className="border-t" style={{ borderColor: "#E2E8F0", background: "#F1F5F9" }}>
        <div className="max-w-7xl mx-auto px-6 py-5">
          {/* Legal Links */}
          <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 mb-4">
            {legalLinks.map((link) => (
              <Link key={link.href} href={link.href}>
                <span
                  className="text-[#1D3461]/40 hover:text-[#1D3461]/70 text-xs transition-colors cursor-pointer"
                  data-testid={`link-footer-legal-${link.href.replace(/\//g, "")}`}
                >
                  {link.label}
                </span>
              </Link>
            ))}
            <a
              href="/sitemap.xml"
              className="text-[#1D3461]/40 hover:text-[#1D3461]/70 text-xs transition-colors"
              data-testid="link-footer-sitemap"
            >
              Sitemap
            </a>
          </div>

          {/* Disclaimer */}
          <p className="text-[#1D3461]/35 text-xs leading-relaxed text-center max-w-4xl mx-auto mb-4">
            All calculators, valuation tools, CLEANBI scores, and analysis provided on WashBizHub are for
            informational and educational purposes only. They do not constitute financial, legal, or professional
            advice. Always consult qualified professionals before making business decisions.
          </p>

          {/* Partner Badges */}
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 mb-5 pb-5 border-b" style={{ borderColor: "#E2E8F0" }}>
            <span className="text-[#1D3461]/35 text-xs font-medium tracking-widest uppercase">Trusted Partners</span>
            <a href="/aadvantage-equipment" className="opacity-50 hover:opacity-80 transition-opacity" data-testid="link-footer-partner-aadvantage">
              <img src={aadvantageLogoUrl} alt="AAdvantage Equipment" className="h-6 object-contain" style={{ filter: "grayscale(0.3)" }} />
            </a>
            <a href="/equipment" className="opacity-50 hover:opacity-80 transition-opacity flex items-center gap-1.5" data-testid="link-footer-partner-dexter">
              <span className="text-[#1D3461]/55 text-xs font-bold tracking-wider">DEXTER</span>
              <span className="text-[#1D3461]/35 text-xs">Authorized Dealer</span>
            </a>
            <a href="/on-premise-laundry" className="opacity-50 hover:opacity-80 transition-opacity" data-testid="link-footer-partner-continental">
              <span className="text-[#1D3461]/55 text-xs font-bold tracking-wider">CONTINENTAL GIRBAU</span>
            </a>
            <a href="/transparency" className="opacity-50 hover:opacity-80 transition-opacity" data-testid="link-footer-transparency">
              <span className="text-[#1D3461]/45 text-xs">Disclosure</span>
            </a>
          </div>

          {/* Copyright */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-[#1D3461]/35 text-xs">
              © {new Date().getFullYear()} WashBizHub. All rights reserved. WashBizHub™ and CLEANBI™ are registered trademarks.
            </p>
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="flex items-center gap-1.5">
                <Zap className="w-3 h-3 text-[#2BB5B2]/50" />
                <span className="text-[#1D3461]/35 text-xs">
                  Built for the laundry industry's largest community
                </span>
              </div>
              <div
                className="flex items-center gap-1.5 px-2 py-0.5 rounded-md border"
                style={{ borderColor: "rgba(43,181,178,0.25)", background: "rgba(43,181,178,0.06)" }}
                data-testid="badge-powered-by-kremercore"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#2BB5B2]" />
                <span className="text-[#1D3461]/55 text-xs tracking-wider uppercase">
                  Intelligence Powered by <span className="text-[#2BB5B2] font-semibold">KremerCore</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export const Footer = memo(FooterComponent);
