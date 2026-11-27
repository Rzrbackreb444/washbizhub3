import { useState, useMemo, useEffect } from "react";
import { Link } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { SEO } from "@/components/SEO";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { markLeadCaptured, getClientId } from "@/lib/analytics";
import {
  Mail, ArrowRight, CheckCircle2, ShieldCheck,
  DollarSign, Package, Award, Building2, Sparkles, Plus, Minus,
  ListChecks, Trash2, Calculator, Ruler, MapPin,
} from "lucide-react";
import { SPEC_TABLES, specsForModel } from "@/data/blue-whale-specs";

import installWasherTouch from "@assets/blue-whale/lifestyle-washer-touchscreen.jpg";
import installDryerWall from "@assets/blue-whale/lifestyle-dryer-wall.jpg";
import realWasherRow from "@assets/blue-whale/real-washer-row.jpg";
import realStackDryerWall from "@assets/blue-whale/real-stack-dryer-wall.jpg";
import realGiantLaundromat from "@assets/blue-whale/real-giant-laundromat.jpg";
import partBelt from "@assets/blue-whale/parts/belt.jpg";
import partInletValve from "@assets/blue-whale/parts/inlet-valve.jpg";
import partDoorLockSolenoid from "@assets/blue-whale/parts/door-lock-solenoid.jpg";
import partBearing from "@assets/blue-whale/parts/bearing.jpg";
import partIgnitionControl from "@assets/blue-whale/parts/ignition-control.jpg";
import partLimitThermostat from "@assets/blue-whale/parts/limit-thermostat.jpg";
import partCoinAcceptor from "@assets/blue-whale/parts/coin-acceptor.jpg";
import partDoorGlass from "@assets/blue-whale/parts/door-glass.jpg";
import partDoorSeal from "@assets/blue-whale/parts/door-seal.jpg";
import partMotor from "@assets/blue-whale/parts/motor.jpg";
import partController from "@assets/blue-whale/parts/controller.jpg";
import partSolenoidValve from "@assets/blue-whale/parts/solenoid-valve.jpg";
import washerPhoto from "@assets/blue-whale/washer-bct-cut.png";
import singleDryerPhoto from "@assets/blue-whale/single-dryer-bt-cut.png";
import stackDryerPhoto from "@assets/blue-whale/stack-dryer-btt-cut.png";
import comboPhoto from "@assets/blue-whale/combo-bst-cut.png";
import heroFlag from "@assets/blue-whale/hero-flag.jpg";
import larryLarsenPhoto from "@assets/image_1765341641648.png";

// Contact is email-only for this page. Equipment enquiries route to the
// equipment inbox; consult@ is the alternate for broader advisory questions.
const EQUIPMENT_EMAIL = "equipment@washbizhub.com";
const EQUIPMENT_EMAIL_HREF = "mailto:equipment@washbizhub.com";
const CONSULT_EMAIL = "consult@washbizhub.com";
const CONSULT_EMAIL_HREF = "mailto:consult@washbizhub.com";

type Sku = {
  model: string;
  name: string;
  capacity: string;
  price: number;
  photo: string;
  category: "washer" | "single-dryer" | "stack-dryer" | "combo";
  sqEquivalent?: string;
  specs: { label: string; value: string }[];
};

const SKUS: Sku[] = [
  {
    model: "BCT030",
    name: "30-LB Hard-Mount Washer",
    capacity: "30 lb",
    price: 3895,
    photo: washerPhoto,
    category: "washer",
    sqEquivalent: "SC30",
    specs: [
      { label: "G-Force", value: "200g extraction" },
      { label: "Cylinder", value: "4.2 cu ft" },
      { label: "Mount", value: "Hard-mount, free-standing" },
      { label: "Control", value: "Touch / Key, coin-ready" },
      { label: "Lifespan", value: "200,000 cycles / 20 yrs" },
    ],
  },
  {
    model: "BCT040",
    name: "40-LB Hard-Mount Washer",
    capacity: "40 lb",
    price: 4433,
    photo: washerPhoto,
    category: "washer",
    sqEquivalent: "SC40",
    specs: [
      { label: "G-Force", value: "200g extraction" },
      { label: "Cylinder", value: "6.3 cu ft" },
      { label: "Mount", value: "Hard-mount, free-standing" },
      { label: "Control", value: "Touch / Key, coin-ready" },
      { label: "Lifespan", value: "200,000 cycles / 20 yrs" },
    ],
  },
  {
    model: "BCT060",
    name: "60-LB Hard-Mount Washer",
    capacity: "60 lb",
    price: 5312,
    photo: washerPhoto,
    category: "washer",
    sqEquivalent: "SC60",
    specs: [
      { label: "G-Force", value: "200g extraction" },
      { label: "Cylinder", value: "9.0 cu ft" },
      { label: "Mount", value: "Hard-mount, free-standing" },
      { label: "Control", value: "Touch / Key, coin-ready" },
      { label: "Lifespan", value: "200,000 cycles / 20 yrs" },
    ],
  },
  {
    model: "BT035",
    name: "35-LB Single Dryer",
    capacity: "35 lb",
    price: 3420,
    photo: singleDryerPhoto,
    category: "single-dryer",
    specs: [
      { label: "Front", value: "Stainless steel" },
      { label: "Cylinder", value: "12.3 cu ft" },
      { label: "Heat Input", value: "90,000 BTU/hr" },
      { label: "Airflow", value: "600 CFM" },
      { label: "Reversing", value: "Standard" },
    ],
  },
  {
    model: "BT055",
    name: "55-LB Single Dryer",
    capacity: "55 lb",
    price: 3560,
    photo: singleDryerPhoto,
    category: "single-dryer",
    specs: [
      { label: "Front", value: "Stainless steel" },
      { label: "Cylinder", value: "17.3 cu ft" },
      { label: "Heat Input", value: "112,000 BTU/hr" },
      { label: "Airflow", value: "700 CFM" },
      { label: "Reversing", value: "Standard" },
    ],
  },
  {
    model: "BTT30",
    name: "30/30 Stack Dryer",
    capacity: "30 lb × 2",
    price: 4750,
    photo: stackDryerPhoto,
    category: "stack-dryer",
    specs: [
      { label: "Front", value: "Stainless steel" },
      { label: "Cylinder", value: "10.6 cu ft × 2" },
      { label: "Heat Input", value: "73,000 BTU/hr × 2" },
      { label: "Airflow", value: "400 CFM × 2" },
      { label: "Footprint", value: "31.5\" W (saves floor)" },
    ],
  },
  {
    model: "BTT50",
    name: "50/50 Stack Dryer",
    capacity: "50 lb × 2",
    price: 5580,
    photo: stackDryerPhoto,
    category: "stack-dryer",
    specs: [
      { label: "Front", value: "Stainless steel" },
      { label: "Cylinder", value: "14.8 cu ft × 2" },
      { label: "Heat Input", value: "95,000 BTU/hr × 2" },
      { label: "Airflow", value: "600 CFM × 2" },
      { label: "Footprint", value: "34.4\" W (saves floor)" },
    ],
  },
  {
    model: "BST30",
    name: "30-LB Stack Washer/Dryer",
    capacity: "30 lb",
    price: 5430,
    photo: comboPhoto,
    category: "combo",
    sqEquivalent: "SC30 stack",
    specs: [
      { label: "Configuration", value: "Washer (bottom) + Dryer (top)" },
      { label: "Wash Cylinder", value: "4.2 cu ft, 200g" },
      { label: "Dry Cylinder", value: "10.0 cu ft" },
      { label: "Heat Input", value: "73,000 BTU/hr" },
      { label: "Footprint", value: "31.4\" W (single-bay)" },
    ],
  },
  {
    model: "BST50",
    name: "50-LB Stack Washer/Dryer",
    capacity: "50 lb",
    price: 6060,
    photo: comboPhoto,
    category: "combo",
    sqEquivalent: "SC50 stack",
    specs: [
      { label: "Configuration", value: "Washer (bottom) + Dryer (top)" },
      { label: "Wash Cylinder", value: "6.3 cu ft, 200g" },
      { label: "Dry Cylinder", value: "14.8 cu ft" },
      { label: "Heat Input", value: "95,000 BTU/hr" },
      { label: "Footprint", value: "34.4\" W (single-bay)" },
    ],
  },
];

const WASHERS = SKUS.filter(s => s.category === "washer");
const SINGLE_DRYERS = SKUS.filter(s => s.category === "single-dryer");
const STACK_DRYERS = SKUS.filter(s => s.category === "stack-dryer");
const COMBOS = SKUS.filter(s => s.category === "combo");

// Speed Queen parts compatibility — pulled from the official Blue Whale USA
// parts catalog. `models` is only filled in where the catalog states the
// applicable models explicitly; left blank rather than guessed.
const SQ_COMPAT_PARTS: {
  part: string;
  price: number;
  sq: boolean;
  models?: string;
  photo?: string;
}[] = [
  { part: "Door seal", price: 25, sq: true, photo: partDoorSeal },
  { part: "Door glass (30-LB washer)", price: 40, sq: true, models: "BCT030 · BST30", photo: partDoorGlass },
  { part: "Door glass (40/60 washer)", price: 45, sq: true, models: "BCT040 · BCT060 · BST50", photo: partDoorGlass },
  { part: "Drive belt (40-LB washer)", price: 18, sq: true, models: "BCT040 · BST50", photo: partBelt },
  { part: "Inlet valve assembly", price: 65, sq: true, models: "All BCT · BST30 · BST50", photo: partInletValve },
  { part: "Solenoid valve", price: 17, sq: true, models: "All BCT · BST30 · BST50", photo: partSolenoidValve },
  { part: "Door lock solenoid", price: 35, sq: true, models: "All BCT · BST30 · BST50", photo: partDoorLockSolenoid },
  { part: "Bearing set (60-LB)", price: 52, sq: true, models: "BCT060", photo: partBearing },
  { part: "Coin acceptor", price: 130, sq: true, models: "All washers", photo: partCoinAcceptor },
  { part: "Ignition control (dryer)", price: 115, sq: true, models: "All BT · BTT · BST", photo: partIgnitionControl },
  { part: "Limit thermostat (dryer)", price: 12, sq: true, models: "All BT · BTT · BST", photo: partLimitThermostat },
  { part: "Controller (washer)", price: 220, sq: false, models: "All washers", photo: partController },
  { part: "Motor (60-LB washer)", price: 220, sq: false, models: "BCT060", photo: partMotor },
];

const US_STATES = [
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut",
  "Delaware", "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa",
  "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan",
  "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire",
  "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio",
  "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina", "South Dakota",
  "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington", "West Virginia",
  "Wisconsin", "Wyoming"
];

// Single source of truth — feeds both the visible FAQ accordion and the FAQPage schema
const FAQS: { q: string; a: string }[] = [
  {
    q: "What does Blue Whale USA equipment cost?",
    a: "30-LB washer $3,895 · 40-LB $4,433 · 60-LB $5,312. Dryers: BT035 35-LB $3,420 · BT055 55-LB $3,560. Stack dryers: BTT30 $4,750 · BTT50 $5,580. Stack combos: BST30 $5,430 · BST50 $6,060. Every price includes coin box and hoses. Freight and tax extra. 35% down with order, balance prior to shipment.",
  },
  {
    q: "What is 200g extraction on a commercial washer?",
    a: "200g extraction is the centrifugal spin force — 200 times the force of gravity. Higher G-force spins out more water before the drying cycle, reducing dryer time by 30–40% compared to 100g machines. That directly cuts your per-load gas and electric cost and increases throughput per machine. Blue Whale USA BCT Series washers achieve 200g extraction at all three capacities: 30 LB, 40 LB, and 60 LB.",
  },
  {
    q: "Are Blue Whale USA parts compatible with Speed Queen?",
    a: "Roughly 95% of consumable parts — belts, bearings, valves, door seals, glass, thermostats — are interchangeable with Speed Queen SC-series machines. Electronic controllers and motors are Blue Whale USA specific. This means most local Speed Queen distributors can supply consumable parts for Blue Whale USA equipment without special ordering.",
  },
  {
    q: "What is the footprint of a Blue Whale USA stack dryer?",
    a: "The BTT30 stack dryer is 31.5 inches wide — exactly one machine bay. The BTT50 is 34.4 inches wide. Both deliver two independent dryer compartments in a single floor position, doubling dryer capacity without expanding your floorplan. Each compartment runs its own cycle independently. The two-tier design makes stack dryers the highest-ROI capacity upgrade for space-constrained stores.",
  },
  {
    q: "Why is Blue Whale USA priced the way it is?",
    a: "Blue Whale USA is equipment-only and factory-direct. There is no dealer markup, no bundled design or install package, and no quote process — prices are published, from $3,895 to $6,060 per unit. You get a 200g hard-mount machine with a stainless front, a 2-year parts warranty, and a 200,000-cycle / 20-year rated design life. In exchange, you arrange your own installation, store design, and financing. That trade is the whole reason the number is what it is.",
  },
  {
    q: "What's included, and what's the warranty?",
    a: "Every Blue Whale USA machine ships with its coin box and hoses and carries a 2-year parts warranty against a rated design life of 200,000 cycles / 20 years. Freight and applicable taxes are extra and confirmed by zip code at time of order.",
  },
  {
    q: "How many BTUs do Blue Whale USA dryers use?",
    a: "BT035 (35-LB single dryer): 90,000 BTU/hr. BT055 (55-LB single dryer): 112,000 BTU/hr. BTT30 (30/30 stack dryer): 73,000 BTU/hr per compartment. BTT50 (50/50 stack dryer): 95,000 BTU/hr per compartment. All Blue Whale USA dryers are gas-fired. Verify your gas line capacity and venting requirements with a licensed HVAC contractor before ordering.",
  },
  {
    q: "What is a stack washer-dryer combo for a laundromat?",
    a: "A stack washer-dryer combo (Blue Whale USA BST Series) puts a front-load washer on the bottom and a tumble dryer on top in a single stacked unit — one bay, one drain, one power connection, complete wash-and-dry cycle. The BST30 has a 4.2 cu ft wash cylinder (200g extraction) and a 10.0 cu ft dry cylinder. The BST50 has a 6.3 cu ft wash cylinder and a 14.8 cu ft dry cylinder. Combo units are best when total square footage is the binding constraint.",
  },
  {
    q: "What is the lead time, and do you handle install and financing?",
    a: "Typically 30 to 60 days from a 35% deposit. Blue Whale USA is equipment-only and factory-direct, so you arrange installation, store design, and financing yourself — that's how the price stays this low. If you want help scoping the project before you order, email consult@washbizhub.com.",
  },
  {
    q: "Can I see Blue Whale USA machines running in a real laundromat?",
    a: "Yes. There is a giant laundromat at 8517 Venice Blvd & La Cienega in Los Angeles, California running a full Blue Whale USA package: five 60-LB washers, eight 40-LB washers, six 30-LB washers, and two 30-LB stack dryers. It is open to the public, so you can walk in and see the machines in service before you commit. That entire re-equip came to under $119,000 including freight, bases, install, coin boxes, and hoses.",
  },
  {
    q: "What are the dimensions of Blue Whale USA commercial washers?",
    a: "BCT030 (30-LB): 29 in wide × 34 in deep × 44.8 in high. BCT040 (40-LB): 30.6 in wide × 38.9 in deep × 47.3 in high. BCT060 (60-LB): 34.1 in wide × 41.6 in deep × 49.9 in high. Door bottom to floor is 14–14.9 in across the range. Allow additional clearance behind the machine for the water inlet and drain connections when laying out your floorplan.",
  },
  {
    q: "How much do Blue Whale USA machines weigh?",
    a: "Net weights: BCT030 440 lb, BCT040 540 lb, BCT060 680 lb, BT035 340 lb, BT055 438 lb, BTT30 580 lb, BTT50 690 lb, BST30 770 lb, BST50 910 lb. Shipping weights run roughly 30–60 lb higher, and slat-crated washers add more again (BCT030 580 lb, BCT040 680 lb, BCT060 840 lb). Confirm your floor loading and door widths against these figures before delivery.",
  },
  {
    q: "What gas, venting, water, and drain connections does the equipment need?",
    a: "Dryers are gas-fired with a 1/2 in NPT gas connection. Air outlets are 8 in on the BT035 and BT055, 8 in oval on the BTT30, and 10 in oval on the BTT50. Airflow is 600 CFM (BT035), 700 CFM (BT055), 2 × 400 CFM (BTT30), and 2 × 600 CFM (BTT50). Washers take two 3/4 in water inlet connections and a single 3 in drain, with the drain 4.3–4.9 in off the floor. Have a licensed contractor confirm gas capacity and venting before you order.",
  },
];

// ── Hero carousel slides — one per product family ──────────────────────────
const HERO_SLIDES = [
  {
    series: "BCT Series",
    label: "Hard-Mount Washer",
    tag: "200g Extraction",
    price: 3895,
    photo: washerPhoto,
    alt: "Blue Whale USA BCT hard-mount commercial washer",
    href: "#section-washers",
  },
  {
    series: "BTT Series",
    label: "Stack Dryer",
    tag: "Double Capacity Per Bay",
    price: 4750,
    photo: stackDryerPhoto,
    alt: "Blue Whale USA BTT stainless stack dryer",
    href: "#section-stack-dryers",
  },
  {
    series: "BT Series",
    label: "Single Dryer",
    tag: "35–55 LB Tumbler",
    price: 3420,
    photo: singleDryerPhoto,
    alt: "Blue Whale USA BT single tumble dryer",
    href: "#section-single-dryers",
  },
  {
    series: "BST Series",
    label: "Stack Combo",
    tag: "Washer + Dryer in One Bay",
    price: 5430,
    photo: comboPhoto,
    alt: "Blue Whale USA BST stack washer-dryer combo",
    href: "#section-combos",
  },
] as const;

function ProductCard({ sku }: { sku: Sku }) {
  const isTall = sku.category === "stack-dryer" || sku.category === "combo";
  // Height tuned per category so object-contain always shows the full machine.
  // Washer cutout is ~square; single dryer is 1:1.4 portrait; stack/combo are ~1:2 portrait.
  const imgH =
    sku.category === "stack-dryer" ? "h-[340px]" :
    sku.category === "combo"       ? "h-[340px]" :
    sku.category === "single-dryer"? "h-72"      :
                                     "h-64";       // washer
  return (
    <div
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-lg transition-shadow duration-200 overflow-hidden flex flex-col"
      data-testid={`card-sku-${sku.model.toLowerCase()}`}
    >
      {/* Header */}
      <div className="px-5 pt-5 pb-4 text-center border-b border-slate-100 dark:border-slate-800">
        <p className="text-[#042A71] text-[10px] font-black uppercase tracking-[0.18em] mb-1">Blue Whale USA</p>
        <h3
          className="text-[#042A71] dark:text-blue-300 text-3xl font-black leading-none"
          style={{ fontFamily: "'Bebas Neue', Impact, sans-serif", letterSpacing: "0.06em" }}
        >
          {sku.model}
        </h3>
        <span className="inline-block mt-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-medium px-3 py-0.5 rounded-full">
          {sku.capacity}
        </span>
      </div>

      {/* Product photo — cut-out PNG on gradient; object-contain shows the full machine */}
      <div
        className={`flex items-center justify-center p-6 bg-gradient-to-b from-white via-slate-50 to-blue-50/60 dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 ${imgH}`}
      >
        <img
          src={sku.photo}
          alt={`Blue Whale USA ${sku.model} — ${sku.name}`}
          className="max-h-full max-w-full object-contain drop-shadow-[0_12px_28px_rgba(4,42,113,0.18)]"
          loading="lazy"
          decoding="async"
        />
      </div>

      {/* Body */}
      <div className="flex flex-col flex-1 divide-y divide-slate-100 dark:divide-slate-800">
        {/* Name + price */}
        <div className="px-5 py-4 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">{sku.name}</p>
          <p className="text-4xl font-black text-slate-900 dark:text-white tabular-nums mt-1.5">
            ${sku.price.toLocaleString()}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">includes coin box + hoses</p>
        </div>

        {/* Specs */}
        <div className="flex-1">
          {sku.specs.map((s) => (
            <div key={s.label} className="flex justify-between items-center px-5 py-2.5 text-sm border-b border-slate-100 dark:border-slate-800 last:border-0">
              <span className="text-slate-500 dark:text-slate-400 shrink-0">{s.label}</span>
              <span className="font-semibold text-slate-900 dark:text-white text-right ml-4">{s.value}</span>
            </div>
          ))}
        </div>

        {/* SQ cross-ref + CTA */}
        <div className="px-5 py-4 space-y-3">
          {sku.sqEquivalent && (
            <div className="flex items-center gap-2 text-xs text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-950/30 border border-green-200/60 dark:border-green-900/40 rounded-lg px-3 py-2">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>Parts cross to Speed Queen <strong>{sku.sqEquivalent}</strong></span>
            </div>
          )}
          <Button
            size="lg"
            className="w-full rounded-full bg-[#C8A661] hover:bg-[#b89558] text-[#0A1628] font-bold border-0"
            asChild
            data-testid={`button-quote-${sku.model.toLowerCase()}`}
          >
            <a href="#get-quote">Quote {sku.model}</a>
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function BlueWhale() {
  const { toast } = useToast();

  // Hero product carousel
  const [heroIdx, setHeroIdx] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setHeroIdx(i => (i + 1) % HERO_SLIDES.length), 3800);
    return () => clearInterval(t);
  }, []);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    businessName: "",
    state: "",
    projectType: "",
    equipmentNeeds: "",
    message: "",
  });

  // ── Interactive package builder (live subtotal → prefills the quote) ──
  const [pkg, setPkg] = useState<Record<string, number>>({});
  const setQty = (model: string, qty: number) =>
    setPkg((p) => {
      const next = { ...p };
      if (qty <= 0) delete next[model];
      else next[model] = Math.min(qty, 99);
      return next;
    });
  const pkgItems = useMemo(() => SKUS.filter((s) => (pkg[s.model] ?? 0) > 0), [pkg]);
  const pkgUnits = useMemo(() => pkgItems.reduce((a, s) => a + pkg[s.model], 0), [pkgItems, pkg]);
  const pkgSubtotal = useMemo(() => pkgItems.reduce((a, s) => a + s.price * pkg[s.model], 0), [pkgItems, pkg]);
  const pkgDeposit = Math.round(pkgSubtotal * 0.35);

  const applyPackageToForm = () => {
    if (pkgItems.length === 0) return;
    const needs = pkgItems.map((s) => `${pkg[s.model]}× ${s.model} (${s.name})`).join(", ");
    setFormData((f) => ({ ...f, equipmentNeeds: needs, projectType: f.projectType || "retool" }));
    toast({
      title: "Package added to your quote",
      description: `${pkgUnits} unit${pkgUnits === 1 ? "" : "s"} · $${pkgSubtotal.toLocaleString()} equipment subtotal`,
    });
    document.getElementById("get-quote")?.scrollIntoView({ behavior: "smooth" });
  };

  const submitMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await apiRequest("POST", "/api/leads/equipment-quote", {
        ...data,
        clientId: getClientId(),
        source: "blue-whale",
        message: `[Blue Whale USA inquiry] ${data.message || data.equipmentNeeds || ""}`,
      });
      const json = await res.json();
      if (data.email) markLeadCaptured(data.email);
      return json;
    },
    onSuccess: () => {
      toast({
        title: "Quote request sent",
        description: "Larry's team will reach out with pricing, freight, and lead time for your area.",
      });
      setFormData({ name: "", email: "", phone: "", businessName: "", state: "", projectType: "", equipmentNeeds: "", message: "" });
    },
    onError: () => {
      toast({ title: "Submission error", description: `Please try again or email ${EQUIPMENT_EMAIL}.`, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.phone) {
      toast({ title: "Required fields", description: "Name, email, and phone are required.", variant: "destructive" });
      return;
    }
    submitMutation.mutate(formData);
  };

  const structuredData = [
    // ── 1. Breadcrumb ───────────────────────────────────────────────────────
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://washbizhub.com/" },
        { "@type": "ListItem", "position": 2, "name": "Laundromat Equipment", "item": "https://washbizhub.com/equipment" },
        { "@type": "ListItem", "position": 3, "name": "Blue Whale USA Equipment", "item": "https://washbizhub.com/bluewhaleusa" },
      ],
    },
    // ── 2. ProductGroup with full specs and offer details ───────────────────
    {
      "@context": "https://schema.org",
      "@type": "ProductGroup",
      "name": "Blue Whale USA Commercial Laundry Equipment",
      "description": "Factory-direct commercial laundry equipment for US laundromats. 200g hard-mount washers (30/40/60 LB) from $3,895. Stainless-front stack dryers from $4,750. Single dryers from $3,420. Stack combos from $5,430. 95% consumable parts interchangeability with Speed Queen SC-series. 2-year parts warranty. 200,000-cycle / 20-year design life. Every unit ships with coin box and hoses.",
      "url": "https://washbizhub.com/bluewhaleusa",
      "brand": {
        "@type": "Brand",
        "name": "Blue Whale USA",
        "description": "Factory-direct budget commercial laundry equipment for US laundromat operators. Priced 25–40% below Dexter and Continental Girbau for comparable specifications.",
      },
      "audience": { "@type": "BusinessAudience", "audienceType": "Laundromat Owner", "businessType": "Laundromat" },
      "hasVariant": SKUS.map(item => ({
        "@type": "Product",
        "name": `Blue Whale USA ${item.model} — ${item.name}`,
        "sku": item.model,
        "description": `Blue Whale USA ${item.name} commercial laundry machine for laundromats. ${item.specs.map(s => `${s.label}: ${s.value}`).join(". ")}.`,
        "brand": { "@type": "Brand", "name": "Blue Whale USA" },
        "material": "Stainless steel front panel",
        // Full manufacturer spec table, so answer engines can quote exact
        // dimensions, weights, gas connections and airflow per model.
        "additionalProperty": specsForModel(item.model).map((s) => ({
          "@type": "PropertyValue",
          "name": s.label,
          "value": s.value,
        })),
        "category": item.category === "washer" ? "Commercial Laundry Washers"
          : item.category === "stack-dryer" ? "Commercial Stack Dryers"
          : item.category === "single-dryer" ? "Commercial Single Dryers"
          : "Commercial Washer-Dryer Combos",
        "offers": {
          "@type": "Offer",
          "price": item.price,
          "priceCurrency": "USD",
          "availability": "https://schema.org/InStock",
          "itemCondition": "https://schema.org/NewCondition",
          "priceValidUntil": "2026-12-31",
          "seller": {
            "@type": "Organization",
            "name": "WashBizHub",
            "url": "https://washbizhub.com",
          },
          "includesObject": ["Coin box", "Supply hoses"],
          "warrantyPromise": {
            "@type": "WarrantyPromise",
            "durationOfWarranty": { "@type": "QuantitativeValue", "value": 2, "unitCode": "ANN" },
          },
        },
      })),
      "hasOfferCatalog": {
        "@type": "OfferCatalog",
        "name": "Blue Whale USA Equipment Catalog",
        "numberOfItems": SKUS.length,
        "url": "https://washbizhub.com/bluewhaleusa",
      },
    },
    // ── 3. FAQPage — feeds rich results and AI answer engines ───────────────
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": FAQS.map((f) => ({
        "@type": "Question",
        "name": f.q,
        "acceptedAnswer": { "@type": "Answer", "text": f.a },
      })),
    },
    // ── 4. LocalBusiness — the dealer contact ──────────────────────────────
    {
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      "name": "Larry Larsen — Blue Whale USA Equipment Partner",
      "description": "Authorized Blue Whale USA equipment contact with 45+ years in commercial laundry. Handles equipment inquiries, pricing, and freight quotes for US laundromat operators. DRE 494620.",
      "email": "equipment@washbizhub.com",
      "areaServed": "United States",
      "url": "https://washbizhub.com/bluewhaleusa",
      "memberOf": { "@type": "Organization", "name": "WashBizHub", "url": "https://washbizhub.com" },
      "knowsAbout": [
        "Commercial Laundry Equipment",
        "Laundromat Retool",
        "Blue Whale USA Equipment",
        "Speed Queen Compatible Parts",
        "Commercial Washer Specifications",
        "Commercial Dryer Specifications",
      ],
    },
    // ── 5. WebPage + Speakable — helps voice search and AI models ──────────
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "url": "https://washbizhub.com/bluewhaleusa",
      "name": "Blue Whale USA Commercial Laundry Equipment — Factory-Direct Washers & Dryers",
      "description": "Factory-direct commercial laundry equipment for US laundromats. 200g hard-mount washers from $3,895, stack dryers from $4,750, single dryers from $3,420, stack combos from $5,430.",
      "speakable": {
        "@type": "SpeakableSpecification",
        "cssSelector": ["h1", "h2", ".speakable"],
      },
      "breadcrumb": {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://washbizhub.com/" },
          { "@type": "ListItem", "position": 2, "name": "Equipment", "item": "https://washbizhub.com/equipment" },
          { "@type": "ListItem", "position": 3, "name": "Blue Whale USA", "item": "https://washbizhub.com/bluewhaleusa" },
        ],
      },
    },
  ];

  return (
    <>
      <SEO
        title="Blue Whale USA Commercial Washers from $3,895 — Factory-Direct Laundromat Equipment | WashBizHub"
        description="Factory-direct commercial laundry equipment from Larry Larsen. 200g hard-mount washers $3,895–$5,312. Stainless stack dryers from $4,750. 95% Speed Queen parts. 2-year warranty. Published pricing — no quote games."
        canonicalUrl="/bluewhaleusa"
        ogImage="/blue-whale-og.png"
        structuredData={structuredData}
      />

      <div className="min-h-screen bg-background" data-testid="page-blue-whale">

        {/* HERO — actual machines front and center */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#042A71]/[0.05] via-background to-background border-b">
          <img
            src={heroFlag}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.14] md:opacity-[0.18]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/40" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_40%,rgba(200,166,97,0.10),transparent_55%)]" />

          <div className="relative container mx-auto px-4 py-14 md:py-20">
            <div className="grid lg:grid-cols-[1fr_auto] gap-10 xl:gap-16 items-center">

              {/* Copy */}
              <div className="max-w-xl space-y-5">
                <Badge className="bg-[#C8A661] hover:bg-[#C8A661] text-[#0A1628] border-0 rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide" data-testid="badge-partner">
                  PARTNER LINE · LARRY LARSEN · DRE 494620
                </Badge>
                <h1 className="text-4xl md:text-5xl font-bold leading-tight text-foreground" data-testid="hero-headline">
                  Commercial laundry equipment at <span className="text-[#042A71]">a fraction of the price.</span>
                </h1>
                <p className="text-lg text-muted-foreground leading-relaxed">
                  Blue Whale USA is the budget line for owners done overpaying for new machines. 200g hard-mount washers from <span className="font-bold text-foreground">$3,895</span>, stainless stack dryers from <span className="font-bold text-foreground">$4,750</span> — factory-direct, every price published right on this page.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Button
                    size="lg"
                    className="rounded-full bg-[#C8A661] text-[#0A1628] font-bold px-7 border-0"
                    asChild
                    data-testid="button-hero-quote"
                  >
                    <a href="#equipment">
                      See the Lineup
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </a>
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="rounded-full font-semibold px-7"
                    asChild
                    data-testid="button-hero-email"
                  >
                    <a href={EQUIPMENT_EMAIL_HREF}>
                      <Mail className="mr-2 h-4 w-4" />
                      Email {EQUIPMENT_EMAIL}
                    </a>
                  </Button>
                </div>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-[#C8A661]" /> 95% Speed Queen parts</span>
                  <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-[#C8A661]" /> 2-year parts warranty</span>
                  <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-[#C8A661]" /> 30–60 day delivery</span>
                </div>
              </div>

              {/* ── Hero product carousel — rotates through all 4 families ── */}
              <div className="hidden lg:flex flex-col items-center gap-4 shrink-0">
                {/* Card shell — fixed width; image height transitions with the slide */}
                <div className="relative w-[260px]">
                  {HERO_SLIDES.map((slide, i) => (
                    <a
                      key={slide.series}
                      href={slide.href}
                      aria-label={`View ${slide.label} details`}
                      className="group block rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#042A71]"
                      style={{
                        position: i === 0 ? "relative" : "absolute",
                        inset: 0,
                        opacity: i === heroIdx ? 1 : 0,
                        transition: "opacity 0.65s ease-in-out",
                        pointerEvents: i === heroIdx ? "auto" : "none",
                        zIndex: i === heroIdx ? 10 : 0,
                      }}
                    >
                      {/* Image zone — fixed 320px for all slides so the card never resizes */}
                      <div
                        className="relative flex items-center justify-center p-5 bg-gradient-to-b from-white via-slate-50 to-blue-50/70 dark:from-slate-800 dark:to-slate-900 overflow-hidden"
                        style={{ height: 320 }}
                      >
                        <img
                          src={slide.photo}
                          alt={slide.alt}
                          className="max-h-full max-w-full object-contain drop-shadow-[0_12px_28px_rgba(4,42,113,0.18)] transition-transform duration-300 group-hover:scale-[1.04]"
                          loading="eager"
                          decoding="async"
                        />
                      </div>

                      {/* Label strip */}
                      <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800 text-center">
                        <p className="text-[9px] font-black text-[#042A71] dark:text-blue-400 uppercase tracking-[0.22em] mb-0.5">
                          {slide.series}
                        </p>
                        <p
                          className="font-black text-[#042A71] dark:text-blue-300 text-xl leading-none"
                          style={{ fontFamily: "'Bebas Neue', Impact, sans-serif", letterSpacing: "0.05em" }}
                        >
                          {slide.label}
                        </p>
                        <span className="inline-block mt-1.5 bg-[#042A71]/8 dark:bg-blue-900/40 text-[#042A71] dark:text-blue-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                          {slide.tag}
                        </span>
                        <p className="text-base font-black text-slate-900 dark:text-white mt-2">
                          from <span className="text-[#042A71] dark:text-blue-300">${slide.price.toLocaleString()}</span>
                        </p>
                        <p className="text-[11px] text-[#042A71] dark:text-blue-400 font-semibold mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          View specs &amp; pricing ↓
                        </p>
                      </div>
                    </a>
                  ))}
                </div>

                {/* Dot nav */}
                <div className="flex items-center gap-2 mt-1">
                  {HERO_SLIDES.map((slide, i) => (
                    <button
                      key={slide.series}
                      aria-label={`Show ${slide.label}`}
                      onClick={() => setHeroIdx(i)}
                      className="rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#042A71]"
                      style={{
                        width: i === heroIdx ? 20 : 8,
                        height: 8,
                        background: i === heroIdx ? "#042A71" : "#cbd5e1",
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* WHY BLUE WHALE — the three reasons, up front */}
        <section className="border-b bg-card">
          <div className="container mx-auto px-4 py-12 md:py-14">
            <div className="text-center mb-8">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2">Why owners choose Blue Whale USA</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">Same job as the premium brands — washing and drying clothes — without the premium price.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-5 max-w-5xl mx-auto">
              {[
                { icon: DollarSign, title: "A fraction of the price", body: "Factory-direct and equipment-only — 200g washers from $3,895 vs. far more for comparable premium lines. No dealer markup, no full-service bundle you didn't ask for." },
                { icon: ShieldCheck, title: "Parts interchangeable with Speed Queen", body: "Wear parts — belts, bearings, valves, seals, glass — cross to Speed Queen SC-series, so your existing tech and parts house already cover you on day one." },
                { icon: Award, title: "Published pricing, no quote games", body: "Every SKU's price is printed on this page. Build your package, see the total, send it to Larry — no \"request a quote\" wall, no surprise markup." },
              ].map((item, i) => (
                <Card key={i} data-testid={`why-item-${i}`}>
                  <CardContent className="p-6">
                    <div className="rounded-full bg-[#042A71]/10 dark:bg-[#042A71]/30 p-2.5 w-fit mb-3">
                      <item.icon className="h-5 w-5 text-[#042A71] dark:text-blue-300" />
                    </div>
                    <h3 className="font-bold text-foreground mb-1.5">{item.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.body}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* ─── EQUIPMENT — full per-SKU product cards ─── */}
        <section id="equipment" className="bg-muted/40 scroll-mt-20">
          <div className="container mx-auto px-4 py-14 md:py-20">

            {/* Washers */}
            <div id="section-washers" className="mb-14 scroll-mt-24">
              <div className="text-center mb-8">
                <p className="text-[#042A71] text-xs font-bold uppercase tracking-widest mb-3">BCT Series · Hard-Mount Washers</p>
                <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">Commercial Washer Lineup</h2>
                <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                  200g extraction, hard-mount, stainless front — the workhorse of a budget retool. Three sizes, three prices, no quote required.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {WASHERS.map(sku => <ProductCard key={sku.model} sku={sku} />)}
              </div>
            </div>

            {/* Stack Dryers */}
            <div id="section-stack-dryers" className="mb-14 scroll-mt-24">
              <div className="text-center mb-8">
                <p className="text-[#042A71] text-xs font-bold uppercase tracking-widest mb-3">BTT Series · Stack Dryers</p>
                <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">Stack Dryers — Double the Capacity Per Square Foot</h2>
                <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                  Two dryers in one footprint. Stainless front. Reversing standard. The go-to choice when floor space is the constraint.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-5 max-w-3xl mx-auto">
                {STACK_DRYERS.map(sku => <ProductCard key={sku.model} sku={sku} />)}
              </div>
            </div>

            {/* Single Dryers */}
            <div id="section-single-dryers" className="mb-14 scroll-mt-24">
              <div className="text-center mb-8">
                <p className="text-[#042A71] text-xs font-bold uppercase tracking-widest mb-3">BT Series · Single Dryers</p>
                <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">Single Dryers — Large-Load Workhorses</h2>
                <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                  35-LB and 55-LB single tumblers for fluff-and-fold operators and big-load demand. Same stainless front.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-5 max-w-3xl mx-auto">
                {SINGLE_DRYERS.map(sku => <ProductCard key={sku.model} sku={sku} />)}
              </div>
            </div>

            {/* Combos */}
            <div id="section-combos" className="scroll-mt-24">
              <div className="text-center mb-8">
                <p className="text-[#042A71] text-xs font-bold uppercase tracking-widest mb-3">BST Series · Stack Washer/Dryer Combos</p>
                <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">All-In-One Stack Combo</h2>
                <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                  Washer below, dryer above — one bay, full cycle. Best when total square footage is tight.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-5 max-w-3xl mx-auto">
                {COMBOS.map(sku => <ProductCard key={sku.model} sku={sku} />)}
              </div>
            </div>

            {/* Terms strip */}
            <div className="mt-12 rounded-xl border bg-muted/40 px-6 md:px-8 py-6 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-center md:text-left">
                <p className="text-[#042A71] text-xs font-bold uppercase tracking-widest mb-1">Order Terms</p>
                <p className="text-base font-semibold text-foreground">35% down with order · balance prior to shipment · freight and tax extra · 30–60 day delivery</p>
              </div>
              <Button
                size="lg"
                className="rounded-full bg-[#C8A661] text-[#0A1628] font-bold border-0 shrink-0"
                asChild
                data-testid="button-equipment-quote"
              >
                <a href="#get-quote">
                  Lock in pricing
                  <ArrowRight className="ml-2 h-4 w-4" />
                </a>
              </Button>
            </div>
          </div>
        </section>

        {/* ─── FULL SPECIFICATIONS — manufacturer data, in the DOM and crawlable ─── */}
        <section id="specifications" className="container mx-auto px-4 py-14 md:py-20 scroll-mt-20">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-8">
              <Badge variant="secondary" className="mb-3">Manufacturer Specifications</Badge>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">Every Number, Published</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                The complete factory spec tables — dimensions, cylinder volumes, gas and water connections, airflow, and weights. Enough to lay out a floorplan and brief a contractor without waiting on a rep.
              </p>
            </div>

            <div className="space-y-4">
              {SPEC_TABLES.map((t, ti) => (
                <details
                  key={t.id}
                  open={ti === 0}
                  className="group rounded-xl border bg-card overflow-hidden"
                  data-testid={`spec-table-${t.id}`}
                >
                  <summary className="cursor-pointer list-none px-5 md:px-6 py-4 flex items-center justify-between gap-4 hover:bg-muted/40">
                    <div className="min-w-0">
                      <h3 className="font-bold text-foreground flex items-center gap-2">
                        <Ruler className="h-4 w-4 text-[#042A71] dark:text-blue-300 shrink-0" />
                        <span className="truncate">{t.family}</span>
                      </h3>
                      <p className="text-sm text-muted-foreground mt-0.5">{t.blurb}</p>
                    </div>
                    <span className="shrink-0 text-muted-foreground text-xs font-semibold uppercase tracking-wide">
                      <span className="group-open:hidden">Show</span>
                      <span className="hidden group-open:inline">Hide</span>
                    </span>
                  </summary>
                  <div className="overflow-x-auto border-t">
                    <table className="w-full text-sm">
                      <caption className="sr-only">{t.family} — full manufacturer specifications</caption>
                      <thead>
                        <tr className="bg-muted/50">
                          <th scope="col" className="text-left font-semibold px-4 py-2.5 min-w-[220px]">Specification</th>
                          {t.models.map((m) => (
                            <th
                              key={m}
                              scope="col"
                              colSpan={t.subHeadings ? 2 : 1}
                              className="text-left font-semibold px-4 py-2.5 whitespace-nowrap"
                            >
                              {m}
                            </th>
                          ))}
                        </tr>
                        {t.subHeadings && (
                          <tr className="bg-muted/30">
                            <th scope="col" className="px-4 py-1.5" />
                            {t.subHeadings.map((s, i) => (
                              <th
                                key={i}
                                scope="col"
                                className="text-left px-4 py-1.5 text-xs font-medium text-muted-foreground whitespace-nowrap"
                              >
                                {s}
                              </th>
                            ))}
                          </tr>
                        )}
                      </thead>
                      <tbody>
                        {t.rows.map((r, ri) => (
                          <tr key={ri} className="border-t">
                            <th scope="row" className="text-left font-normal text-muted-foreground px-4 py-2 align-top">
                              {r.label}
                            </th>
                            {r.values.map((v, vi) => (
                              <td key={vi} className="px-4 py-2 text-foreground whitespace-nowrap tabular-nums">
                                {v}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              ))}
            </div>

            <p className="text-xs text-muted-foreground mt-4 text-center max-w-3xl mx-auto">
              Specifications as published by the manufacturer. Confirm gas capacity, venting, water supply, and floor loading with a licensed contractor before ordering.
            </p>
          </div>
        </section>

        {/* ─── PACKAGE BUILDER — turn published prices into a live quote ─── */}
        <section id="build-package" className="bg-card border-y scroll-mt-20">
          <div className="container mx-auto px-4 py-14 md:py-20">
            <div className="text-center mb-8">
              <Badge variant="secondary" className="mb-3">Build Your Package</Badge>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">Price Your Whole Store in 60 Seconds</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Set quantities, watch the total update live, then send the exact package to Larry — already filled in. No back-and-forth.
              </p>
            </div>

            <div className="grid lg:grid-cols-3 gap-6 max-w-6xl mx-auto items-start">
              {/* SKU pickers */}
              <div className="lg:col-span-2 space-y-3">
                {SKUS.map((sku) => {
                  const qty = pkg[sku.model] ?? 0;
                  return (
                    <div
                      key={sku.model}
                      className={`flex items-center gap-3 sm:gap-4 rounded-lg border p-3 sm:p-4 transition-colors ${qty > 0 ? "border-[#C8A661]/50 bg-[#C8A661]/10" : "bg-background"}`}
                      data-testid={`builder-row-${sku.model.toLowerCase()}`}
                    >
                      <div className="hidden sm:flex w-14 h-14 shrink-0 items-center justify-center rounded-md bg-muted/40 p-1.5">
                        <img src={sku.photo} alt="" className="max-h-full max-w-full object-contain" loading="lazy" decoding="async" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-foreground" style={{ fontFamily: "'Bebas Neue', Impact, sans-serif", letterSpacing: "0.04em" }}>{sku.model}</span>
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">{sku.capacity}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{sku.name}</p>
                        <p className="text-sm font-semibold text-foreground tabular-nums mt-0.5">${sku.price.toLocaleString()}<span className="text-xs font-normal text-muted-foreground"> / unit</span></p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          size="icon"
                          variant="outline"
                          className="rounded-full"
                          onClick={() => setQty(sku.model, qty - 1)}
                          disabled={qty === 0}
                          aria-label={`Remove one ${sku.model}`}
                          data-testid={`builder-minus-${sku.model.toLowerCase()}`}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <span className="w-8 text-center font-bold tabular-nums text-foreground" data-testid={`builder-qty-${sku.model.toLowerCase()}`}>{qty}</span>
                        <Button
                          size="icon"
                          variant="outline"
                          className="rounded-full"
                          onClick={() => setQty(sku.model, qty + 1)}
                          aria-label={`Add one ${sku.model}`}
                          data-testid={`builder-plus-${sku.model.toLowerCase()}`}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Live summary */}
              <Card className="lg:sticky lg:top-24">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <ListChecks className="h-4 w-4 text-[#042A71] dark:text-blue-300" />
                    Your Package
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  {pkgItems.length === 0 ? (
                    <div className="text-center py-8">
                      <Calculator className="h-8 w-8 text-muted-foreground/40 mx-auto mb-3" />
                      <p className="text-sm text-muted-foreground">Add machines on the left to see your equipment total and 35% deposit.</p>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-2 mb-4">
                        {pkgItems.map((s) => (
                          <div key={s.model} className="flex items-center justify-between gap-2 text-sm" data-testid={`builder-summary-${s.model.toLowerCase()}`}>
                            <span className="text-muted-foreground truncate">{pkg[s.model]}× {s.model}</span>
                            <span className="font-semibold tabular-nums shrink-0">${(s.price * pkg[s.model]).toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                      <div className="border-t pt-3 space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">{pkgUnits} unit{pkgUnits === 1 ? "" : "s"}</span>
                        </div>
                        <div className="flex items-baseline justify-between">
                          <span className="text-sm text-muted-foreground">Equipment subtotal</span>
                          <span className="text-2xl font-bold text-foreground tabular-nums" data-testid="builder-subtotal">${pkgSubtotal.toLocaleString()}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">35% down to order</span>
                          <span className="font-semibold tabular-nums text-[#042A71] dark:text-[#C8A661]" data-testid="builder-deposit">${pkgDeposit.toLocaleString()}</span>
                        </div>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-3 leading-snug">
                        Includes coin boxes + hoses. Freight and tax extra — Larry confirms exact freight for your zip.
                      </p>
                      <Button
                        className="w-full rounded-full bg-[#C8A661] text-[#0A1628] font-bold border-0 mt-4"
                        onClick={applyPackageToForm}
                        data-testid="button-apply-package"
                      >
                        Send this package to Larry
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full mt-2 text-muted-foreground"
                        onClick={() => setPkg({})}
                        data-testid="button-clear-package"
                      >
                        <Trash2 className="mr-2 h-3.5 w-3.5" />
                        Clear
                      </Button>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* INSTALL GALLERY — proving real machines in real stores */}
        <section className="container mx-auto px-4 py-14 md:py-20">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-8">
              <Badge variant="secondary" className="mb-3">Installed & Running</Badge>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">Real Stores. Real Machines.</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Photos from active Blue Whale USA installs — not stock photography.
              </p>
            </div>
            <div className="grid md:grid-cols-2 gap-5">
              <figure className="rounded-xl overflow-hidden border bg-card">
                <img
                  src={installWasherTouch}
                  alt="Close-up of a row of Blue Whale USA BCT washers showing touchscreen controls and stainless front panels"
                  className="w-full h-72 object-cover"
                  loading="lazy"
                  decoding="async"
                  data-testid="img-install-washer-touch"
                />
                <figcaption className="px-4 py-3 text-sm text-muted-foreground border-t">
                  <span className="font-semibold text-foreground">BCT Washer Row</span> — touchscreen controls, vault locks, coin-ready hardware.
                </figcaption>
              </figure>
              <figure className="rounded-xl overflow-hidden border bg-card">
                <img
                  src={installDryerWall}
                  alt="Full wall of installed Blue Whale USA stack dryers in a commercial laundromat"
                  className="w-full h-72 object-cover"
                  loading="lazy"
                  decoding="async"
                  data-testid="img-install-dryer-wall"
                />
                <figcaption className="px-4 py-3 text-sm text-muted-foreground border-t">
                  <span className="font-semibold text-foreground">BTT Stack Dryer Wall</span> — 10 stacks = 20 dryers in roughly 28 linear feet.
                </figcaption>
              </figure>
            </div>

            {/* Photographs straight out of the Blue Whale USA factory catalog */}
            <div className="grid sm:grid-cols-3 gap-5 mt-5">
              <figure className="rounded-xl overflow-hidden border bg-card">
                <img
                  src={realWasherRow}
                  alt="A row of installed Blue Whale USA 40-LB 200g hard-mount washers running in a working laundromat"
                  width={396}
                  height={463}
                  className="w-full h-56 object-cover"
                  loading="lazy"
                  decoding="async"
                  data-testid="img-real-washer-row"
                />
                <figcaption className="px-4 py-3 text-sm text-muted-foreground border-t">
                  <span className="font-semibold text-foreground">40-LB 200g washers</span> — customer store, in service.
                </figcaption>
              </figure>
              <figure className="rounded-xl overflow-hidden border bg-card">
                <img
                  src={realStackDryerWall}
                  alt="Installed Blue Whale USA 50-LB stack dryers with 30-LB stack dryers at the end of the run"
                  width={469}
                  height={475}
                  className="w-full h-56 object-cover"
                  loading="lazy"
                  decoding="async"
                  data-testid="img-real-stack-dryers"
                />
                <figcaption className="px-4 py-3 text-sm text-muted-foreground border-t">
                  <span className="font-semibold text-foreground">50-LB stack dryers</span> — 30-LB stacks at the end of the run.
                </figcaption>
              </figure>
              <figure className="rounded-xl overflow-hidden border bg-card">
                <img
                  src={realGiantLaundromat}
                  alt="Interior of a giant Los Angeles laundromat fully equipped with Blue Whale USA washers and stack dryers"
                  width={466}
                  height={353}
                  className="w-full h-56 object-cover"
                  loading="lazy"
                  decoding="async"
                  data-testid="img-real-giant-laundromat"
                />
                <figcaption className="px-4 py-3 text-sm text-muted-foreground border-t">
                  <span className="font-semibold text-foreground">Full store re-equip</span> — Los Angeles, open to the public.
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* SPEED QUEEN COMPATIBILITY */}
        <section className="bg-card border-y">
          <div className="container mx-auto px-4 py-12 md:py-16">
            <div className="grid lg:grid-cols-2 gap-10 items-start max-w-6xl mx-auto">
              <div>
                <Badge variant="secondary" className="mb-3">Parts Compatibility</Badge>
                <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                  95% Speed Queen parts compatibility
                </h2>
                <p className="text-base text-muted-foreground mb-5 leading-relaxed">
                  This is the part nobody else talks about. The consumables that wear out on a busy laundromat — belts, bearings, door seals, glass, inlet valves, drain valves, door locks, thermostats — are <strong className="text-foreground">cross-compatible with Speed Queen SC-series machines</strong>.
                </p>
                <p className="text-base text-muted-foreground mb-5 leading-relaxed">
                  That means your existing repair tech can service Blue Whale USA on day one. Your parts house already stocks the consumables. You're not stranded on a proprietary supply chain.
                </p>
                <div className="rounded-md bg-[#042A71]/5 dark:bg-[#042A71]/20 border border-[#042A71]/20 p-4">
                  <div className="flex items-start gap-2.5">
                    <Sparkles className="h-5 w-5 text-[#042A71] dark:text-blue-300 shrink-0 mt-0.5" />
                    <p className="text-sm text-foreground">
                      <strong>Not compatible:</strong> electronic controllers, inverters, and motors. These are Blue Whale USA specific. Larry stocks them and ships from California.
                    </p>
                  </div>
                </div>
              </div>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Package className="h-4 w-4 text-[#042A71] dark:text-blue-300" />
                    Sample parts pricing
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-2">
                    {SQ_COMPAT_PARTS.map((p, i) => (
                      <div key={i} className="flex items-center justify-between gap-3 py-2 border-b last:border-0 text-sm" data-testid={`part-${i}`}>
                        <div className="flex items-center gap-2.5 min-w-0">
                          {p.photo ? (
                            <img
                              src={p.photo}
                              alt={`Blue Whale USA ${p.part} replacement part`}
                              width={200}
                              height={200}
                              className="h-9 w-9 rounded border bg-white object-contain shrink-0"
                              loading="lazy"
                              decoding="async"
                              data-testid={`part-photo-${i}`}
                            />
                          ) : (
                            <span className="h-9 w-9 rounded border bg-muted/50 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              {p.sq ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-green-600 dark:text-green-400 shrink-0" />
                              ) : (
                                <span className="h-3.5 w-3.5 rounded-full bg-muted shrink-0" />
                              )}
                              <span className="text-foreground truncate">{p.part}</span>
                            </div>
                            {p.models && (
                              <div className="text-[11px] text-muted-foreground truncate pl-5">{p.models}</div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-semibold tabular-nums">${p.price}</span>
                          {p.sq && <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-green-600/30 text-green-700 dark:text-green-400">SQ</Badge>}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground mt-4">
                    Full parts catalog (60+ SKUs) available on request. <span className="text-foreground">SQ</span> = interchangeable with Speed Queen SC-series.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* REAL INSTALL REFERENCE */}
        <section className="container mx-auto px-4 py-12 md:py-16">
          <Card className="max-w-5xl mx-auto overflow-hidden">
            <div className="grid md:grid-cols-5 gap-0">
              <div className="md:col-span-2 relative border-b md:border-b-0 md:border-r min-h-[220px]">
                <img
                  src={realGiantLaundromat}
                  alt="The giant Los Angeles laundromat at Venice Blvd and La Cienega, equipped throughout with Blue Whale USA washers and stack dryers"
                  width={466}
                  height={353}
                  className="absolute inset-0 w-full h-full object-cover"
                  loading="lazy"
                  decoding="async"
                  data-testid="img-reference-store"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#042A71]/90 via-[#042A71]/60 to-[#042A71]/20" />
                <div className="relative h-full min-h-[220px] p-6 md:p-8 flex flex-col justify-end">
                  <Badge className="bg-[#C8A661] text-[#042A71] hover:bg-[#C8A661] border-0 self-start mb-3 font-bold">REAL INSTALL</Badge>
                  <div className="text-4xl md:text-5xl font-bold mb-1 tabular-nums text-white">$119K</div>
                  <div className="text-white/80 text-sm">total project · turnkey</div>
                </div>
              </div>
              <div className="md:col-span-3 p-6 md:p-8">
                <h3 className="text-xl md:text-2xl font-bold text-foreground mb-2 flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-[#042A71] dark:text-blue-300" />
                  Venice Blvd & La Cienega · Los Angeles
                </h3>
                <p className="text-sm font-medium text-foreground mb-3 flex items-start gap-1.5">
                  <MapPin className="h-4 w-4 text-[#C8A661] shrink-0 mt-0.5" />
                  <span>8517 Venice Blvd &amp; La Cienega, Los Angeles, California — open to the public. Walk in and see the machines running before you buy.</span>
                </p>
                <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
                  A complete giant-laundromat re-equip done for under $119,000 — including freight, bases, install, coin boxes, and hoses.
                </p>
                <ul className="text-sm text-foreground space-y-1.5">
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" /> Five 60-LB washers</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" /> Eight 40-LB washers</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" /> Six 30-LB washers</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" /> Two 30-LB stack dryers</li>
                </ul>
              </div>
            </div>
          </Card>
        </section>

        {/* WHAT YOU GET — Blue Whale USA on its own terms, no cross-brand comparison */}
        <section className="bg-card border-y">
          <div className="container mx-auto px-4 py-12 md:py-16">
            <div className="max-w-5xl mx-auto">
              <div className="text-center mb-8">
                <Badge variant="secondary" className="mb-3">Equipment-Only · Factory-Direct</Badge>
                <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
                  What you get with Blue Whale USA
                </h2>
                <p className="text-muted-foreground max-w-2xl mx-auto">
                  Published prices, straight from the factory. Here's exactly what's in the box — and what isn't.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <Card className="border-2 border-[#042A71]/30">
                  <CardHeader>
                    <Badge className="bg-[#C8A661] text-[#0A1628] border-0 self-start mb-2 rounded-full">WHAT'S INCLUDED</Badge>
                    <CardTitle className="text-2xl">In the box</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    <div className="flex items-start gap-2 text-sm"><CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" /><span><strong>Published prices</strong> — $3,895 to $6,060 per unit</span></div>
                    <div className="flex items-start gap-2 text-sm"><CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" /><span>200g hard-mount, stainless front, 2-year parts warranty</span></div>
                    <div className="flex items-start gap-2 text-sm"><CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" /><span>95% Speed Queen parts compatibility on consumables</span></div>
                    <div className="flex items-start gap-2 text-sm"><CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" /><span>Coin box and hoses ship with every machine</span></div>
                    <div className="flex items-start gap-2 text-sm"><CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" /><span>200,000-cycle / 20-year rated design life</span></div>
                    <div className="pt-3">
                      <Button className="w-full rounded-full bg-[#042A71] hover:bg-[#031f55] text-white font-semibold" asChild data-testid="button-included-quote">
                        <a href="#get-quote">Get Blue Whale USA Quote</a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <Badge variant="secondary" className="self-start mb-2 rounded-full">PLAN FOR THIS</Badge>
                    <CardTitle className="text-2xl">What you arrange</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    <div className="flex items-start gap-2 text-sm text-muted-foreground"><span className="h-4 w-4 shrink-0 mt-0.5">·</span><span>Installation and hookup by your own contractor</span></div>
                    <div className="flex items-start gap-2 text-sm text-muted-foreground"><span className="h-4 w-4 shrink-0 mt-0.5">·</span><span>Store design and floorplan layout</span></div>
                    <div className="flex items-start gap-2 text-sm text-muted-foreground"><span className="h-4 w-4 shrink-0 mt-0.5">·</span><span>Financing — equipment is sold outright</span></div>
                    <div className="flex items-start gap-2 text-sm text-muted-foreground"><span className="h-4 w-4 shrink-0 mt-0.5">·</span><span>Freight and applicable taxes, confirmed by zip at order</span></div>
                    <div className="flex items-start gap-2 text-sm text-muted-foreground"><span className="h-4 w-4 shrink-0 mt-0.5">·</span><span>Gas line capacity and venting, verified by a licensed HVAC contractor</span></div>
                    <div className="pt-3">
                      <Button variant="outline" className="w-full rounded-full font-semibold" asChild data-testid="button-arrangements-consult">
                        <a href={CONSULT_EMAIL_HREF}>Questions? {CONSULT_EMAIL}</a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* LARRY AUTHORITY */}
        <section className="container mx-auto px-4 py-12 md:py-16">
          <Card className="max-w-4xl mx-auto overflow-hidden relative">
            <div className="pointer-events-none absolute inset-0">
              <img src={heroFlag} alt="" aria-hidden="true" className="h-full w-full object-cover opacity-[0.05]" />
              <div className="absolute inset-0 bg-gradient-to-r from-card via-card/90 to-card/70" />
            </div>
            <CardContent className="relative p-6 md:p-10">
              <div className="grid md:grid-cols-3 gap-6 items-center">
                <div className="md:col-span-2">
                  <Badge className="bg-[#C8A661] text-[#042A71] hover:bg-[#C8A661] border-0 mb-3 font-bold">YOUR DIRECT CONTACT</Badge>
                  <h3 className="text-2xl md:text-3xl font-bold mb-2 text-foreground">Lawrence "Laundromat Larry" Larsen</h3>
                  <p className="text-muted-foreground text-sm mb-4">DRE 494620 · DOI 553938 · 50+ years in laundromat ownership, brokerage, insurance, and equipment</p>
                  <p className="text-muted-foreground text-sm md:text-base mb-5 leading-relaxed">
                    Larry isn't a sales rep. He's a 50-year laundromat operator who built Blue Whale USA as the budget option for owners who got tired of overpaying for new equipment. He reads and answers the equipment inbox himself.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <Button size="lg" className="rounded-full bg-[#C8A661] text-[#0A1628] font-bold px-6 border-0" asChild data-testid="button-larry-email">
                      <a href={EQUIPMENT_EMAIL_HREF}>
                        <Mail className="mr-2 h-4 w-4" />
                        {EQUIPMENT_EMAIL}
                      </a>
                    </Button>
                    <Button size="lg" variant="outline" className="rounded-full font-semibold" asChild data-testid="button-larry-form">
                      <a href="#get-quote"><Mail className="mr-2 h-4 w-4" />Email a quote request</a>
                    </Button>
                  </div>
                </div>
                <div className="flex justify-center md:justify-end">
                  <Avatar className="w-32 h-32 border-4 border-[#C8A661] shadow-lg">
                    <AvatarImage src={larryLarsenPhoto} alt="Lawrence 'Laundromat Larry' Larsen" className="object-cover" />
                    <AvatarFallback className="bg-[#C8A661]/20 text-[#042A71] text-2xl font-bold">LL</AvatarFallback>
                  </Avatar>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* QUOTE FORM */}
        <section id="get-quote" className="bg-card border-y scroll-mt-20">
          <div className="container mx-auto px-4 py-12 md:py-16">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-8">
                <Badge variant="secondary" className="mb-3">Get a Quote</Badge>
                <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">Request Blue Whale USA Pricing</h2>
                <p className="text-muted-foreground">
                  Tell Larry what your store needs. You'll get pricing with freight, lead time, and install guidance for your zip code — usually within 24 hours.
                </p>
              </div>

              <Card>
                <CardContent className="p-6 md:p-8">
                  <form onSubmit={handleSubmit} className="space-y-5" data-testid="form-quote">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="name">Your Name *</Label>
                        <Input id="name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required data-testid="input-name" />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="email">Email *</Label>
                        <Input id="email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required data-testid="input-email" />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="phone">Phone *</Label>
                        <Input id="phone" type="tel" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} required data-testid="input-phone" />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="businessName">Business Name</Label>
                        <Input id="businessName" value={formData.businessName} onChange={(e) => setFormData({ ...formData, businessName: e.target.value })} data-testid="input-business" />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="state">State</Label>
                        <Select value={formData.state} onValueChange={(v) => setFormData({ ...formData, state: v })}>
                          <SelectTrigger id="state" data-testid="select-state"><SelectValue placeholder="Select state" /></SelectTrigger>
                          <SelectContent>
                            {US_STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="projectType">Project Type</Label>
                        <Select value={formData.projectType} onValueChange={(v) => setFormData({ ...formData, projectType: v })}>
                          <SelectTrigger id="projectType" data-testid="select-project"><SelectValue placeholder="Select project" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="new-store">New store build</SelectItem>
                            <SelectItem value="retool">Retool / replace existing</SelectItem>
                            <SelectItem value="add-capacity">Add capacity</SelectItem>
                            <SelectItem value="parts-only">Parts only</SelectItem>
                            <SelectItem value="exploring">Just exploring</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="equipmentNeeds">Equipment Needs</Label>
                      <Input id="equipmentNeeds" placeholder="e.g. 4× BCT040 washers + 2× BTT50 stack dryers" value={formData.equipmentNeeds} onChange={(e) => setFormData({ ...formData, equipmentNeeds: e.target.value })} data-testid="input-needs" />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="message">Notes (optional)</Label>
                      <Textarea id="message" rows={4} placeholder="Timeline, store size, anything Larry should know..." value={formData.message} onChange={(e) => setFormData({ ...formData, message: e.target.value })} data-testid="input-message" />
                    </div>
                    <Button
                      type="submit"
                      size="lg"
                      className="w-full rounded-full bg-[#C8A661] text-[#0A1628] font-bold border-0"
                      disabled={submitMutation.isPending}
                      data-testid="button-submit-quote"
                    >
                      {submitMutation.isPending ? "Sending..." : (<><Mail className="mr-2 h-4 w-4" />Send Quote Request to Larry</>)}
                    </Button>
                    <p className="text-xs text-center text-muted-foreground">
                      Or email directly: <a href={EQUIPMENT_EMAIL_HREF} className="font-semibold text-foreground hover:underline" data-testid="link-email-form">{EQUIPMENT_EMAIL}</a>
                      {" · "}
                      <a href={CONSULT_EMAIL_HREF} className="font-semibold text-foreground hover:underline" data-testid="link-consult-form">{CONSULT_EMAIL}</a>
                    </p>
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* FAQ — visible content that matches the FAQPage schema */}
        <section className="bg-card border-y">
          <div className="container mx-auto px-4 py-12 md:py-16">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-8">
                <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2">Blue Whale USA — straight answers</h2>
                <p className="text-muted-foreground">The questions owners ask before they buy.</p>
              </div>
              <Accordion type="single" collapsible className="w-full">
                {FAQS.map((f, i) => (
                  <AccordionItem key={i} value={`faq-${i}`} data-testid={`faq-item-${i}`}>
                    <AccordionTrigger className="text-left font-semibold">{f.q}</AccordionTrigger>
                    <AccordionContent className="text-muted-foreground leading-relaxed">{f.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </section>

        {/* CROSS-SELL */}
        <section className="container mx-auto px-4 py-12">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-xl md:text-2xl font-bold text-foreground mb-5 text-center">Before you buy equipment — run the numbers</h2>
            <div className="grid md:grid-cols-3 gap-4">
              <Card className="hover-elevate">
                <Link href="/cleanbi-explorer" className="block" data-testid="link-crosssell-cleanbi">
                  <CardContent className="p-5">
                    <Badge variant="outline" className="mb-2">FREE</Badge>
                    <div className="font-bold text-foreground mb-1">CLEANBI Location Score</div>
                    <p className="text-sm text-muted-foreground">17-factor demographics + competition score for any address.</p>
                  </CardContent>
                </Link>
              </Card>
              <Card className="hover-elevate">
                <Link href="/simulator" className="block" data-testid="link-crosssell-simulator">
                  <CardContent className="p-5">
                    <Badge variant="outline" className="mb-2">FREE</Badge>
                    <div className="font-bold text-foreground mb-1">Deal Simulator</div>
                    <p className="text-sm text-muted-foreground">Project NOI, DSCR, payback before you spend $4,433 per washer.</p>
                  </CardContent>
                </Link>
              </Card>
              <Card className="hover-elevate">
                <Link href="/equipment-mix-optimizer" className="block" data-testid="link-crosssell-mix">
                  <CardContent className="p-5">
                    <Badge variant="outline" className="mb-2">PRO</Badge>
                    <div className="font-bold text-foreground mb-1">Equipment Mix Optimizer</div>
                    <p className="text-sm text-muted-foreground">What washer/dryer ratio maximizes turns for your store?</p>
                  </CardContent>
                </Link>
              </Card>
            </div>
          </div>
        </section>

      </div>

      {/* Mobile floating contact CTA — email-only */}
      <Button
        asChild
        size="lg"
        className="md:hidden fixed bottom-6 right-4 z-50 rounded-full bg-[#C8A661] text-[#0A1628] font-bold px-5 shadow-xl"
        data-testid="button-mobile-email-quote"
      >
        <a href={EQUIPMENT_EMAIL_HREF}>
          <Mail className="mr-2 h-4 w-4" />
          Email for a quote
        </a>
      </Button>
    </>
  );
}
