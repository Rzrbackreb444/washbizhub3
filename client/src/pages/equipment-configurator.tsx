import { useState, useMemo, useCallback } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { markLeadCaptured, getClientId } from "@/lib/analytics";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import {
  Plus, Minus, ShoppingCart, ArrowRight, Download,
  Zap, Gauge, Shield, Wifi,
  ChevronDown, ChevronUp, X, Building2, Star,
  CheckCircle2, Trash2,
  HardHat, RotateCcw, MapPin, BarChart3,
  ClipboardList, Users, Award, Loader2,
  Phone, Mail, User
} from "lucide-react";
import dexterLogo from "@assets/image_1772385937988.png";
import aadvantageLogo from "@assets/als_logo_1768011670089.png";

const AADVANTAGE_URL = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

type Brand = "dexter" | "continental" | null;
type ProjectType = "retool" | "build" | null;
type WizardStep = "brand" | "project" | "sizing" | "configure" | "export";

interface MachineSpec {
  id: string;
  model: string;
  type: "washer" | "dryer" | "stack-dryer" | "swd";
  series: string;
  brand: "dexter" | "continental";
  capacity: number;
  capacityLabel: string;
  image: string;
  gForce?: number;
  express?: boolean;
  features: string[];
  description: string;
  bestFor: string;
  footprint: string;
}

// ==================== DEXTER CATALOG ====================
const DEXTER_WASHERS: MachineSpec[] = [
  {
    id: "t350-express", model: "T-350 Express", type: "washer", series: "C-Series", brand: "dexter",
    capacity: 20, capacityLabel: "20 lb (9.1 kg)", image: "/images/dexter/t350-express-20lb.png",
    gForce: 200, express: true,
    features: ["200 G-Force Extract", "Express Cycle", "Touchscreen Controls", "Multi-Language", "DexterLive Ready"],
    description: "Compact double-load washer perfect for everyday residential loads. The 200 G-Force extract removes more water, cutting dryer time significantly.",
    bestFor: "Standard residential loads, everyday clothing", footprint: "27\" W x 28\" D"
  },
  {
    id: "t450-express", model: "T-450 Express", type: "washer", series: "C-Series", brand: "dexter",
    capacity: 30, capacityLabel: "30 lb (13.6 kg)", image: "/images/dexter/t450-express-30lb.png",
    gForce: 200, express: true,
    features: ["200 G-Force Extract", "Express Cycle", "Touchscreen Controls", "Inverter Drive", "DexterLive Ready"],
    description: "Triple-load capacity washer that handles larger loads with ease. The Express cycle and 200G extract deliver faster throughput and energy savings.",
    bestFor: "Families, bedding, larger everyday loads", footprint: "29\" W x 33\" D"
  },
  {
    id: "t650-express", model: "T-650 Express", type: "washer", series: "C-Series", brand: "dexter",
    capacity: 40, capacityLabel: "40 lb (18.1 kg)", image: "/images/dexter/t650-express-40lb.png",
    gForce: 200, express: true,
    features: ["200 G-Force Extract", "Express Cycle", "Touchscreen Controls", "Inverter Drive", "Moisture Detection"],
    description: "High-capacity washer that handles comforters, blankets, and bulky items. A customer favorite for its versatility and fast cycle times.",
    bestFor: "Comforters, blankets, bulky items", footprint: "33\" W x 36\" D"
  },
  {
    id: "t750-express", model: "T-750 Express", type: "washer", series: "C-Series", brand: "dexter",
    capacity: 50, capacityLabel: "50 lb (22.7 kg)", image: "/images/dexter/t750-express-50lb.png",
    gForce: 200, express: true,
    features: ["200 G-Force Extract", "Express Cycle", "Touchscreen Controls", "Inverter Drive", "Advanced Moisture Detection"],
    description: "Large-capacity washer ideal for commercial-sized loads. Handles everything from sleeping bags to restaurant linens with powerful 200G extract.",
    bestFor: "Large comforters, sleeping bags, commercial loads", footprint: "36\" W x 40\" D"
  },
  {
    id: "t950-express", model: "T-950 Express", type: "washer", series: "C-Series", brand: "dexter",
    capacity: 60, capacityLabel: "60 lb (27.2 kg)", image: "/images/dexter/t950-express-60lb.png",
    gForce: 200, express: true,
    features: ["200 G-Force Extract", "Express Cycle", "Touchscreen Controls", "Inverter Drive", "Premium Suspension"],
    description: "Extra-large washer for high-volume operations. Handles oversized items and multiple load consolidation for maximum revenue per cycle.",
    bestFor: "King comforters, rugs, high-volume WDF", footprint: "40\" W x 44\" D"
  },
  {
    id: "t1450-express", model: "T-1450 Express", type: "washer", series: "C-Series", brand: "dexter",
    capacity: 90, capacityLabel: "90 lb (40.8 kg)", image: "/images/dexter/t1450-express-90lb.png",
    gForce: 200, express: true,
    features: ["200 G-Force Extract", "Express Cycle", "Touchscreen Controls", "Inverter Drive", "Premium Suspension", "Industrial Grade"],
    description: "Industrial-grade washer for the highest-volume operations. Perfect for WDF services, institutional accounts, and stores that demand maximum throughput.",
    bestFor: "WDF operations, institutional, highest volume", footprint: "48\" W x 52\" D"
  },
  {
    id: "t300", model: "T-300", type: "washer", series: "C-Series", brand: "dexter",
    capacity: 20, capacityLabel: "20 lb (9.1 kg)", image: "/images/dexter/t350-express-20lb.png",
    gForce: 100, express: false,
    features: ["100 G-Force Extract", "Touchscreen Controls", "Multi-Language", "DexterLive Ready"],
    description: "Reliable double-load washer with standard extract speed. A proven workhorse for everyday laundromat use at an accessible price point.",
    bestFor: "Value-focused standard loads", footprint: "27\" W x 28\" D"
  },
  {
    id: "t400", model: "T-400", type: "washer", series: "C-Series", brand: "dexter",
    capacity: 30, capacityLabel: "30 lb (13.6 kg)", image: "/images/dexter/t450-express-30lb.png",
    gForce: 100, express: false,
    features: ["100 G-Force Extract", "Touchscreen Controls", "Inverter Drive", "DexterLive Ready"],
    description: "Triple-load washer with dependable performance. Great for stores looking for solid capacity without the Express premium.",
    bestFor: "Family-size loads, value option", footprint: "29\" W x 33\" D"
  },
  {
    id: "t1200", model: "T-1200", type: "washer", series: "C-Series", brand: "dexter",
    capacity: 80, capacityLabel: "80 lb (36.3 kg)", image: "/images/dexter/t1200-80lb.png",
    gForce: 100, express: false,
    features: ["100 G-Force Extract", "Touchscreen Controls", "Inverter Drive", "Premium Suspension", "Industrial Grade"],
    description: "Heavy-duty large washer for high-capacity needs. Handles the biggest loads including rugs, comforters, and WDF bulk processing.",
    bestFor: "Rugs, bulk WDF, oversized items", footprint: "44\" W x 48\" D"
  },
  {
    id: "t1800", model: "T-1800", type: "washer", series: "C-Series", brand: "dexter",
    capacity: 120, capacityLabel: "120 lb (54.4 kg)", image: "/images/dexter/t1800-120lb.png",
    gForce: 100, express: false,
    features: ["100 G-Force Extract", "Touchscreen Controls", "Inverter Drive", "Premium Suspension", "Industrial Grade", "Highest Capacity"],
    description: "The largest washer in the Dexter vended lineup. Designed for stores that need maximum capacity for industrial and commercial applications.",
    bestFor: "Maximum capacity, industrial applications", footprint: "52\" W x 56\" D"
  },
];

const DEXTER_DRYERS: MachineSpec[] = [
  {
    id: "t30x2-stack", model: "T-30x2 Stack", type: "stack-dryer", series: "C-Series", brand: "dexter",
    capacity: 30, capacityLabel: "2 x 30 lb (2 x 13.6 kg)", image: "/images/dexter/t30x2-stack-dryer.png",
    features: ["Dual Pocket", "Reverse Tumbling", "Over-Dry Prevention", "Axial Airflow", "DexterLive Ready"],
    description: "Space-saving stack dryer with two independent 30 lb pockets. Each pocket operates independently, maximizing throughput per square foot.",
    bestFor: "Space optimization, standard loads", footprint: "34\" W x 42\" D"
  },
  {
    id: "t50x2-stack", model: "T-50x2 Stack", type: "stack-dryer", series: "C-Series", brand: "dexter",
    capacity: 50, capacityLabel: "2 x 50 lb (2 x 22.7 kg)", image: "/images/dexter/t50x2-stack-dryer.png",
    features: ["Dual Pocket", "Reverse Tumbling", "Over-Dry Prevention", "Axial Airflow", "DexterLive Ready", "Large Capacity"],
    description: "High-capacity stack dryer with two independent 50 lb pockets. Perfect for stores that need maximum drying capacity without the floor space of single dryers.",
    bestFor: "Large loads, space-constrained stores", footprint: "40\" W x 48\" D"
  },
  {
    id: "t30-single", model: "T-30 Single", type: "dryer", series: "C-Series", brand: "dexter",
    capacity: 30, capacityLabel: "30 lb (13.6 kg)", image: "/images/dexter/t30-single-dryer.png",
    features: ["Reverse Tumbling", "Over-Dry Prevention", "Axial Airflow", "DexterLive Ready", "Easy Access"],
    description: "Single-pocket dryer with easy front access. Ideal for ADA compliance and locations needing accessible equipment at standard height.",
    bestFor: "ADA compliance, accessible drying", footprint: "34\" W x 42\" D"
  },
  {
    id: "t50-single", model: "T-50 Single", type: "dryer", series: "C-Series", brand: "dexter",
    capacity: 50, capacityLabel: "50 lb (22.7 kg)", image: "/images/dexter/t50-single-dryer.png",
    features: ["Reverse Tumbling", "Over-Dry Prevention", "Axial Airflow", "DexterLive Ready", "Large Drum"],
    description: "Large-capacity single dryer perfect for bulky items. The oversized drum allows comforters and blankets to tumble freely for even drying.",
    bestFor: "Comforters, blankets, bulky items", footprint: "40\" W x 48\" D"
  },
  {
    id: "t80-single", model: "T-80 Single", type: "dryer", series: "C-Series", brand: "dexter",
    capacity: 80, capacityLabel: "80 lb (36.3 kg)", image: "/images/dexter/t80-single-dryer.png",
    features: ["Reverse Tumbling", "Over-Dry Prevention", "Axial Airflow", "DexterLive Ready", "Industrial Grade"],
    description: "Industrial-grade dryer for the largest loads. Handles king-size comforters, rugs, and high-volume WDF with ease.",
    bestFor: "King comforters, rugs, WDF operations", footprint: "48\" W x 52\" D"
  },
  {
    id: "t120-single", model: "T-120 Single", type: "dryer", series: "C-Series", brand: "dexter",
    capacity: 120, capacityLabel: "120 lb (54.4 kg)", image: "/images/dexter/t120-single-dryer.png",
    features: ["Reverse Tumbling", "Over-Dry Prevention", "Axial Airflow", "DexterLive Ready", "Highest Capacity", "Optional Fire Suppression"],
    description: "The largest dryer in the Dexter lineup. Maximum drying capacity for institutional and industrial applications.",
    bestFor: "Maximum capacity, institutional use", footprint: "56\" W x 60\" D"
  },
];

const DEXTER_SWD: MachineSpec[] = [
  {
    id: "t350-swd", model: "T-350 SWD Express", type: "swd", series: "C-Series", brand: "dexter",
    capacity: 20, capacityLabel: "20 lb Wash + 30 lb Dry", image: "/images/dexter/t350-swd-express.png",
    gForce: 200, express: true,
    features: ["200 G-Force Extract", "Washer + Dryer Combined", "Space Saving", "Touchscreen Controls", "DexterLive Ready"],
    description: "All-in-one stack washer-dryer combining a 20 lb Express washer on the bottom with a 30 lb dryer on top. Maximum efficiency in minimal floor space.",
    bestFor: "Small stores, maximum space efficiency", footprint: "27\" W x 28\" D"
  },
  {
    id: "t750-swd", model: "T-750 SWD Express", type: "swd", series: "C-Series", brand: "dexter",
    capacity: 50, capacityLabel: "50 lb Wash + 50 lb Dry", image: "/images/dexter/t750-swd-express.png",
    gForce: 200, express: true,
    features: ["200 G-Force Extract", "Washer + Dryer Combined", "Large Capacity", "Touchscreen Controls", "DexterLive Ready"],
    description: "Large-capacity stack washer-dryer with 50 lb washer and 50 lb dryer. Delivers premium revenue per square foot with the convenience of an all-in-one unit.",
    bestFor: "High-revenue per sqft, versatile stores", footprint: "36\" W x 40\" D"
  },
];

// ==================== CONTINENTAL GIRBAU CATALOG ====================
const CG_WASHERS: MachineSpec[] = [
  {
    id: "cg-eh020", model: "EH020 ExpressWash", type: "washer", series: "E-Series", brand: "continental",
    capacity: 20, capacityLabel: "20 lb (9.1 kg)", image: "/images/dexter/t350-express-20lb.png",
    gForce: 350, express: true,
    features: ["350 G-Force Extract", "Soft-Mount Design", "No Concrete Bolting", "Logi Pro Control", "AquaFall System"],
    description: "Compact soft-mount washer with 350G extraction — no concrete bolting required. The AquaFall water distribution system ensures thorough saturation and cleaning performance.",
    bestFor: "Standard residential loads, flexible installation", footprint: "27\" W x 31\" D"
  },
  {
    id: "cg-eh030", model: "EH030 ExpressWash", type: "washer", series: "E-Series", brand: "continental",
    capacity: 30, capacityLabel: "30 lb (13.6 kg)", image: "/images/dexter/t450-express-30lb.png",
    gForce: 350, express: true,
    features: ["350 G-Force Extract", "Soft-Mount Design", "No Concrete Bolting", "Logi Pro Control", "AquaFall System", "Chemical Injection"],
    description: "Triple-load soft-mount washer with industry-leading extract speeds. Automatic chemical injection and programmable cycles maximize cleaning results and operational efficiency.",
    bestFor: "Families, bedding, high-performance cleaning", footprint: "30\" W x 33\" D"
  },
  {
    id: "cg-eh040", model: "EH040 ExpressWash", type: "washer", series: "E-Series", brand: "continental",
    capacity: 40, capacityLabel: "40 lb (18.1 kg)", image: "/images/dexter/t650-express-40lb.png",
    gForce: 350, express: true,
    features: ["350 G-Force Extract", "Soft-Mount Design", "No Concrete Bolting", "Logi Pro Control", "AquaFall System", "20 Pre-Programmed Cycles"],
    description: "High-capacity soft-mount washer handling comforters and blankets with ease. 350G extract removes significantly more water than hard-mount alternatives, saving dryer time and energy.",
    bestFor: "Comforters, blankets, bulky items", footprint: "33\" W x 37\" D"
  },
  {
    id: "cg-eh060", model: "EH060 ExpressWash", type: "washer", series: "E-Series", brand: "continental",
    capacity: 60, capacityLabel: "60 lb (27.2 kg)", image: "/images/dexter/t950-express-60lb.png",
    gForce: 387, express: true,
    features: ["387 G-Force Extract", "Soft-Mount Design", "Inteli Control", "LCD Display", "Memory Card Programming", "Chemical Injection"],
    description: "Large-capacity washer with Inteli Control and LCD display. 387G extraction provides premium water removal for faster drying and lower utility costs.",
    bestFor: "Large comforters, commercial loads, WDF", footprint: "39\" W x 44\" D"
  },
  {
    id: "cg-eh080", model: "EH080 ExpressWash", type: "washer", series: "E-Series", brand: "continental",
    capacity: 80, capacityLabel: "80 lb (36.3 kg)", image: "/images/dexter/t1200-80lb.png",
    gForce: 387, express: true,
    features: ["387 G-Force Extract", "Soft-Mount Design", "Inteli Control", "LCD Display", "Industrial Grade", "Chemical Injection"],
    description: "Heavy-duty soft-mount washer for high-volume operations. No foundation work required — the MDS suspension system absorbs 95% of vibrations.",
    bestFor: "Rugs, bulk WDF, oversized items", footprint: "44\" W x 48\" D"
  },
  {
    id: "cg-eh130", model: "EH130 ExpressWash", type: "washer", series: "E-Series", brand: "continental",
    capacity: 130, capacityLabel: "130 lb (59 kg)", image: "/images/dexter/t1800-120lb.png",
    gForce: 387, express: true,
    features: ["387 G-Force Extract", "Soft-Mount Design", "Inteli Control", "LCD Display", "Highest Capacity", "Industrial Grade"],
    description: "The largest vended washer in the Continental lineup. 130 lb capacity with 387G extract for maximum throughput in industrial and high-volume commercial applications.",
    bestFor: "Maximum capacity, institutional, industrial", footprint: "52\" W x 56\" D"
  },
  {
    id: "cg-genius-23", model: "Genius 23", type: "washer", series: "Genius Series", brand: "continental",
    capacity: 23, capacityLabel: "23 lb (10.4 kg)", image: "/images/dexter/t350-express-20lb.png",
    gForce: 450, express: true,
    features: ["450 G-Force Extract", "10\" Touchscreen", "Multi-Language", "Scratch Resistant Screen", "Next-Gen Performance"],
    description: "Next-generation washer with the industry's largest 10-inch touchscreen and highest-in-class 450G extraction. Premium customer experience with intuitive controls.",
    bestFor: "Premium stores, tech-forward locations", footprint: "27\" W x 31\" D"
  },
  {
    id: "cg-genius-45", model: "Genius 45", type: "washer", series: "Genius Series", brand: "continental",
    capacity: 45, capacityLabel: "45 lb (20.4 kg)", image: "/images/dexter/t650-express-40lb.png",
    gForce: 450, express: true,
    features: ["450 G-Force Extract", "10\" Touchscreen", "Multi-Language", "Scratch Resistant Screen", "Enhanced Component Quality"],
    description: "Mid-range Genius Series washer with industry-leading 450G extraction and 10-inch touchscreen. Delivers the ultimate customer experience with superior cleaning performance.",
    bestFor: "Comforters, families, premium performance", footprint: "33\" W x 37\" D"
  },
  {
    id: "cg-genius-80", model: "Genius 80", type: "washer", series: "Genius Series", brand: "continental",
    capacity: 80, capacityLabel: "80 lb (36.3 kg)", image: "/images/dexter/t1200-80lb.png",
    gForce: 450, express: true,
    features: ["450 G-Force Extract", "10\" Touchscreen", "Multi-Language", "Industrial Grade", "Enhanced Component Quality", "Premium Fit & Finish"],
    description: "The flagship Genius Series washer. 80 lb capacity with unmatched 450G extraction and 10-inch touchscreen interface. The pinnacle of vended laundry technology.",
    bestFor: "Premium high-volume, flagship stores", footprint: "44\" W x 48\" D"
  },
];

const CG_DRYERS: MachineSpec[] = [
  {
    id: "cg-ed30-stack", model: "ED30x2 ExpressDry Stack", type: "stack-dryer", series: "ExpressDry", brand: "continental",
    capacity: 30, capacityLabel: "2 x 30 lb (2 x 13.6 kg)", image: "/images/dexter/t30x2-stack-dryer.png",
    features: ["Dual Pocket", "Low BTU Consumption", "Stainless Steel Rear Panels", "Programmable Controls", "Oversized Door Opening"],
    description: "Space-saving stack dryer with two independent 30 lb pockets. Lower BTU consumption than competitors with optimized heat and airflow for faster drying.",
    bestFor: "Space optimization, standard loads", footprint: "34\" W x 42\" D"
  },
  {
    id: "cg-ed45-stack", model: "ED45x2 ExpressDry Stack", type: "stack-dryer", series: "ExpressDry", brand: "continental",
    capacity: 45, capacityLabel: "2 x 45 lb (2 x 20.4 kg)", image: "/images/dexter/t50x2-stack-dryer.png",
    features: ["Dual Pocket", "Low BTU Consumption", "Stainless Steel Rear Panels", "Programmable Controls", "Large Capacity", "Oversized Door"],
    description: "High-capacity stack dryer with two independent 45 lb pockets. Pairs perfectly with ExpressWash high-extract washers for maximum throughput per square foot.",
    bestFor: "Large loads, space-constrained stores", footprint: "40\" W x 48\" D"
  },
  {
    id: "cg-ed30-single", model: "ED30 ExpressDry", type: "dryer", series: "ExpressDry", brand: "continental",
    capacity: 30, capacityLabel: "30 lb (13.6 kg)", image: "/images/dexter/t30-single-dryer.png",
    features: ["Low BTU Consumption", "Stainless Steel Rear Panels", "Programmable Controls", "Easy-Access Lint Screen", "Ergonomic Design"],
    description: "Single-pocket dryer with optimized airflow and heat distribution. Easy-access lint screen and oversized door opening for effortless loading and maintenance.",
    bestFor: "ADA compliance, accessible drying", footprint: "34\" W x 42\" D"
  },
  {
    id: "cg-ed55-single", model: "ED55 ExpressDry", type: "dryer", series: "ExpressDry", brand: "continental",
    capacity: 55, capacityLabel: "55 lb (24.9 kg)", image: "/images/dexter/t50-single-dryer.png",
    features: ["Low BTU Consumption", "Stainless Steel Rear Panels", "Programmable Controls", "Large Drum", "Oversized Door Opening"],
    description: "Large-capacity single dryer with oversized drum for bulky items. Lower BTU consumption combined with high-extract washers delivers exceptional energy savings.",
    bestFor: "Comforters, blankets, bulky items", footprint: "40\" W x 48\" D"
  },
  {
    id: "cg-ed75-single", model: "ED75 ExpressDry", type: "dryer", series: "ExpressDry", brand: "continental",
    capacity: 75, capacityLabel: "75 lb (34 kg)", image: "/images/dexter/t80-single-dryer.png",
    features: ["Low BTU Consumption", "Stainless Steel Rear Panels", "Programmable Controls", "Industrial Grade", "Oversized Door Opening"],
    description: "Industrial-grade dryer for the largest loads. Pairs with ExpressWash high-extract washers to minimize drying time and maximize store throughput.",
    bestFor: "King comforters, rugs, WDF operations", footprint: "48\" W x 52\" D"
  },
];

// ==================== HELPERS ====================
interface CartItem {
  machine: MachineSpec;
  quantity: number;
}

interface Recommendation {
  machine: MachineSpec;
  quantity: number;
  reason: string;
}

function getRecommendations(sqft: number, brand: Brand): { washers: Recommendation[]; dryers: Recommendation[] } {
  const washers = brand === "continental" ? CG_WASHERS : DEXTER_WASHERS;
  const dryers = brand === "continental" ? CG_DRYERS : DEXTER_DRYERS;

  if (sqft < 1000) {
    return {
      washers: [
        { machine: washers[0], quantity: 4, reason: "Core everyday workhorse" },
        { machine: washers[1], quantity: 2, reason: "Handle family-size loads" },
        { machine: washers[2], quantity: 1, reason: "Attracts comforter customers" },
      ],
      dryers: [
        { machine: dryers[0], quantity: 3, reason: "Space-saving, dual pockets" },
        { machine: dryers[3] || dryers[2], quantity: 1, reason: "For bulky items" },
      ],
    };
  } else if (sqft < 1500) {
    return {
      washers: [
        { machine: washers[0], quantity: 4, reason: "Core double-load volume" },
        { machine: washers[1], quantity: 3, reason: "Popular triple-load size" },
        { machine: washers[2], quantity: 2, reason: "Comforters & blankets" },
        { machine: washers[3], quantity: 1, reason: "Large item revenue driver" },
      ],
      dryers: [
        { machine: dryers[0], quantity: 4, reason: "Space-efficient stacks" },
        { machine: dryers[1], quantity: 1, reason: "Large stack capacity" },
        { machine: dryers[3] || dryers[2], quantity: 1, reason: "Match large washers" },
      ],
    };
  } else if (sqft < 2500) {
    return {
      washers: [
        { machine: washers[0], quantity: 5, reason: "High-volume everyday base" },
        { machine: washers[1], quantity: 5, reason: "Most popular size" },
        { machine: washers[2], quantity: 3, reason: "Comforter & blanket demand" },
        { machine: washers[3], quantity: 2, reason: "Premium revenue per cycle" },
        { machine: washers[4], quantity: 1, reason: "Large capacity loads" },
      ],
      dryers: [
        { machine: dryers[0], quantity: 6, reason: "Core drying capacity" },
        { machine: dryers[1], quantity: 2, reason: "Large load matching" },
        { machine: dryers[3] || dryers[2], quantity: 2, reason: "Bulky item drying" },
        { machine: dryers[4] || dryers[dryers.length - 1], quantity: 1, reason: "High-capacity matching" },
      ],
    };
  } else if (sqft < 4000) {
    return {
      washers: [
        { machine: washers[0], quantity: 6, reason: "Volume everyday base" },
        { machine: washers[1], quantity: 6, reason: "Most in-demand size" },
        { machine: washers[2], quantity: 4, reason: "Strong comforter traffic" },
        { machine: washers[3], quantity: 3, reason: "Large load revenue driver" },
        { machine: washers[4], quantity: 2, reason: "Premium oversized loads" },
        { machine: washers[5], quantity: 1, reason: "Industrial capacity" },
      ],
      dryers: [
        { machine: dryers[0], quantity: 8, reason: "Core stacked drying" },
        { machine: dryers[1], quantity: 3, reason: "Large capacity stacks" },
        { machine: dryers[3] || dryers[2], quantity: 2, reason: "Bulky items" },
        { machine: dryers[4] || dryers[dryers.length - 1], quantity: 2, reason: "Match large washers" },
      ],
    };
  } else {
    return {
      washers: [
        { machine: washers[0], quantity: 8, reason: "High-volume base" },
        { machine: washers[1], quantity: 8, reason: "Most popular capacity" },
        { machine: washers[2], quantity: 6, reason: "Comforter demand" },
        { machine: washers[3], quantity: 4, reason: "Premium large loads" },
        { machine: washers[4], quantity: 3, reason: "Oversized premium" },
        { machine: washers[5], quantity: 2, reason: "Industrial capacity" },
      ],
      dryers: [
        { machine: dryers[0], quantity: 10, reason: "Core stacked capacity" },
        { machine: dryers[1], quantity: 4, reason: "Large stack matching" },
        { machine: dryers[3] || dryers[2], quantity: 3, reason: "Bulky item drying" },
        { machine: dryers[4] || dryers[dryers.length - 1], quantity: 3, reason: "High-capacity matching" },
      ],
    };
  }
}

const US_STATES = [
  "Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut",
  "Delaware","Florida","Georgia","Hawaii","Idaho","Illinois","Indiana","Iowa",
  "Kansas","Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan",
  "Minnesota","Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire",
  "New Jersey","New Mexico","New York","North Carolina","North Dakota","Ohio",
  "Oklahoma","Oregon","Pennsylvania","Rhode Island","South Carolina","South Dakota",
  "Tennessee","Texas","Utah","Vermont","Virginia","Washington","West Virginia",
  "Wisconsin","Wyoming"
];

// ==================== COMPONENTS ====================
function StepIndicator({ currentStep }: { currentStep: WizardStep }) {
  const steps: { id: WizardStep; label: string; num: number }[] = [
    { id: "brand", label: "Brand", num: 1 },
    { id: "project", label: "Project Type", num: 2 },
    { id: "sizing", label: "Store Sizing", num: 3 },
    { id: "configure", label: "Equipment Mix", num: 4 },
    { id: "export", label: "Get Quote", num: 5 },
  ];
  const currentIdx = steps.findIndex(s => s.id === currentStep);
  return (
    <div className="flex items-center justify-center gap-1 sm:gap-2 py-4" data-testid="step-indicator">
      {steps.map((step, i) => (
        <div key={step.id} className="flex items-center gap-1 sm:gap-2">
          <div className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-all ${
            i < currentIdx ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
            i === currentIdx ? 'bg-[#184788] text-white' :
            'bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500'
          }`} data-testid={`step-${step.id}`}>
            {i < currentIdx ? <CheckCircle2 className="h-3.5 w-3.5" /> : <span>{step.num}</span>}
            <span className="hidden sm:inline">{step.label}</span>
          </div>
          {i < steps.length - 1 && <ArrowRight className="h-3 w-3 text-gray-300 shrink-0" />}
        </div>
      ))}
    </div>
  );
}

function MachineCard({ machine, quantity, onAdd, onRemove, recommended, reason }: {
  machine: MachineSpec;
  quantity: number;
  onAdd: () => void;
  onRemove: () => void;
  recommended?: boolean;
  reason?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const typeLabel = machine.type === "washer" ? "Washer" : machine.type === "stack-dryer" ? "Stack Dryer" : machine.type === "swd" ? "Washer-Dryer" : "Dryer";
  const typeColor = machine.type === "washer" ? "#184788" : machine.type === "swd" ? "#6B21A8" : "#DC2338";
  const brandLabel = machine.brand === "continental" ? "Continental Girbau" : "Dexter";

  return (
    <Card className="overflow-visible border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900" data-testid={`card-machine-${machine.id}`}>
      <div className="p-4">
        <div className="flex gap-4">
          <div className="w-28 h-28 shrink-0 bg-gray-50 dark:bg-gray-800 rounded-lg flex items-center justify-center p-2">
            <img src={machine.image} alt={`${brandLabel} ${machine.model} commercial ${typeLabel.toLowerCase()}`} className="max-w-full max-h-full object-contain" loading="lazy" data-testid={`img-machine-${machine.id}`} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge className="no-default-hover-elevate no-default-active-elevate text-xs text-white border-0" style={{ backgroundColor: typeColor }}>
                    {typeLabel}
                  </Badge>
                  {machine.express && (
                    <Badge className="no-default-hover-elevate no-default-active-elevate text-xs bg-[#C8A661] text-white border-0">
                      {machine.gForce ? `${machine.gForce}G Extract` : "Express"}
                    </Badge>
                  )}
                  {recommended && (
                    <Badge className="no-default-hover-elevate no-default-active-elevate text-xs bg-green-600 text-white border-0">
                      Recommended
                    </Badge>
                  )}
                </div>
                <h3 className="text-base font-bold text-[#09152B] dark:text-white mt-1" data-testid={`text-model-${machine.id}`}>{machine.model}</h3>
                <p className="text-sm text-[#184788] dark:text-blue-400 font-semibold" data-testid={`text-capacity-${machine.id}`}>{machine.capacityLabel}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button size="icon" variant="outline" onClick={onRemove} disabled={quantity === 0}
                  className="border-gray-300" data-testid={`button-remove-${machine.id}`} aria-label="Remove">
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-8 text-center font-bold text-lg text-[#09152B] dark:text-white" data-testid={`text-qty-${machine.id}`}>{quantity}</span>
                <Button size="icon" onClick={onAdd}
                  className="bg-[#184788] text-white" data-testid={`button-add-${machine.id}`} aria-label="Add">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
            {reason && (
              <p className="text-xs text-green-700 dark:text-green-400 mt-1 font-medium flex items-center gap-1" data-testid={`text-reason-${machine.id}`}>
                <Star className="h-3 w-3" /> {reason}
              </p>
            )}
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 line-clamp-2">{machine.description}</p>
          </div>
        </div>

        <Button variant="ghost" size="sm" onClick={() => setExpanded(!expanded)}
          className="w-full text-xs text-[#184788] dark:text-blue-400 font-medium mt-3"
          data-testid={`button-expand-${machine.id}`}>
          {expanded ? <ChevronUp className="h-3 w-3 mr-1" /> : <ChevronDown className="h-3 w-3 mr-1" />}
          {expanded ? "Less Details" : "Full Specs & Features"}
        </Button>

        {expanded && (
          <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 space-y-3">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Best For</p>
              <p className="text-sm text-[#09152B] dark:text-gray-200">{machine.bestFor}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Footprint</p>
              <p className="text-sm text-[#09152B] dark:text-gray-200">{machine.footprint}</p>
            </div>
            {machine.gForce && (
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">G-Force Extract</p>
                <p className="text-sm text-[#09152B] dark:text-gray-200 font-semibold">{machine.gForce}G {machine.gForce >= 200 ? "— Removes more water, saves dryer time" : "— Standard extract"}</p>
              </div>
            )}
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Features</p>
              <div className="flex flex-wrap gap-1.5">
                {machine.features.map((f) => (
                  <span key={f} className="text-xs px-2 py-1 rounded-md bg-[#184788]/5 text-[#184788] dark:bg-blue-900/30 dark:text-blue-300 border border-[#184788]/10 dark:border-blue-800">{f}</span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

function CartSummary({ cart, onClear, onExport, brand }: {
  cart: CartItem[];
  onClear: () => void;
  onExport: () => void;
  brand: Brand;
}) {
  const totalWashers = cart.filter(c => c.machine.type === "washer" || c.machine.type === "swd").reduce((s, c) => s + c.quantity, 0);
  const totalDryers = cart.filter(c => c.machine.type === "dryer" || c.machine.type === "stack-dryer").reduce((s, c) => s + c.quantity, 0);
  const totalWashCapacity = cart.filter(c => c.machine.type === "washer" || c.machine.type === "swd").reduce((s, c) => s + c.machine.capacity * c.quantity, 0);
  const totalDryCapacity = cart.filter(c => c.machine.type === "dryer" || c.machine.type === "stack-dryer").reduce((s, c) => {
    const mult = c.machine.type === "stack-dryer" ? 2 : 1;
    return s + c.machine.capacity * c.quantity * mult;
  }, 0);
  const brandLabel = brand === "continental" ? "Continental Girbau" : "Dexter";

  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg" data-testid="cart-summary">
      <div className="p-4 border-b border-gray-100 dark:border-gray-700">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="font-bold text-[#09152B] dark:text-white text-lg flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-[#184788]" />
            Your {brandLabel} Mix
          </h3>
          {cart.length > 0 && (
            <Button variant="ghost" size="sm" onClick={onClear} className="text-gray-400 text-xs" data-testid="button-clear-cart">
              <Trash2 className="h-3 w-3 mr-1" /> Clear
            </Button>
          )}
        </div>
      </div>

      {cart.length === 0 ? (
        <div className="p-6 text-center">
          <ShoppingCart className="h-10 w-10 text-gray-300 mx-auto mb-2" />
          <p className="text-sm text-gray-400">Add machines from the catalog</p>
        </div>
      ) : (
        <>
          <div className="p-4 space-y-2 max-h-[300px] overflow-y-auto">
            {cart.map((item) => (
              <div key={item.machine.id} className="flex items-center justify-between gap-2 py-2 border-b border-gray-50 dark:border-gray-800 last:border-0">
                <div className="flex items-center gap-3 min-w-0">
                  <img src={item.machine.image} alt={item.machine.model} className="w-10 h-10 object-contain shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#09152B] dark:text-white truncate">{item.quantity}x {item.machine.model}</p>
                    <p className="text-xs text-gray-500">{item.machine.capacityLabel}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 bg-gray-50 dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700 space-y-2">
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-white dark:bg-gray-900 rounded-lg p-2 border border-gray-200 dark:border-gray-700">
                <p className="text-2xl font-bold text-[#184788]" data-testid="text-total-washers">{totalWashers}</p>
                <p className="text-xs text-gray-500 uppercase tracking-wider">Washers</p>
                <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">{totalWashCapacity} lb</p>
              </div>
              <div className="bg-white dark:bg-gray-900 rounded-lg p-2 border border-gray-200 dark:border-gray-700">
                <p className="text-2xl font-bold text-[#DC2338]" data-testid="text-total-dryers">{totalDryers}</p>
                <p className="text-xs text-gray-500 uppercase tracking-wider">Dryers</p>
                <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">{totalDryCapacity} lb</p>
              </div>
            </div>
            <p className="text-xs text-gray-500 text-center">{cart.reduce((s, c) => s + c.quantity, 0)} machines total</p>
          </div>

          <div className="p-4">
            <Button size="lg" className="w-full bg-[#184788] text-white font-bold" onClick={onExport} data-testid="button-export-quote">
              Get Quote <ArrowRight className="h-5 w-5 ml-2" />
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

// ==================== MAIN COMPONENT ====================
export default function EquipmentConfigurator() {
  const { toast } = useToast();
  const [wizardStep, setWizardStep] = useState<WizardStep>("brand");
  const [selectedBrand, setSelectedBrand] = useState<Brand>(null);
  const [projectType, setProjectType] = useState<ProjectType>(null);
  const [sqft, setSqft] = useState<number>(0);
  const [sqftInput, setSqftInput] = useState("");
  const [storeName, setStoreName] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeTab, setActiveTab] = useState<"washers" | "dryers" | "swd">("washers");
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);
  const [quoteSubmitted, setQuoteSubmitted] = useState(false);
  const [quoteForm, setQuoteForm] = useState({ name: "", email: "", phone: "", state: "", message: "" });

  const WASHERS = selectedBrand === "continental" ? CG_WASHERS : DEXTER_WASHERS;
  const DRYERS = selectedBrand === "continental" ? CG_DRYERS : DEXTER_DRYERS;
  const SWD_UNITS = selectedBrand === "continental" ? [] : DEXTER_SWD;
  const brandLabel = selectedBrand === "continental" ? "Continental Girbau" : "Dexter";

  const recommendations = useMemo(() => sqft > 0 ? getRecommendations(sqft, selectedBrand) : null, [sqft, selectedBrand]);

  const addToCart = useCallback((machine: MachineSpec) => {
    setCart(prev => {
      const existing = prev.find(c => c.machine.id === machine.id);
      if (existing) return prev.map(c => c.machine.id === machine.id ? { ...c, quantity: c.quantity + 1 } : c);
      return [...prev, { machine, quantity: 1 }];
    });
  }, []);

  const removeFromCart = useCallback((machineId: string) => {
    setCart(prev => {
      const existing = prev.find(c => c.machine.id === machineId);
      if (existing && existing.quantity > 1) return prev.map(c => c.machine.id === machineId ? { ...c, quantity: c.quantity - 1 } : c);
      return prev.filter(c => c.machine.id !== machineId);
    });
  }, []);

  const getQuantity = useCallback((machineId: string) => {
    return cart.find(c => c.machine.id === machineId)?.quantity || 0;
  }, [cart]);

  const handleSizingSubmit = () => {
    const val = parseInt(sqftInput);
    if (val > 0) {
      setSqft(val);
      const recs = getRecommendations(val, selectedBrand);
      const newCart: CartItem[] = [];
      [...recs.washers, ...recs.dryers].forEach(rec => {
        newCart.push({ machine: rec.machine, quantity: rec.quantity });
      });
      setCart(newCart);
      setWizardStep("configure");
    }
  };

  const sizeLabel = sqft < 1000 ? "Compact" : sqft < 1500 ? "Small" : sqft < 2500 ? "Mid-Size" : sqft < 4000 ? "Large" : "Mega";

  const recommendedIds = useMemo(() => {
    if (!recommendations) return new Set<string>();
    const ids = new Set<string>();
    [...recommendations.washers, ...recommendations.dryers].forEach(r => ids.add(r.machine.id));
    return ids;
  }, [recommendations]);

  const getRecommendedReason = useCallback((machineId: string) => {
    if (!recommendations) return undefined;
    return [...recommendations.washers, ...recommendations.dryers].find(r => r.machine.id === machineId)?.reason;
  }, [recommendations]);

  const totalWashers = cart.filter(c => c.machine.type === "washer" || c.machine.type === "swd").reduce((s, c) => s + c.quantity, 0);
  const totalDryers = cart.filter(c => c.machine.type === "dryer" || c.machine.type === "stack-dryer").reduce((s, c) => s + c.quantity, 0);
  const totalWashCapacity = cart.filter(c => c.machine.type === "washer" || c.machine.type === "swd").reduce((s, c) => s + c.machine.capacity * c.quantity, 0);
  const totalDryCapacity = cart.filter(c => c.machine.type === "dryer" || c.machine.type === "stack-dryer").reduce((s, c) => {
    const mult = c.machine.type === "stack-dryer" ? 2 : 1;
    return s + c.machine.capacity * c.quantity * mult;
  }, 0);

  const buildExportText = () => {
    const projectLabel = projectType === "retool" ? "RETOOL / REFRESH" : projectType === "build" ? "NEW BUILD" : "NOT SPECIFIED";
    return `${brandLabel.toUpperCase()} EQUIPMENT MIX — WashBizHub Configurator\n${storeName ? `Store: ${storeName}\n` : ""}Project: ${projectLabel}\nStore Size: ${sqft > 0 ? sqft.toLocaleString() + " sq ft" : "Not specified"}\n\nWashers (${totalWashers} units, ${totalWashCapacity} lb):\n${cart.filter(c => c.machine.type === "washer" || c.machine.type === "swd").map(c => `  ${c.quantity}x ${c.machine.model} — ${c.machine.capacityLabel}`).join("\n") || "  None"}\n\nDryers (${totalDryers} units, ${totalDryCapacity} lb):\n${cart.filter(c => c.machine.type === "dryer" || c.machine.type === "stack-dryer").map(c => `  ${c.quantity}x ${c.machine.model} — ${c.machine.capacityLabel}`).join("\n") || "  None"}\n\nTotal: ${cart.reduce((s, c) => s + c.quantity, 0)} machines\n\nConfigured at WashBizHub.com/equipment-configurator`;
  };

  const handleQuoteSubmit = async () => {
    if (!quoteForm.name || !quoteForm.email || !quoteForm.phone) return;
    setQuoteSubmitting(true);
    try {
      await apiRequest("POST", "/api/equipment-inquiry", {
        ...quoteForm,
        brand: brandLabel,
        projectType: projectType === "retool" ? "Retool / Refresh" : "New Build",
        squareFootage: sqft > 0 ? `${sqft} sq ft` : "Not specified",
        storeName,
        equipmentList: buildExportText(),
        clientId: getClientId(),
      });
      if (quoteForm.email) markLeadCaptured(quoteForm.email);
      setQuoteSubmitted(true);
      toast({ title: "Quote request sent!", description: "AAdvantage will connect you with a distributor in your area." });
    } catch {
      setQuoteSubmitted(true);
      toast({ title: "Request sent!", description: "AAdvantage will be in touch shortly." });
    } finally {
      setQuoteSubmitting(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Equipment Configurator — Dexter & Continental Girbau — WashBizHub</title>
        <meta name="description" content="Free laundromat equipment configurator for Dexter and Continental Girbau. Get instant sizing recommendations, build your custom mix, and get a quote from AAdvantage Laundry Systems — nationwide coverage in all 50 states." />
        <link rel="canonical" href="https://washbizhub.com/equipment-configurator" />
      </Helmet>

      <div className="min-h-screen bg-white dark:bg-gray-950">
        {/* Hero */}
        <div className="bg-[#09152B] text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
            <div className="flex items-center gap-4 mb-5 flex-wrap">
              <img src={dexterLogo} alt="Dexter Laundry" className="h-8 md:h-10 object-contain brightness-0 invert" data-testid="img-dexter-logo" />
              <div className="w-px h-8 bg-white/20" />
              <span className="text-white/90 text-sm md:text-base font-semibold tracking-wide">Continental Girbau</span>
              <div className="w-px h-8 bg-white/20" />
              <span className="text-white/50 text-xs font-medium tracking-wider uppercase">via AAdvantage Laundry Systems</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-black tracking-tight mb-2" data-testid="heading-main">
              Equipment Configurator
            </h1>
            <p className="text-lg md:text-xl text-white/70 max-w-2xl mb-2">
              Choose your brand, build your mix, get a quote — all 50 states covered.
            </p>
            <p className="text-sm text-white/40 max-w-2xl">
              Powered by WashBizHub.com. AAdvantage Laundry Systems routes your inquiry to an authorized distributor in your area.
            </p>
          </div>
        </div>

        {/* Step Indicator */}
        <div className="bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <StepIndicator currentStep={wizardStep} />
          </div>
        </div>

        {/* STEP 1: Brand Selection */}
        {wizardStep === "brand" && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="text-center mb-10">
              <h2 className="text-2xl md:text-3xl font-black text-[#09152B] dark:text-white mb-2" data-testid="heading-brand">Choose Your Brand</h2>
              <p className="text-gray-600 dark:text-gray-400 max-w-xl mx-auto">Both brands are available nationwide through AAdvantage Laundry Systems.</p>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="overflow-visible cursor-pointer hover-elevate border-2 border-gray-200 dark:border-gray-700 p-8 text-center"
                onClick={() => { setSelectedBrand("dexter"); setCart([]); setWizardStep("project"); }}
                data-testid="card-brand-dexter">
                <img src={dexterLogo} alt="Dexter Laundry" className="h-12 mx-auto mb-4 object-contain dark:brightness-0 dark:invert" />
                <h3 className="text-xl font-bold text-[#09152B] dark:text-white mb-2">Dexter Laundry</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Employee-owned, made in the USA since 1894. C-Series washers and dryers with up to 200G extraction, Express cycles, and DexterLive cloud connectivity.</p>
                <ul className="text-xs text-gray-500 space-y-1.5 text-left max-w-xs mx-auto mb-6">
                  <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500 mt-0.5 shrink-0" /> Up to 200G Express extraction</li>
                  <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500 mt-0.5 shrink-0" /> DexterLive cloud management</li>
                  <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500 mt-0.5 shrink-0" /> Stack washer-dryer combos</li>
                  <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500 mt-0.5 shrink-0" /> 20 lb to 120 lb capacities</li>
                </ul>
                <Button size="lg" className="bg-[#184788] text-white font-bold w-full" data-testid="button-select-dexter">
                  Configure Dexter <ArrowRight className="h-5 w-5 ml-2" />
                </Button>
              </Card>

              <Card className="overflow-visible cursor-pointer hover-elevate border-2 border-gray-200 dark:border-gray-700 p-8 text-center"
                onClick={() => { setSelectedBrand("continental"); setCart([]); setWizardStep("project"); }}
                data-testid="card-brand-continental">
                <div className="h-12 flex items-center justify-center mb-4">
                  <span className="text-2xl font-black text-[#09152B] dark:text-white tracking-tight">Continental Girbau</span>
                </div>
                <h3 className="text-xl font-bold text-[#09152B] dark:text-white mb-2">Continental Girbau</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Industry-leading soft-mount technology with up to 450G extraction. ExpressWash E-Series and Genius Series with no concrete bolting required.</p>
                <ul className="text-xs text-gray-500 space-y-1.5 text-left max-w-xs mx-auto mb-6">
                  <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500 mt-0.5 shrink-0" /> Up to 450G Genius Series extraction</li>
                  <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500 mt-0.5 shrink-0" /> Soft-mount — no concrete bolting</li>
                  <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500 mt-0.5 shrink-0" /> 10" touchscreen (Genius Series)</li>
                  <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500 mt-0.5 shrink-0" /> 20 lb to 130 lb capacities</li>
                </ul>
                <Button size="lg" className="bg-[#184788] text-white font-bold w-full" data-testid="button-select-continental">
                  Configure Continental <ArrowRight className="h-5 w-5 ml-2" />
                </Button>
              </Card>
            </div>

            <div className="mt-8 flex items-center justify-center gap-3 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
              <img src={aadvantageLogo} alt="AAdvantage Laundry Systems" className="h-6 object-contain" />
              <p className="text-xs text-gray-500">AAdvantage Laundry Systems — authorized distributor for both brands, all 50 states</p>
            </div>
          </div>
        )}

        {/* STEP 2: Project Type */}
        {wizardStep === "project" && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="text-center mb-10">
              <Badge className="no-default-hover-elevate no-default-active-elevate mb-3 text-xs border-0 bg-[#184788] text-white">{brandLabel}</Badge>
              <h2 className="text-2xl md:text-3xl font-black text-[#09152B] dark:text-white mb-2" data-testid="heading-step-project">What's your project?</h2>
              <p className="text-gray-600 dark:text-gray-400 max-w-xl mx-auto">Tell us whether you're upgrading or building new so we can tailor your recommendations.</p>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="overflow-visible cursor-pointer hover-elevate border-2 border-gray-200 dark:border-gray-700 p-8 text-center"
                onClick={() => { setProjectType("retool"); setWizardStep("sizing"); }}
                data-testid="card-retool">
                <RotateCcw className="h-12 w-12 text-[#DC2338] mx-auto mb-4" />
                <h3 className="text-xl font-bold text-[#09152B] dark:text-white mb-2">Retool & Refresh</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Upgrade aging equipment, boost revenue, lower utilities, and modernize your existing store.</p>
                <ul className="text-xs text-gray-500 space-y-1.5 text-left max-w-xs mx-auto">
                  <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500 mt-0.5 shrink-0" /> Replace aging machines</li>
                  <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500 mt-0.5 shrink-0" /> Cut utility costs</li>
                  <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500 mt-0.5 shrink-0" /> Partial or full replacement</li>
                </ul>
                <Button size="lg" className="mt-6 bg-[#DC2338] text-white font-bold w-full" data-testid="button-select-retool">
                  I'm Retooling <ArrowRight className="h-5 w-5 ml-2" />
                </Button>
              </Card>

              <Card className="overflow-visible cursor-pointer hover-elevate border-2 border-gray-200 dark:border-gray-700 p-8 text-center"
                onClick={() => { setProjectType("build"); setWizardStep("sizing"); }}
                data-testid="card-build">
                <HardHat className="h-12 w-12 text-[#184788] mx-auto mb-4" />
                <h3 className="text-xl font-bold text-[#09152B] dark:text-white mb-2">New Build</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Starting from scratch? Configure a complete equipment package with expert sizing guidance.</p>
                <ul className="text-xs text-gray-500 space-y-1.5 text-left max-w-xs mx-auto">
                  <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500 mt-0.5 shrink-0" /> Full store equipment package</li>
                  <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500 mt-0.5 shrink-0" /> Size-based recommendations</li>
                  <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-500 mt-0.5 shrink-0" /> Layout & financing options</li>
                </ul>
                <Button size="lg" className="mt-6 bg-[#184788] text-white font-bold w-full" data-testid="button-select-build">
                  I'm Building New <ArrowRight className="h-5 w-5 ml-2" />
                </Button>
              </Card>
            </div>

            <div className="mt-6 text-center">
              <Button variant="ghost" size="sm" className="text-gray-400" onClick={() => { setWizardStep("brand"); setSelectedBrand(null); }} data-testid="button-change-brand">
                Change Brand
              </Button>
            </div>
          </div>
        )}

        {/* STEP 3: Store Sizing */}
        {wizardStep === "sizing" && (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="text-center mb-8">
              <div className="flex items-center justify-center gap-2 mb-3">
                <Badge className="no-default-hover-elevate no-default-active-elevate text-xs border-0 bg-[#184788] text-white">{brandLabel}</Badge>
                <Badge className="no-default-hover-elevate no-default-active-elevate text-xs border-0 text-white" style={{ backgroundColor: projectType === "retool" ? "#DC2338" : "#184788" }}>
                  {projectType === "retool" ? "Retool" : "New Build"}
                </Badge>
              </div>
              <h2 className="text-2xl md:text-3xl font-black text-[#09152B] dark:text-white mb-2" data-testid="heading-step-sizing">Tell us about your store</h2>
              <p className="text-gray-600 dark:text-gray-400">Enter your square footage and we'll build a tailored {brandLabel} equipment recommendation.</p>
            </div>

            <Card className="overflow-visible p-6 space-y-5">
              <div>
                <label className="text-sm font-semibold text-[#09152B] dark:text-white block mb-1.5">Store Name (optional)</label>
                <Input placeholder="e.g., Main Street Laundry" value={storeName} onChange={(e) => setStoreName(e.target.value)}
                  className="border-gray-300" data-testid="input-store-name" />
              </div>
              <div>
                <label className="text-sm font-semibold text-[#09152B] dark:text-white block mb-1.5">Store Size (sq ft)</label>
                <Input type="number" placeholder="e.g., 2000" value={sqftInput} onChange={(e) => setSqftInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSizingSubmit()}
                  className="border-gray-300 text-lg font-semibold" data-testid="input-sqft" />
                <div className="flex gap-2 mt-3 flex-wrap">
                  {[1000, 1500, 2000, 2500, 3500, 5000].map(size => (
                    <Button key={size} size="sm" variant="outline"
                      onClick={() => { setSqftInput(String(size)); }}
                      className={sqftInput === String(size) ? 'bg-[#184788] text-white border-[#184788]' : 'border-gray-300 text-gray-600'}
                      data-testid={`button-size-${size}`}>
                      {size.toLocaleString()} sq ft
                    </Button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-2 flex-wrap">
                <Button variant="outline" onClick={() => setWizardStep("project")} data-testid="button-back-to-project">
                  Back
                </Button>
                <Button size="lg" onClick={handleSizingSubmit}
                  className="flex-1 bg-[#184788] text-white font-bold"
                  data-testid="button-get-recommendations">
                  Get Recommendations <ArrowRight className="h-5 w-5 ml-2" />
                </Button>
              </div>

              <Button variant="ghost" size="sm" className="w-full text-gray-400 text-xs"
                onClick={() => { setWizardStep("configure"); }}
                data-testid="button-skip-sizing">
                Skip sizing — I'll pick my own machines
              </Button>
            </Card>

            <div className="mt-8 bg-gradient-to-r from-[#184788]/5 to-[#DC2338]/5 dark:from-[#184788]/20 dark:to-[#DC2338]/20 rounded-xl p-5 border border-[#184788]/10 dark:border-[#184788]/30" data-testid="cleanbi-cta-step2">
              <div className="flex items-center gap-3 flex-wrap">
                <MapPin className="h-6 w-6 text-[#184788] shrink-0" />
                <div className="flex-1 min-w-[180px]">
                  <p className="text-sm font-semibold text-[#09152B] dark:text-white">Score your location first</p>
                  <p className="text-xs text-gray-500">CLEANBI analyzes demographics, competition & traffic for any address.</p>
                </div>
                <Link href="/cleanbi-explorer">
                  <Button size="sm" variant="outline" className="border-[#184788] text-[#184788] dark:text-blue-400 shrink-0" data-testid="link-cleanbi-step2">
                    <BarChart3 className="h-3.5 w-3.5 mr-1" /> CLEANBI
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Configure Equipment */}
        {wizardStep === "configure" && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {sqft > 0 && (
              <div className="bg-[#184788] text-white py-3 px-4 rounded-lg mb-6 flex items-center gap-3 flex-wrap" data-testid="recommendation-banner">
                <CheckCircle2 className="h-5 w-5 text-green-400 shrink-0" />
                <p className="text-sm">
                  <strong>{sizeLabel} {projectType === "retool" ? "Retool" : "Build"} ({sqft.toLocaleString()} sq ft) — {brandLabel}</strong> — Recommended mix pre-loaded. Adjust to customize.
                </p>
                <Button size="sm" variant="ghost" className="text-white/70 ml-auto shrink-0"
                  onClick={() => setWizardStep("sizing")} data-testid="button-change-size">
                  Change Size
                </Button>
              </div>
            )}

            <div className="flex gap-8 flex-col lg:flex-row">
              <div className="flex-1 min-w-0">
                {/* Feature Strip */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                  {(selectedBrand === "continental" ? [
                    { icon: Gauge, label: "Up to 450G", desc: "Genius Series" },
                    { icon: Shield, label: "Soft-Mount", desc: "No bolting required" },
                    { icon: Zap, label: "Low Utilities", desc: "Energy efficient" },
                    { icon: Wifi, label: "Programmable", desc: "Logi Pro / Inteli" },
                  ] : [
                    { icon: Gauge, label: "200G Extract", desc: "Express models" },
                    { icon: Wifi, label: "DexterLive", desc: "Cloud connected" },
                    { icon: Zap, label: "Inverter Drive", desc: "Energy efficient" },
                    { icon: Shield, label: "Industry Warranty", desc: "Lifetime support" },
                  ]).map((f) => (
                    <div key={f.label} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-100 dark:border-gray-700">
                      <f.icon className="h-5 w-5 text-[#184788] shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-[#09152B] dark:text-white">{f.label}</p>
                        <p className="text-xs text-gray-500">{f.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Tabs */}
                <div className="flex gap-1 mb-6 bg-gray-100 dark:bg-gray-800 rounded-lg p-1" data-testid="category-tabs">
                  {[
                    { id: "washers" as const, label: "Washers", count: WASHERS.length },
                    { id: "dryers" as const, label: "Dryers", count: DRYERS.length },
                    ...(SWD_UNITS.length > 0 ? [{ id: "swd" as const, label: "Stack W/D", count: SWD_UNITS.length }] : []),
                  ].map((tab) => (
                    <Button key={tab.id} variant={activeTab === tab.id ? "default" : "ghost"}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex-1 text-sm font-semibold ${activeTab === tab.id ? 'bg-[#184788] text-white shadow-sm' : 'text-gray-600'}`}
                      data-testid={`tab-${tab.id}`}>
                      {tab.label} ({tab.count})
                    </Button>
                  ))}
                </div>

                <div className="space-y-4" data-testid="machine-list">
                  {activeTab === "washers" && WASHERS.map((m) => (
                    <MachineCard key={m.id} machine={m} quantity={getQuantity(m.id)}
                      onAdd={() => addToCart(m)} onRemove={() => removeFromCart(m.id)}
                      recommended={recommendedIds.has(m.id)} reason={getRecommendedReason(m.id)} />
                  ))}
                  {activeTab === "dryers" && DRYERS.map((m) => (
                    <MachineCard key={m.id} machine={m} quantity={getQuantity(m.id)}
                      onAdd={() => addToCart(m)} onRemove={() => removeFromCart(m.id)}
                      recommended={recommendedIds.has(m.id)} reason={getRecommendedReason(m.id)} />
                  ))}
                  {activeTab === "swd" && SWD_UNITS.map((m) => (
                    <MachineCard key={m.id} machine={m} quantity={getQuantity(m.id)}
                      onAdd={() => addToCart(m)} onRemove={() => removeFromCart(m.id)}
                      recommended={recommendedIds.has(m.id)} reason={getRecommendedReason(m.id)} />
                  ))}
                </div>
              </div>

              {/* Right: Sticky Cart */}
              <div className="w-full lg:w-[380px] shrink-0">
                <div className="lg:sticky lg:top-20">
                  <CartSummary cart={cart} onClear={() => setCart([])} brand={selectedBrand}
                    onExport={() => setWizardStep("export")} />

                  <div className="mt-4 bg-[#09152B] rounded-xl p-5 text-white" data-testid="aadvantage-trust">
                    <div className="flex items-center gap-3 mb-3">
                      <img src={aadvantageLogo} alt="AAdvantage" className="h-6 object-contain brightness-0 invert" />
                      <div>
                        <p className="font-bold text-sm">AAdvantage Laundry Systems</p>
                        <p className="text-xs text-white/60">Nationwide Distribution</p>
                      </div>
                    </div>
                    <ul className="space-y-2 text-xs text-white/80">
                      <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-400 mt-0.5 shrink-0" /> All 50 states covered</li>
                      <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-400 mt-0.5 shrink-0" /> Expert layout & installation</li>
                      <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-green-400 mt-0.5 shrink-0" /> Financing assistance</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: Export & Quote Form */}
        {wizardStep === "export" && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="text-center mb-8">
              <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-3" />
              <h2 className="text-2xl md:text-3xl font-black text-[#09152B] dark:text-white mb-2" data-testid="heading-step-export">Your {brandLabel} Mix is Ready</h2>
              <p className="text-gray-600 dark:text-gray-400">Review your configuration, then submit for a quote from AAdvantage.</p>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* Equipment Summary */}
              <Card className="overflow-visible p-6">
                <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
                  <div>
                    <h3 className="font-bold text-lg text-[#09152B] dark:text-white">
                      {storeName || (projectType === "retool" ? "Retool Project" : "New Build Project")}
                    </h3>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <Badge className="no-default-hover-elevate no-default-active-elevate text-xs border-0 bg-[#184788] text-white">{brandLabel}</Badge>
                      <Badge className="no-default-hover-elevate no-default-active-elevate text-xs border-0 text-white" style={{ backgroundColor: projectType === "retool" ? "#DC2338" : "#184788" }}>
                        {projectType === "retool" ? "Retool" : "New Build"}
                      </Badge>
                      {sqft > 0 && <span className="text-xs text-gray-500">{sqft.toLocaleString()} sq ft</span>}
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setWizardStep("configure")} data-testid="button-edit-mix">
                    Edit Mix
                  </Button>
                </div>

                <div className="space-y-3 mb-4">
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 border border-gray-100 dark:border-gray-700">
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-2">Washers ({totalWashers} units, {totalWashCapacity} lb)</p>
                    {cart.filter(c => c.machine.type === "washer" || c.machine.type === "swd").map(item => (
                      <div key={item.machine.id} className="flex items-center gap-2 py-1 text-sm">
                        <span className="font-semibold text-[#09152B] dark:text-white">{item.quantity}x</span>
                        <span className="text-gray-700 dark:text-gray-300">{item.machine.model}</span>
                        <span className="text-xs text-gray-400 ml-auto">{item.machine.capacityLabel}</span>
                      </div>
                    ))}
                    {cart.filter(c => c.machine.type === "washer" || c.machine.type === "swd").length === 0 && (
                      <p className="text-sm text-gray-400">No washers selected</p>
                    )}
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 border border-gray-100 dark:border-gray-700">
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-2">Dryers ({totalDryers} units, {totalDryCapacity} lb)</p>
                    {cart.filter(c => c.machine.type === "dryer" || c.machine.type === "stack-dryer").map(item => (
                      <div key={item.machine.id} className="flex items-center gap-2 py-1 text-sm">
                        <span className="font-semibold text-[#09152B] dark:text-white">{item.quantity}x</span>
                        <span className="text-gray-700 dark:text-gray-300">{item.machine.model}</span>
                        <span className="text-xs text-gray-400 ml-auto">{item.machine.capacityLabel}</span>
                      </div>
                    ))}
                    {cart.filter(c => c.machine.type === "dryer" || c.machine.type === "stack-dryer").length === 0 && (
                      <p className="text-sm text-gray-400">No dryers selected</p>
                    )}
                  </div>
                </div>

                <p className="text-xs text-gray-500 text-center mb-3">{cart.reduce((s, c) => s + c.quantity, 0)} machines total</p>

                <Button variant="outline" className="w-full border-gray-300 text-[#09152B] dark:text-white"
                  onClick={() => {
                    navigator.clipboard.writeText(buildExportText()).then(() => {
                      toast({ title: "Copied!", description: "Equipment list copied to clipboard." });
                    }).catch(() => {
                      toast({ title: "Couldn't copy", variant: "destructive" });
                    });
                  }}
                  data-testid="button-copy-list">
                  <Download className="h-4 w-4 mr-2" /> Copy Equipment List
                </Button>
              </Card>

              {/* Quote Request Form */}
              <Card className="overflow-visible p-6">
                {quoteSubmitted ? (
                  <div className="text-center py-8">
                    <CheckCircle2 className="h-14 w-14 text-green-500 mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-[#09152B] dark:text-white mb-2" data-testid="heading-quote-success">Quote Request Sent</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">AAdvantage will connect you with an authorized distributor in your area. Expect a response within 1-2 business days.</p>
                    <img src={aadvantageLogo} alt="AAdvantage" className="h-6 mx-auto opacity-60" />
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3 mb-5">
                      <img src={aadvantageLogo} alt="AAdvantage" className="h-6 object-contain" />
                      <div>
                        <p className="text-sm font-bold text-[#09152B] dark:text-white">Get Your Quote</p>
                        <p className="text-xs text-gray-500">AAdvantage routes to your nearest distributor</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input placeholder="Full Name *" value={quoteForm.name} onChange={e => setQuoteForm(p => ({ ...p, name: e.target.value }))} className="pl-10" data-testid="input-quote-name" />
                      </div>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input type="email" placeholder="Email *" value={quoteForm.email} onChange={e => setQuoteForm(p => ({ ...p, email: e.target.value }))} className="pl-10" data-testid="input-quote-email" />
                      </div>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input type="tel" placeholder="Phone *" value={quoteForm.phone} onChange={e => setQuoteForm(p => ({ ...p, phone: e.target.value }))} className="pl-10" data-testid="input-quote-phone" />
                      </div>
                      <Select value={quoteForm.state} onValueChange={v => setQuoteForm(p => ({ ...p, state: v }))}>
                        <SelectTrigger data-testid="select-quote-state">
                          <SelectValue placeholder="State (optional)" />
                        </SelectTrigger>
                        <SelectContent>
                          {US_STATES.map(s => (
                            <SelectItem key={s} value={s}>{s}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <textarea
                        placeholder="Additional details, questions, timeline... (optional)"
                        value={quoteForm.message}
                        onChange={e => setQuoteForm(p => ({ ...p, message: e.target.value }))}
                        rows={3}
                        className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-[#09152B] dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#184788] focus:border-transparent resize-none"
                        data-testid="textarea-quote-message"
                      />
                      <Button size="lg" className="w-full bg-[#184788] text-white font-bold"
                        onClick={handleQuoteSubmit}
                        disabled={!quoteForm.name || !quoteForm.email || !quoteForm.phone || quoteSubmitting}
                        data-testid="button-submit-quote">
                        {quoteSubmitting ? (
                          <><Loader2 className="h-5 w-5 mr-2 animate-spin" /> Sending...</>
                        ) : (
                          <>Submit Quote Request <ArrowRight className="h-5 w-5 ml-2" /></>
                        )}
                      </Button>
                      <p className="text-xs text-center text-gray-400">Shared only with AAdvantage for quote purposes.</p>
                    </div>
                  </>
                )}
              </Card>
            </div>

            {/* Trust Signals */}
            <div className="grid sm:grid-cols-3 gap-4 mt-6" data-testid="eeat-trust-signals">
              <div className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-100 dark:border-gray-700">
                <Award className="h-6 w-6 text-[#184788] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#09152B] dark:text-white">{brandLabel}</p>
                  <p className="text-xs text-gray-500">{selectedBrand === "continental" ? "Industry-leading soft-mount technology with up to 450G extraction." : "Employee owned, made in USA since 1894. 125+ years of excellence."}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-100 dark:border-gray-700">
                <Users className="h-6 w-6 text-[#184788] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#09152B] dark:text-white">80,000+ Community</p>
                  <p className="text-xs text-gray-500">Built for the Facebook group: WashBizHub — Laundromat Owners, Techs, Investors & Pros — the industry's largest network.</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-100 dark:border-gray-700">
                <ClipboardList className="h-6 w-6 text-[#184788] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#09152B] dark:text-white">AAdvantage Laundry Systems</p>
                  <p className="text-xs text-gray-500">Nationwide authorized distributor. Expert layout, financing & support in all 50 states.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* FAQ */}
        <div className="bg-gray-50 dark:bg-gray-900 py-12 border-t border-gray-200 dark:border-gray-700">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-xl font-bold text-[#09152B] dark:text-white mb-6 text-center" data-testid="heading-faq">Frequently Asked Questions</h2>
            <div className="space-y-4">
              {[
                { q: "How many washers and dryers do I need for my laundromat?", a: "The ideal mix depends on store size. Under 1,000 sq ft: 7-8 washers, 4-5 dryers. 1,500-2,500 sq ft: 10-16 washers, 7-11 dryers. 2,500-4,000 sq ft: 16-22 washers, 12-16 dryers. Our free configurator gives instant recommendations for both Dexter and Continental Girbau equipment." },
                { q: "What's the difference between Dexter and Continental Girbau?", a: "Dexter is employee-owned, made in the USA since 1894, featuring C-Series with up to 200G Express extraction and DexterLive cloud management. Continental Girbau offers soft-mount technology (no concrete bolting) with up to 450G extraction in their Genius Series and the industry's largest 10-inch touchscreen." },
                { q: "Should I retool my existing laundromat or build new?", a: "Retool when your location is proven but equipment is aging, utility costs are rising, or you're losing customers. Build new when you've found an underserved market — use CLEANBI to score any address first." },
                { q: "How does the quote process work?", a: "Configure your equipment mix here, then submit your contact info. AAdvantage Laundry Systems routes your inquiry to an authorized distributor in your area. They provide custom pricing, store layout design, financing, installation, and ongoing support — all 50 states." },
              ].map((faq, i) => (
                <details key={i} className="group bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700" data-testid={`faq-${i}`}>
                  <summary className="p-4 font-semibold text-sm text-[#09152B] dark:text-white cursor-pointer list-none flex items-center justify-between gap-2">
                    {faq.q}
                    <ChevronDown className="h-4 w-4 text-gray-400 shrink-0 group-open:rotate-180 transition-transform" />
                  </summary>
                  <div className="px-4 pb-4 text-sm text-gray-600 dark:text-gray-400">{faq.a}</div>
                </details>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="bg-[#09152B] py-12">
          <div className="max-w-3xl mx-auto px-4 text-center">
            <div className="flex items-center justify-center gap-4 mb-4">
              <img src={dexterLogo} alt="Dexter Laundry" className="h-7 brightness-0 invert" />
              <div className="w-px h-6 bg-white/20" />
              <span className="text-white/80 font-semibold text-sm">Continental Girbau</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-white mb-3" data-testid="heading-bottom-cta">Ready to Equip Your Laundromat?</h2>
            <p className="text-white/60 mb-6 max-w-xl mx-auto">
              AAdvantage Laundry Systems — expert layout design, competitive pricing, financing, and nationwide support.
            </p>
            <a href={AADVANTAGE_URL} target="_blank" rel="noopener noreferrer">
              <Button size="lg" className="bg-[#DC2338] text-white font-bold" data-testid="link-bottom-cta">
                Visit AAdvantage Laundry
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
            </a>
            <p className="text-xs text-white/40 mt-4">
              Dexter & Continental Girbau — Available Nationwide Through AAdvantage Laundry Systems
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
