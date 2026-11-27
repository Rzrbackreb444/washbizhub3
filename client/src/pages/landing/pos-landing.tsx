import { useState } from "react";
import { SeoHead } from "@/components/SeoHead";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Monitor, 
  Wifi, 
  CreditCard, 
  Truck, 
  Users, 
  BarChart3, 
  CheckCircle2,
  ArrowRight,
  Zap,
  Package,
  ClipboardList,
  Activity,
  Shield,
  Smartphone,
  Globe,
  Bell,
  Settings,
  Database,
  Layers,
  Star,
  Building2,
  Wrench,
  Calculator,
  Bot,
  ChevronRight
} from "lucide-react";
import { Link } from "wouter";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
const posPreview = "/api/public-objects/blog-images/pos_command_center_dashboard.png";

export default function PosLanding() {
  const [activeScreenshot, setActiveScreenshot] = useState(0);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "WashBizHub POS Command Center",
    "description": "Cloud-based POS for laundromats. WDF order management, IoT machine monitoring, route tracking, CRM, and real-time analytics. 30-day money-back guarantee.",
    "applicationCategory": "BusinessApplication",
    "operatingSystem": "Web, iOS, Android",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    }
  };

  const dashboardViews = [
    {
      id: "overview",
      label: "Revenue Dashboard",
      description: "Real-time revenue tracking with daily, weekly, and monthly breakdowns. See revenue per machine, turns per day, and WDF margins at a glance.",
      highlights: ["Live revenue ticker", "Machine utilization heat map", "Hourly traffic patterns", "Week-over-week comparison"]
    },
    {
      id: "wdf",
      label: "WDF Ticketing",
      description: "End-to-end wash-dry-fold order management. Create tickets, assign weights, track status from intake to pickup, and process payments via Stripe.",
      highlights: ["Per-pound pricing engine", "Order status pipeline", "Customer SMS notifications", "Stripe payment processing"]
    },
    {
      id: "machines",
      label: "Machine Status",
      description: "IoT-connected machine monitoring shows real-time status for every washer and dryer. Instantly see running, idle, error, and out-of-service machines.",
      highlights: ["Real-time cycle tracking", "Error code detection", "Maintenance alerts", "Utilization analytics"]
    },
    {
      id: "routes",
      label: "Route Tracking",
      description: "Assign drivers, build optimized routes, and track deliveries in real time. Built-in Google Maps routing with fuel cost and driver pay calculators.",
      highlights: ["Google Maps integration", "Driver assignment", "Fuel cost tracking", "Delivery ETAs"]
    },
    {
      id: "reports",
      label: "Analytics",
      description: "Comprehensive reporting with customizable dashboards. Revenue trends, machine performance, WDF margins, customer lifetime value, and labor cost analysis.",
      highlights: ["Custom date ranges", "Export to PDF/CSV", "Margin analysis", "Trend forecasting"]
    }
  ];

  const featureDeepDives = [
    {
      icon: Activity,
      title: "IoT Machine Telemetry",
      subtitle: "Real-time visibility into every machine",
      description: "Connect your networked commercial machines and get live cycle data, error alerts, and usage analytics streamed directly to your dashboard.",
      details: [
        "Compatible with Cents, Laundry Pulse, and major IoT gateways",
        "Real-time cycle status: running, idle, error, out-of-service",
        "Automatic error code detection triggers Service Guy AI diagnostics",
        "Machine utilization heat maps by hour and day of week",
        "Preventive maintenance scheduling based on cycle counts",
        "Revenue-per-machine tracking with historical comparison"
      ],
      badge: "IoT Ready"
    },
    {
      icon: CreditCard,
      title: "Transaction Management",
      subtitle: "Full POS register with modern payment processing",
      description: "Process cash, card, and tap-to-pay transactions with integrated Stripe Terminal support. Complete transaction history with daily reconciliation.",
      details: [
        "Stripe Terminal integration for card and NFC payments",
        "Cash drawer management with shift-end reconciliation",
        "Refund processing with reason tracking",
        "Receipt generation (print and digital)",
        "Daily deposit reports and bank-ready summaries",
        "Split payment support for large WDF orders"
      ],
      badge: "Stripe Integrated"
    },
    {
      icon: Package,
      title: "Inventory & Supply Tracking",
      subtitle: "Never run out of essentials",
      description: "Track detergent, fabric softener, bags, hangers, and other supplies. Set reorder thresholds and get alerts before you run out.",
      details: [
        "Supply inventory with usage tracking per order",
        "Low-stock alerts with configurable thresholds",
        "Vendor management and purchase order tracking",
        "Cost-per-order calculation for accurate WDF pricing",
        "Supply expense tracking for P&L reporting",
        "Barcode scanning for fast inventory updates"
      ],
      badge: "Pro Feature"
    },
    {
      icon: ClipboardList,
      title: "WDF Ticketing System",
      subtitle: "Professional wash-dry-fold workflow",
      description: "Manage the full WDF lifecycle from customer intake to final pickup. Per-pound pricing, weight verification, special instructions, and automated customer notifications.",
      details: [
        "Multi-step ticket pipeline: Intake, Washing, Drying, Folding, Ready, Picked Up",
        "Per-pound and per-item pricing with automatic calculations",
        "Customer preference profiles (detergent, temperature, folding style)",
        "Photo documentation for damage protection",
        "Automated SMS/email when order status changes",
        "Express and rush order prioritization"
      ],
      badge: "Core Feature"
    },
    {
      icon: BarChart3,
      title: "Advanced Reporting",
      subtitle: "Data-driven decisions for your business",
      description: "Comprehensive analytics covering revenue, machine performance, labor costs, WDF margins, and customer behavior. Export to PDF or CSV for your accountant.",
      details: [
        "Revenue breakdown by service type (self-serve, WDF, delivery)",
        "Machine performance scoring with ROI per unit",
        "Labor cost analysis with hours-per-order tracking",
        "Customer lifetime value and retention metrics",
        "Peak hours and seasonal trend analysis",
        "Automated weekly and monthly summary reports"
      ],
      badge: "Analytics"
    },
    {
      icon: Truck,
      title: "Route & Delivery Management",
      subtitle: "Optimize your pickup and delivery operation",
      description: "Build delivery zones, assign drivers, optimize routes with Google Maps, and track deliveries in real time. Includes fuel cost and driver pay calculators.",
      details: [
        "Google Maps route optimization for multi-stop deliveries",
        "Driver assignment with shift scheduling",
        "Real-time delivery tracking with customer-facing ETA",
        "Fuel cost calculator integrated with route distance",
        "Driver pay calculator (per delivery, hourly, or hybrid)",
        "Delivery zone management with minimum order enforcement"
      ],
      badge: "Pro Feature"
    }
  ];

  return (
    <>
      <SeoHead
        title="Laundromat POS System — WashBizHub Command Center"
        description="Free cloud-based POS system for laundromats. WDF order management, IoT machine monitoring, route tracking, customer CRM, and real-time analytics. Compatible with Cents and Laundry Pulse IoT."
        keywords={[
          "laundromat POS",
          "laundromat software",
          "WDF management",
          "wash dry fold POS",
          "laundry pickup and delivery software",
          "IoT laundromat monitoring",
          "laundromat CRM",
          "Cents integration",
          "Laundry Pulse compatible",
          "laundromat transaction management"
        ]}
        structuredData={structuredData}
      />

      <div className="min-h-screen bg-[#09152B] text-white">
        {/* HERO Section */}
        <section className="relative pt-20 pb-16 px-6 overflow-hidden">
          <div className="max-w-6xl mx-auto text-center space-y-8 relative z-10">
            <Badge className="bg-[#C8A661] text-[#09152B] hover:bg-[#C8A661]/90 border-none px-4 py-1 text-sm font-semibold rounded-full no-default-hover-elevate" data-testid="badge-free-start">
              30-Day Money-Back Guarantee — Cancel Anytime
            </Badge>
            
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight max-w-4xl mx-auto leading-tight" data-testid="text-hero-title">
              The Laundromat POS Built for the Way You <span className="text-[#C8A661]">Actually Operate</span>
            </h1>
            
            <p className="text-lg md:text-xl text-slate-400 max-w-3xl mx-auto leading-relaxed" data-testid="text-hero-subtitle">
              Transaction processing, WDF order management, IoT machine telemetry, route tracking, inventory management, and real-time analytics — all in one unified command center.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
              <Link href="/my-laundromat?tab=operate">
                <Button size="lg" className="bg-[#C8A661] text-[#09152B] hover:bg-[#C8A661]/90 font-bold px-8 rounded-md" data-testid="button-start-free">
                  Start Free
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link href="/my-laundromat?tab=operate">
                <Button size="lg" variant="outline" className="border-[#C8A661] text-[#C8A661] hover:bg-[#C8A661]/10 font-bold px-8 rounded-md" data-testid="button-see-demo">
                  See Demo
                </Button>
              </Link>
            </div>
            
            <div className="pt-8 text-slate-500 text-sm font-medium flex items-center justify-center gap-2 flex-wrap" data-testid="text-social-proof">
              <span>Used by 80,000+ operators</span>
              <span className="text-slate-700">|</span>
              <span>Cents & Laundry Pulse compatible</span>
              <span className="text-slate-700">|</span>
              <span>30-day money-back guarantee</span>
            </div>
          </div>
          
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full pointer-events-none opacity-20">
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#C8A661] blur-[120px] rounded-full" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[30%] bg-[#22C55E] blur-[120px] rounded-full" />
          </div>
        </section>

        {/* INTERACTIVE DASHBOARD SCREENSHOTS */}
        <section className="px-6 pb-24">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12 space-y-4">
              <Badge variant="outline" className="border-slate-700 text-slate-400 no-default-hover-elevate" data-testid="badge-live-preview">Live Dashboard Preview</Badge>
              <h2 className="text-3xl md:text-4xl font-bold" data-testid="text-screenshots-title">See Every View of Your Business</h2>
              <p className="text-slate-400 text-lg max-w-2xl mx-auto">
                Click through each dashboard view to see how the Command Center organizes your entire operation.
              </p>
            </div>

            <div className="flex flex-col gap-6">
              <div className="flex flex-wrap justify-center gap-2">
                {dashboardViews.map((view, i) => (
                  <Button
                    key={view.id}
                    variant={activeScreenshot === i ? "default" : "outline"}
                    className={activeScreenshot === i 
                      ? "bg-[#C8A661] text-[#09152B] border-[#C8A661]" 
                      : "border-slate-700 text-slate-400 hover:border-[#C8A661]/50 hover:text-white"}
                    onClick={() => setActiveScreenshot(i)}
                    data-testid={`button-view-${view.id}`}
                  >
                    {view.label}
                  </Button>
                ))}
              </div>

              <div className="relative bg-[#0A1628] rounded-2xl border border-slate-800 shadow-2xl overflow-hidden p-1 md:p-2">
                <div className="flex items-center gap-1.5 px-4 py-3 border-b border-slate-800 bg-[#0D1D33]">
                  <div className="w-3 h-3 rounded-full bg-[#FF5F56]" />
                  <div className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
                  <div className="w-3 h-3 rounded-full bg-[#27C93F]" />
                  <div className="ml-4 bg-[#09152B] rounded px-3 py-1 text-xs text-slate-500 font-mono w-full max-w-xs truncate">
                    washbizhub.com/my-laundromat?tab=operate/{dashboardViews[activeScreenshot].id}
                  </div>
                </div>
                
                <div className="relative group">
                  <img 
                    src={posPreview} 
                    alt={`WashBizHub POS — ${dashboardViews[activeScreenshot].label}`}
                    className="w-full h-auto rounded-lg shadow-2xl transition-transform duration-500 group-hover:scale-[1.01]"
                    data-testid="img-pos-preview"
                    loading="lazy"
                  />
                </div>
              </div>

              <div className="bg-[#0A1628] border border-slate-800 rounded-xl p-6 md:p-8">
                <h3 className="text-xl font-bold text-white mb-2" data-testid="text-active-view-title">
                  {dashboardViews[activeScreenshot].label}
                </h3>
                <p className="text-slate-400 mb-4 leading-relaxed" data-testid="text-active-view-desc">
                  {dashboardViews[activeScreenshot].description}
                </p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {dashboardViews[activeScreenshot].highlights.map((h, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CORE FEATURES GRID */}
        <section className="px-6 py-24 bg-[#0A1628]">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16 space-y-4">
              <h2 className="text-3xl md:text-5xl font-bold" data-testid="text-features-title">Built for Scale and Speed</h2>
              <p className="text-slate-400 text-lg max-w-2xl mx-auto">
                Stop juggling multiple apps. Everything you need to run your laundry business is now in one place.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                {
                  icon: Monitor,
                  title: "WDF Order Management",
                  desc: "Create, weigh, track, and close wash-dry-fold orders with per-pound pricing. Supports pickup, delivery, and walk-in."
                },
                {
                  icon: Wifi,
                  title: "Real-Time Machine Status",
                  desc: "IoT-connected monitoring via Cents, Laundry Pulse, or direct gateway. See which machines are running, idle, or in error."
                },
                {
                  icon: CreditCard,
                  title: "Transaction Register",
                  desc: "Full POS with cash, card, and tap-to-pay. Integrated Stripe card processing for zero extra accounts."
                },
                {
                  icon: Truck,
                  title: "Route & Delivery",
                  desc: "Assign drivers, optimize routes, and track deliveries in real time. Built-in Google Maps routing with cost tracking."
                },
                {
                  icon: Users,
                  title: "Customer CRM",
                  desc: "Customer history, lifetime value, visit frequency. Automated loyalty and SMS notifications."
                },
                {
                  icon: BarChart3,
                  title: "Revenue Analytics",
                  desc: "Daily, weekly, monthly dashboards. Revenue per machine, turns per day, WDF margin, and trend forecasting."
                }
              ].map((feature, i) => (
                <Card key={i} className="bg-[#09152B] border-slate-800 hover:border-[#C8A661]/50 transition-colors group h-full rounded-xl overflow-visible hover-elevate" data-testid={`card-feature-${i}`}>
                  <CardHeader className="pb-2">
                    <div className="w-12 h-12 rounded-lg bg-[#C8A661]/10 flex items-center justify-center mb-4 group-hover:bg-[#C8A661]/20 transition-colors">
                      <feature.icon className="w-6 h-6 text-[#C8A661]" />
                    </div>
                    <CardTitle className="text-white text-xl">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-400 leading-relaxed">
                      {feature.desc}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* DEEP DIVE FEATURE SECTIONS */}
        <section className="px-6 py-24 bg-[#09152B]">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16 space-y-4">
              <Badge variant="outline" className="border-slate-700 text-slate-400 no-default-hover-elevate">Feature Deep Dive</Badge>
              <h2 className="text-3xl md:text-5xl font-bold" data-testid="text-deepdive-title">Every Feature, Explained</h2>
              <p className="text-slate-400 text-lg max-w-2xl mx-auto">
                See exactly what the Command Center delivers across every operational area of your laundromat.
              </p>
            </div>

            <div className="space-y-8">
              {featureDeepDives.map((feature, i) => (
                <div 
                  key={i} 
                  className="bg-[#0A1628] border border-slate-800 rounded-xl p-6 md:p-8 hover:border-[#C8A661]/30 transition-colors"
                  data-testid={`section-feature-${i}`}
                >
                  <div className="flex flex-col md:flex-row gap-6">
                    <div className="md:w-1/3 space-y-4">
                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="w-10 h-10 rounded-lg bg-[#C8A661]/10 flex items-center justify-center shrink-0">
                          <feature.icon className="w-5 h-5 text-[#C8A661]" />
                        </div>
                        <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-none no-default-hover-elevate text-xs">
                          {feature.badge}
                        </Badge>
                      </div>
                      <h3 className="text-xl font-bold text-white">{feature.title}</h3>
                      <p className="text-sm text-[#C8A661] font-medium">{feature.subtitle}</p>
                      <p className="text-slate-400 text-sm leading-relaxed">{feature.description}</p>
                    </div>
                    <div className="md:w-2/3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {feature.details.map((detail, j) => (
                          <div key={j} className="flex items-start gap-2.5 text-sm">
                            <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
                            <span className="text-slate-300">{detail}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* IOT COMPATIBILITY SECTION */}
        <section className="px-6 py-24 bg-[#0A1628]">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16 space-y-4">
              <Badge variant="outline" className="border-slate-700 text-slate-400 no-default-hover-elevate">IoT Compatibility</Badge>
              <h2 className="text-3xl md:text-5xl font-bold" data-testid="text-iot-title">Connects to Your Existing Equipment</h2>
              <p className="text-slate-400 text-lg max-w-2xl mx-auto">
                The Command Center integrates with major IoT platforms and networked commercial laundry machines.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  icon: Globe,
                  name: "Cents Integration",
                  desc: "Full compatibility with Cents-connected machines. Import machine data, sync transaction history, and receive real-time cycle updates.",
                  status: "Compatible"
                },
                {
                  icon: Wifi,
                  name: "Laundry Pulse IoT",
                  desc: "Connect via Laundry Pulse gateways for machine telemetry. Monitor cycle status, error codes, and usage patterns across your fleet.",
                  status: "Compatible"
                },
                {
                  icon: Database,
                  name: "Direct Gateway API",
                  desc: "Connect any networked commercial machine (Dexter, Speed Queen, Continental, Wascomat) through our open telemetry gateway.",
                  status: "Open API"
                }
              ].map((platform, i) => (
                <Card key={i} className="bg-[#09152B] border-slate-800 rounded-xl overflow-visible hover-elevate" data-testid={`card-iot-${i}`}>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="w-10 h-10 rounded-lg bg-[#22C55E]/10 flex items-center justify-center">
                        <platform.icon className="w-5 h-5 text-[#22C55E]" />
                      </div>
                      <Badge className="bg-[#22C55E]/20 text-[#22C55E] border-none no-default-hover-elevate text-xs">
                        {platform.status}
                      </Badge>
                    </div>
                    <CardTitle className="text-white text-lg mt-3">{platform.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-400 text-sm leading-relaxed">{platform.desc}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="mt-8 bg-[#09152B] border border-slate-800 rounded-xl p-6 text-center">
              <p className="text-slate-400 text-sm">
                <span className="text-white font-medium">Supported machine brands:</span> Dexter, Speed Queen, Continental/Girbau, Wascomat, Maytag Commercial, LG Commercial, Huebsch, UniMac, IPSO, and more.
              </p>
            </div>
          </div>
        </section>

        {/* INTEGRATIONS — Service Guy & Calculators */}
        <section className="px-6 py-24 bg-[#09152B]">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16 space-y-4">
              <Badge variant="outline" className="border-slate-700 text-slate-400 no-default-hover-elevate">Unified Ecosystem</Badge>
              <h2 className="text-3xl md:text-5xl font-bold" data-testid="text-integrations-title">Seamless WashBizHub Integrations</h2>
              <p className="text-slate-400 text-lg max-w-2xl mx-auto">
                The Command Center doesn't work in isolation. It connects to every tool in the WashBizHub platform.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="bg-[#0A1628] border border-slate-800 rounded-xl p-6 md:p-8 space-y-4" data-testid="integration-service-guy">
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center">
                    <Bot className="w-5 h-5 text-red-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-bold text-lg">Service Guy AI Integration</h3>
                    <p className="text-xs text-red-400 font-medium">Auto-Error Triggers</p>
                  </div>
                </div>
                <p className="text-slate-400 text-sm leading-relaxed">
                  When a machine reports an error code via IoT telemetry, Service Guy AI automatically diagnoses the issue. You get an instant notification with the error description, likely cause, recommended fix, and estimated repair cost — before you even walk to the machine.
                </p>
                <ul className="space-y-2">
                  {[
                    "IoT error codes auto-trigger AI diagnostic lookup",
                    "81 machine models across 15 commercial brands",
                    "One-click repair ticket creation from diagnosis",
                    "Repair history tracking per machine for pattern detection"
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                      <Zap className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-[#0A1628] border border-slate-800 rounded-xl p-6 md:p-8 space-y-4" data-testid="integration-calculators">
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                    <Calculator className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-bold text-lg">Calculator Suite Integration</h3>
                    <p className="text-xs text-blue-400 font-medium">Live Data Sync</p>
                  </div>
                </div>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Your POS revenue data automatically feeds into WashBizHub's 80+ calculators. See real ROI based on actual revenue, not estimates. Your turns-per-day, revenue-per-machine, and WDF margins update in real time.
                </p>
                <ul className="space-y-2">
                  {[
                    "Revenue syncs to ROI and valuation calculators",
                    "Actual turns-per-day feeds TPD calculator",
                    "WDF margin data powers break-even analysis",
                    "Machine downtime revenue-loss calculated automatically"
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                      <Zap className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { name: "CLEANBI", desc: "Location data feeds territory analysis and competitor mapping" },
                { name: "Deal Snapshot", desc: "Revenue history used in AI-powered deal valuation" },
                { name: "My Laundromat", desc: "POS data powers your owner dashboard and What-If scenarios" },
                { name: "Blog Factory", desc: "Generate content about your business using real performance data" }
              ].map((item, i) => (
                <div key={i} className="p-5 bg-[#0A1628] border border-slate-800 rounded-xl hover:border-[#C8A661]/30 transition-colors" data-testid={`integration-${item.name.toLowerCase().replace(/\s/g, '-')}`}>
                  <h4 className="text-[#C8A661] font-bold mb-2 uppercase tracking-wider text-xs">{item.name}</h4>
                  <p className="text-slate-400 text-sm leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PRICING Section — Free / Pro / Business */}
        <section className="px-6 py-24 bg-[#0A1628]">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16 space-y-4">
              <h2 className="text-3xl md:text-5xl font-bold" data-testid="text-pricing-title">POS Pricing — Included in Your Plan</h2>
              <p className="text-slate-400 text-lg max-w-2xl mx-auto">
                Start with the free POS and unlock advanced features with Pro or Business.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* FREE Plan */}
              <Card className="bg-[#09152B] border-slate-800 rounded-2xl flex flex-col h-full hover-elevate no-default-active-elevate">
                <CardHeader className="p-8">
                  <h3 className="text-white text-2xl font-bold mb-1" data-testid="text-plan-free">FREE</h3>
                  <p className="text-slate-400 text-sm mb-6">Basic POS for single location</p>
                  <div className="flex items-baseline gap-1 mb-6">
                    <span className="text-4xl font-bold text-white">$0</span>
                    <span className="text-slate-500">/mo</span>
                  </div>
                </CardHeader>
                <CardContent className="px-8 pb-8 flex-1 flex flex-col">
                  <ul className="space-y-4 mb-8 text-slate-300 flex-1">
                    {[
                      "Transaction register",
                      "WDF orders (50/mo limit)",
                      "Basic daily reports",
                      "1 staff account",
                      "Cash & card payment tracking"
                    ].map((feat, i) => (
                      <li key={i} className="flex gap-3 text-sm">
                        <CheckCircle2 className="w-5 h-5 text-[#22C55E] shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href="/my-laundromat?tab=operate">
                    <Button className="w-full bg-slate-800 text-white font-bold" data-testid="button-pricing-free">
                      Start Free
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              {/* PRO Plan */}
              <Card className="bg-[#0D1D33] border-[#C8A661]/50 rounded-2xl flex flex-col h-full relative z-10 scale-105 shadow-2xl hover-elevate no-default-active-elevate">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
                  <Badge className="bg-[#C8A661] text-[#09152B] hover:bg-[#C8A661] font-bold border-none px-4 py-1 rounded-full no-default-hover-elevate">
                    <Star className="w-3 h-3 mr-1" />
                    Most Popular
                  </Badge>
                </div>
                <CardHeader className="p-8 pt-10">
                  <h3 className="text-white text-2xl font-bold mb-1" data-testid="text-plan-pro">PRO</h3>
                  <p className="text-[#C8A661] text-sm mb-6 font-semibold">Complete Command Center</p>
                  <div className="flex items-baseline gap-1 mb-2">
                    <span className="text-4xl font-bold text-white">$149</span>
                    <span className="text-slate-500">/mo</span>
                  </div>
                  <p className="text-xs text-slate-400 mb-0">or $124/mo billed annually ($1,490/yr)</p>
                  <p className="text-xs text-[#C8A661] mt-1">Included with WashBizHub Pro membership</p>
                </CardHeader>
                <CardContent className="px-8 pb-8 flex-1 flex flex-col">
                  <ul className="space-y-4 mb-8 text-slate-200 flex-1">
                    {[
                      "Unlimited WDF orders",
                      "IoT machine monitoring",
                      "Route tracking & optimization",
                      "Customer CRM & loyalty",
                      "Revenue analytics dashboard",
                      "Inventory & supply tracking",
                      "Stripe payment processing",
                      "5 staff accounts",
                      "Service Guy AI auto-diagnostics"
                    ].map((feat, i) => (
                      <li key={i} className="flex gap-3 text-sm">
                        <CheckCircle2 className="w-5 h-5 text-[#22C55E] shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href="/pricing">
                    <Button className="w-full bg-[#C8A661] text-[#09152B] font-bold" data-testid="button-pricing-pro">
                      Get Pro
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              {/* BUSINESS Plan */}
              <Card className="bg-[#09152B] border-slate-800 rounded-2xl flex flex-col h-full relative hover-elevate no-default-active-elevate">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
                  <Badge className="bg-[#0A1628] text-white border border-slate-700 font-bold px-4 py-1 rounded-full no-default-hover-elevate">
                    <Building2 className="w-3 h-3 mr-1" />
                    Multi-Location
                  </Badge>
                </div>
                <CardHeader className="p-8 pt-10">
                  <h3 className="text-white text-2xl font-bold mb-1" data-testid="text-plan-business">BROKER / ELITE</h3>
                  <p className="text-slate-400 text-sm mb-6">Advanced POS + fleet management</p>
                  <div className="flex items-baseline gap-1 mb-2">
                    <span className="text-4xl font-bold text-white">$399</span>
                    <span className="text-slate-500">/mo</span>
                  </div>
                  <p className="text-xs text-slate-400 mb-0">or $332/mo billed annually ($3,990/yr)</p>
                </CardHeader>
                <CardContent className="px-8 pb-8 flex-1 flex flex-col">
                  <ul className="space-y-4 mb-8 text-slate-300 flex-1">
                    {[
                      "Everything in Pro",
                      "Unlimited locations",
                      "Fleet Health Dashboard",
                      "Distributor Command Center",
                      "Monte Carlo stress testing",
                      "White-label reports",
                      "API access",
                      "5 team seats",
                      "Dedicated account manager",
                      "Priority support (1-day SLA)"
                    ].map((feat, i) => (
                      <li key={i} className="flex gap-3 text-sm">
                        <CheckCircle2 className="w-5 h-5 text-[#22C55E] shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href="/pricing">
                    <Button variant="outline" className="w-full border-slate-700 text-white font-bold" data-testid="button-pricing-business">
                      Get Business
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* KEY METRICS STRIP */}
        <section className="px-6 py-16 bg-[#09152B]">
          <div className="max-w-5xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              {[
                { value: "80,000+", label: "Operators in Network" },
                { value: "$0", label: "To Start Using POS" },
                { value: "24/7", label: "Cloud Access" },
                { value: "74+", label: "Machine Brands Supported" }
              ].map((stat, i) => (
                <div key={i} data-testid={`stat-${i}`}>
                  <div className="text-3xl md:text-4xl font-bold text-[#C8A661]">{stat.value}</div>
                  <div className="text-slate-400 text-sm mt-1">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="px-6 py-24 bg-[#0A1628]">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl md:text-5xl font-bold text-center mb-16" data-testid="text-faq-title">Frequently Asked Questions</h2>
            
            <Accordion type="single" collapsible className="space-y-4">
              {[
                {
                  q: "Is the basic POS really free?",
                  a: "Start with a 30-day money-back guarantee. You get a transaction register, up to 50 WDF orders per month, basic daily reports, and one staff account. Cancel anytime during the trial."
                },
                {
                  q: "Does it work with my card reader?",
                  a: "Yes. WashBizHub POS integrates with Stripe Terminal hardware for physical card and tap-to-pay payments. If you already use Stripe, connecting is instant."
                },
                {
                  q: "How does IoT machine monitoring work?",
                  a: "The Command Center connects to your machines via Cents, Laundry Pulse, or our open telemetry gateway. Once connected, you see real-time cycle status, error codes, and usage analytics. When a machine reports an error, Service Guy AI automatically diagnoses it and creates a repair ticket."
                },
                {
                  q: "What's the difference between Pro and Business POS features?",
                  a: "Pro gives you the complete single-location Command Center: unlimited orders, IoT monitoring, route tracking, CRM, analytics, and Service Guy AI integration. Business adds multi-location fleet management, the Distributor Command Center, Monte Carlo stress testing, white-label reports, API access, 5 team seats, and a dedicated account manager."
                },
                {
                  q: "Can I use it on my phone?",
                  a: "Yes, the entire Command Center is fully mobile-responsive. Manage your store, check revenue, process orders, and monitor machines from any smartphone or tablet."
                },
                {
                  q: "Can I manage multiple locations?",
                  a: "The free plan is for a single location. Pro supports one location with full features. Broker / Elite ($399/mo) supports unlimited locations with a unified Fleet Health Dashboard and multi-store analytics."
                },
                {
                  q: "How does Service Guy AI auto-trigger work?",
                  a: "When your IoT-connected machine reports an error code, the Command Center automatically sends it to Service Guy AI. Within seconds, you get the error description, likely cause, recommended fix, estimated cost, and a one-click option to create a repair ticket — all without manual lookup."
                }
              ].map((faq, i) => (
                <AccordionItem key={i} value={`item-${i}`} className="border-slate-800 bg-[#09152B] rounded-xl px-6">
                  <AccordionTrigger className="text-left text-white hover:text-[#C8A661] hover:no-underline font-semibold py-6" data-testid={`faq-trigger-${i}`}>
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-slate-400 pb-6 leading-relaxed" data-testid={`faq-content-${i}`}>
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="px-6 py-24 bg-[#09152B] relative overflow-hidden">
          <div className="max-w-4xl mx-auto text-center space-y-8 relative z-10">
            <h2 className="text-3xl md:text-5xl font-bold" data-testid="text-cta-title">Start with the Free POS Plan</h2>
            <p className="text-slate-400 text-lg max-w-2xl mx-auto">
              Professional laundromat management doesn't have to be expensive. Join the 80,000+ operators transforming their business today.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link href="/my-laundromat?tab=operate">
                <Button size="lg" className="bg-[#C8A661] text-[#09152B] font-bold px-12 text-lg rounded-md" data-testid="button-cta-bottom">
                  Launch Command Center
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
              <Link href="/pricing">
                <Button size="lg" variant="outline" className="border-[#C8A661] text-[#C8A661] hover:bg-[#C8A661]/10 font-bold px-8 rounded-md" data-testid="button-cta-pricing">
                  Compare Plans
                </Button>
              </Link>
            </div>
          </div>
          
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[200%] h-[200%] bg-gradient-radial from-[#C8A661]/5 to-transparent pointer-events-none" />
        </section>
      </div>
    </>
  );
}
