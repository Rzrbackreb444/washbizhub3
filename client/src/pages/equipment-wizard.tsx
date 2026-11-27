import { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SEO } from "@/components/SEO";
import { Breadcrumb } from "@/components/Breadcrumb";
import { 
  ChevronRight, ChevronLeft, Award, Zap, DollarSign, Leaf, Shield, 
  Factory, Wrench, CheckCircle2, Target, Settings, Gauge,
  RefreshCw, Sparkles, HardHat, ArrowRight, Plus, Minus, Download,
  ExternalLink, Phone, Mail, Printer, ShoppingCart, Ruler, Droplets,
  Timer, Wifi, Package, TrendingUp, Info, X as XIcon,
  WashingMachine, Wind, Layers, MailPlus, Eye, Maximize2
} from "lucide-react";
import { Link } from "wouter";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

import dexterT350Img from "@assets/equipment/real/t-350-express.jpg";
import dexterT450Img from "@assets/equipment/real/t-450-express.jpg";
import dexterT650Img from "@assets/equipment/real/t-650-express.jpg";
import dexterT900Img from "@assets/equipment/real/t-900-washer.jpg";
import dexterT1200Img from "@assets/equipment/real/t-1200-washer.jpg";
import dexterDryerImg from "@assets/equipment/real/t-50-dryer.jpg";
import dexterSwdImg from "@assets/equipment/real/dexter-swd-dryer.jpg";
import girbauGeniusImg from "@assets/equipment/real/girbau-genius-washer.webp";
import girbauDryerImg from "@assets/equipment/real/girbau-dryer.webp";
import continentalWasherImg from "@assets/equipment/real/continental-girbau-washer.png";

const AFFILIATE_URL = "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry";

const EQUIPMENT_PHOTOS: Record<string, string> = {
  "dex-t350-express": dexterT350Img,
  "dex-t450-express": dexterT450Img,
  "dex-t650-express": dexterT650Img,
  "dex-t750-express": dexterT900Img,
  "dex-t950-express": dexterT900Img,
  "dex-t1450-express": dexterT1200Img,
  "dex-t675-express-plus": dexterT650Img,
  "dex-t975-express-plus": dexterT900Img,
  "dex-t1475-express-plus": dexterT1200Img,
  "dex-t30-dryer": dexterDryerImg,
  "dex-t50-dryer": dexterDryerImg,
  "dex-t80-dryer": dexterDryerImg,
  "dex-t120-dryer": dexterDryerImg,
  "dex-t30x2-stack": dexterSwdImg,
  "dex-t50x2-stack": dexterSwdImg,
};

function getEquipmentPhoto(item: EquipmentItem): string {
  if (EQUIPMENT_PHOTOS[item.id]) return EQUIPMENT_PHOTOS[item.id];
  if (item.brand === "Continental Girbau") {
    if (item.type === "dryer" || item.type === "stack-dryer") return girbauDryerImg;
    return item.gForce && item.gForce >= 350 ? girbauGeniusImg : continentalWasherImg;
  }
  if (item.type === "stack-dryer") return dexterSwdImg;
  if (item.type === "dryer") return dexterDryerImg;
  if (item.capacityLbs >= 65) return dexterT900Img;
  return dexterT350Img;
}

interface EquipmentItem {
  id: string;
  name: string;
  brand: "Dexter" | "Continental Girbau";
  model: string;
  type: "washer" | "dryer" | "stack-washer" | "stack-dryer" | "washer-extractor";
  capacity: string;
  capacityLbs: number;
  productUrl: string;
  image?: string;
  gForce?: number;
  cylDiameter?: string;
  waterUsage?: string;
  gasType?: string;
  electrical?: string;
  width?: string;
  depth?: string;
  height?: string;
  features: string[];
  bestFor: string;
  category: "vended" | "opl" | "both";
}

interface SelectedEquipment {
  item: EquipmentItem;
  quantity: number;
}

const DEXTER_VENDED_WASHERS: EquipmentItem[] = [
  {
    id: "dex-t350-express",
    name: "T-350 Express",
    brand: "Dexter",
    model: "T-350",
    type: "washer",
    capacity: "20 lb",
    capacityLbs: 20,
    productUrl: "https://dexter.com/product/t-350-express/",
    image: "/equipment/dexter/t-350-express.jpg",
    gForce: 200,
    cylDiameter: "20\"",
    width: "27\"",
    depth: "28\"",
    height: "42\"",
    features: ["200 G-Force Extract", "Express Cycles", "DexterLive Compatible", "Coin/Card Ready"],
    bestFor: "Small loads, neighborhood stores",
    category: "vended"
  },
  {
    id: "dex-t450-express",
    name: "T-450 Express",
    brand: "Dexter",
    model: "T-450",
    type: "washer",
    capacity: "30 lb",
    capacityLbs: 30,
    productUrl: "https://dexter.com/product/t-450-express/",
    image: "/equipment/dexter/t-450-express.jpg",
    gForce: 200,
    cylDiameter: "23.5\"",
    width: "27\"",
    depth: "31\"",
    height: "44\"",
    features: ["200 G-Force Extract", "Express Cycles", "DexterLive Compatible", "High Spin Speed"],
    bestFor: "Standard everyday loads",
    category: "vended"
  },
  {
    id: "dex-t650-express",
    name: "T-650 Express",
    brand: "Dexter",
    model: "T-650",
    type: "washer",
    capacity: "40 lb",
    capacityLbs: 40,
    productUrl: "https://dexter.com/product/t-650-express/",
    image: "/equipment/dexter/t-650-express.jpg",
    gForce: 200,
    cylDiameter: "26.5\"",
    width: "33\"",
    depth: "35\"",
    height: "47\"",
    features: ["200 G-Force Extract", "Express Cycles", "DexterLive", "Large Door Opening"],
    bestFor: "Most popular size, high-traffic stores",
    category: "vended"
  },
  {
    id: "dex-t750-express",
    name: "T-750 Express",
    brand: "Dexter",
    model: "T-750",
    type: "washer",
    capacity: "50 lb",
    capacityLbs: 50,
    productUrl: "https://dexter.com/product/t-750-express/",
    image: "/equipment/dexter/t-750-express.jpg",
    gForce: 200,
    cylDiameter: "30\"",
    width: "37\"",
    depth: "40\"",
    height: "50\"",
    features: ["200 G-Force Extract", "Express Cycles", "DexterLive", "Heavy-Duty Bearings"],
    bestFor: "Large loads, comforters, blankets",
    category: "vended"
  },
  {
    id: "dex-t950-express",
    name: "T-950 Express",
    brand: "Dexter",
    model: "T-950",
    type: "washer",
    capacity: "65 lb",
    capacityLbs: 65,
    productUrl: "https://dexter.com/product/t-950-express/",
    image: "/equipment/dexter/t-950-express.jpg",
    gForce: 200,
    cylDiameter: "33\"",
    width: "41\"",
    depth: "44\"",
    height: "53\"",
    features: ["200 G-Force Extract", "Express Cycles", "DexterLive", "Mega Capacity"],
    bestFor: "Super-size loads, WDF operations",
    category: "vended"
  },
  {
    id: "dex-t1450-express",
    name: "T-1450 Express",
    brand: "Dexter",
    model: "T-1450",
    type: "washer",
    capacity: "100 lb",
    capacityLbs: 100,
    productUrl: "https://dexter.com/product/t-1450-express/",
    image: "/equipment/dexter/t-1450-express.jpg",
    gForce: 200,
    cylDiameter: "40\"",
    width: "51\"",
    depth: "52\"",
    height: "62\"",
    features: ["200 G-Force Extract", "Express Cycles", "DexterLive", "Industrial Capacity"],
    bestFor: "Mega stores, heavy WDF, industrial",
    category: "vended"
  },
];

const DEXTER_VENDED_DRYERS: EquipmentItem[] = [
  {
    id: "dex-t30-dryer",
    name: "T-30 Dryer",
    brand: "Dexter",
    model: "T-30",
    type: "dryer",
    capacity: "30 lb",
    capacityLbs: 30,
    productUrl: "https://dexter.com/product/t-30/",
    image: "/equipment/dexter/t-30-dryer.jpg",
    cylDiameter: "29\"",
    width: "33.5\"",
    depth: "42\"",
    height: "42\"",
    features: ["Reversing Cylinder", "DexterLive", "Coin/Card Ready", "Fire Suppression"],
    bestFor: "Standard loads, neighborhood stores",
    category: "vended"
  },
  {
    id: "dex-t50-dryer",
    name: "T-50 Dryer",
    brand: "Dexter",
    model: "T-50",
    type: "dryer",
    capacity: "50 lb",
    capacityLbs: 50,
    productUrl: "https://dexter.com/product/t-50/",
    image: "/equipment/dexter/t-50-dryer.jpg",
    cylDiameter: "34\"",
    width: "39.5\"",
    depth: "46\"",
    height: "46\"",
    features: ["Reversing Cylinder", "DexterLive", "Axial Airflow", "Fire Suppression"],
    bestFor: "Large loads, comforters",
    category: "vended"
  },
  {
    id: "dex-t80-dryer",
    name: "T-80 Dryer",
    brand: "Dexter",
    model: "T-80",
    type: "dryer",
    capacity: "80 lb",
    capacityLbs: 80,
    productUrl: "https://dexter.com/product/t-80/",
    image: "/equipment/dexter/t-80-dryer.jpg",
    cylDiameter: "42\"",
    width: "48\"",
    depth: "52\"",
    height: "52\"",
    features: ["Reversing Cylinder", "DexterLive", "Mega Capacity", "Fire Suppression"],
    bestFor: "High-volume, WDF operations",
    category: "vended"
  },
  {
    id: "dex-t120-dryer",
    name: "T-120 Dryer",
    brand: "Dexter",
    model: "T-120",
    type: "dryer",
    capacity: "120 lb",
    capacityLbs: 120,
    productUrl: "https://dexter.com/product/t-120/",
    image: "/equipment/dexter/t-120-dryer.jpg",
    cylDiameter: "48\"",
    width: "54\"",
    depth: "58\"",
    height: "58\"",
    features: ["Reversing Cylinder", "DexterLive", "Industrial", "Fire Suppression"],
    bestFor: "Mega stores, industrial WDF",
    category: "vended"
  },
];

const DEXTER_STACK_DRYERS: EquipmentItem[] = [
  {
    id: "dex-t30x2-stack",
    name: "T-30x2 Stack Dryer",
    brand: "Dexter",
    model: "T-30x2",
    type: "stack-dryer",
    capacity: "30 lb x 2",
    capacityLbs: 30,
    productUrl: "https://dexter.com/product/t-30x2/",
    image: "/equipment/dexter/t-30x2-stack.jpg",
    cylDiameter: "29\"",
    width: "33.5\"",
    depth: "42\"",
    height: "78\"",
    features: ["Dual Pocket", "DexterLive", "Space Saving", "Independent Controls"],
    bestFor: "Maximize drying capacity in small footprint",
    category: "vended"
  },
  {
    id: "dex-t50x2-stack",
    name: "T-50x2 Stack Dryer",
    brand: "Dexter",
    model: "T-50x2",
    type: "stack-dryer",
    capacity: "50 lb x 2",
    capacityLbs: 50,
    productUrl: "https://dexter.com/product/t-50x2/",
    image: "/equipment/dexter/t-50x2-stack.jpg",
    cylDiameter: "34\"",
    width: "39.5\"",
    depth: "46\"",
    height: "86\"",
    features: ["Dual Pocket", "DexterLive", "Space Saving", "Independent Controls"],
    bestFor: "High-volume drying, saves floor space",
    category: "vended"
  },
];

const DEXTER_EXPRESS_PLUS: EquipmentItem[] = [
  {
    id: "dex-t675-express-plus",
    name: "T-675 Express Plus Washer",
    brand: "Dexter",
    model: "T-675 Express Plus",
    type: "washer",
    capacity: "40 lb",
    capacityLbs: 40,
    productUrl: "https://dexter.com/product/t-675-express-plus/",
    image: "/equipment/dexter/t-675-express-plus.jpg",
    gForce: 381,
    features: ["381 G-Force", "Express Plus Cycles", "DexterLive", "Lowest Water Usage", "Fastest Extract"],
    bestFor: "Premium stores wanting fastest cycles & lowest utility costs",
    category: "vended"
  },
  {
    id: "dex-t975-express-plus",
    name: "T-975 Express Plus Washer",
    brand: "Dexter",
    model: "T-975 Express Plus",
    type: "washer",
    capacity: "65 lb",
    capacityLbs: 65,
    productUrl: "https://dexter.com/product/t-975-express-plus/",
    image: "/equipment/dexter/t-975-express-plus.jpg",
    gForce: 381,
    features: ["381 G-Force", "Express Plus Cycles", "DexterLive", "Ultra Efficiency", "Fastest Extract"],
    bestFor: "High-end stores, maximum throughput",
    category: "vended"
  },
  {
    id: "dex-t1475-express-plus",
    name: "T-1475 Express Plus Washer",
    brand: "Dexter",
    model: "T-1475 Express Plus",
    type: "washer",
    capacity: "100 lb",
    capacityLbs: 100,
    productUrl: "https://dexter.com/product/t-1475-express-plus/",
    image: "/equipment/dexter/t-1475-express-plus.jpg",
    gForce: 381,
    features: ["381 G-Force", "Express Plus Cycles", "DexterLive", "Industrial Premium", "Fastest Extract"],
    bestFor: "Mega premium stores, heavy WDF",
    category: "vended"
  },
];

const CONTINENTAL_WASHERS: EquipmentItem[] = [
  {
    id: "cg-eh020",
    name: "EH020 Washer-Extractor",
    brand: "Continental Girbau",
    model: "EH020",
    type: "washer-extractor",
    capacity: "20 lb",
    capacityLbs: 20,
    productUrl: "https://www.continentalgirbau.com/products/eh020/",
    gForce: 350,
    features: ["350 G-Force", "Inteli Control", "PowerDrain", "ProfitPlus"],
    bestFor: "Small loads, space-efficient",
    category: "both"
  },
  {
    id: "cg-eh030",
    name: "EH030 Washer-Extractor",
    brand: "Continental Girbau",
    model: "EH030",
    type: "washer-extractor",
    capacity: "30 lb",
    capacityLbs: 30,
    productUrl: "https://www.continentalgirbau.com/products/eh030/",
    gForce: 350,
    features: ["350 G-Force", "Inteli Control", "PowerDrain", "ProfitPlus", "Programmable Cycles"],
    bestFor: "Standard loads, versatile",
    category: "both"
  },
  {
    id: "cg-eh040",
    name: "EH040 Washer-Extractor",
    brand: "Continental Girbau",
    model: "EH040",
    type: "washer-extractor",
    capacity: "40 lb",
    capacityLbs: 40,
    productUrl: "https://www.continentalgirbau.com/products/eh040/",
    gForce: 350,
    features: ["350 G-Force", "Inteli Control", "PowerDrain", "ProfitPlus", "High Extract"],
    bestFor: "Most popular size, excellent extraction",
    category: "both"
  },
  {
    id: "cg-eh055",
    name: "EH055 Washer-Extractor",
    brand: "Continental Girbau",
    model: "EH055",
    type: "washer-extractor",
    capacity: "55 lb",
    capacityLbs: 55,
    productUrl: "https://www.continentalgirbau.com/products/eh055/",
    gForce: 350,
    features: ["350 G-Force", "Inteli Control", "PowerDrain", "ProfitPlus", "Large Capacity"],
    bestFor: "Large loads, comforters, WDF",
    category: "both"
  },
  {
    id: "cg-eh080",
    name: "EH080 Washer-Extractor",
    brand: "Continental Girbau",
    model: "EH080",
    type: "washer-extractor",
    capacity: "80 lb",
    capacityLbs: 80,
    productUrl: "https://www.continentalgirbau.com/products/eh080/",
    gForce: 350,
    features: ["350 G-Force", "Inteli Control", "PowerDrain", "ProfitPlus", "Industrial Capacity"],
    bestFor: "High-volume, industrial, mega loads",
    category: "both"
  },
];

const CONTINENTAL_DRYERS: EquipmentItem[] = [
  {
    id: "cg-de25",
    name: "DE-Series 25 lb Dryer",
    brand: "Continental Girbau",
    model: "DE25",
    type: "dryer",
    capacity: "25 lb",
    capacityLbs: 25,
    productUrl: "https://www.continentalgirbau.com/products/de-series/",
    features: ["Reversing Drum", "Auto Dry", "Energy Efficient", "Moisture Sensor"],
    bestFor: "Standard loads, neighborhood stores",
    category: "both"
  },
  {
    id: "cg-de35",
    name: "DE-Series 35 lb Dryer",
    brand: "Continental Girbau",
    model: "DE35",
    type: "dryer",
    capacity: "35 lb",
    capacityLbs: 35,
    productUrl: "https://www.continentalgirbau.com/products/de-series/",
    features: ["Reversing Drum", "Auto Dry", "Energy Efficient", "Moisture Sensor"],
    bestFor: "Medium loads, versatile drying",
    category: "both"
  },
  {
    id: "cg-de50",
    name: "DE-Series 50 lb Dryer",
    brand: "Continental Girbau",
    model: "DE50",
    type: "dryer",
    capacity: "50 lb",
    capacityLbs: 50,
    productUrl: "https://www.continentalgirbau.com/products/de-series/",
    features: ["Reversing Drum", "Auto Dry", "Energy Efficient", "Large Door Opening"],
    bestFor: "Large loads, comforters, blankets",
    category: "both"
  },
  {
    id: "cg-de75",
    name: "DE-Series 75 lb Dryer",
    brand: "Continental Girbau",
    model: "DE75",
    type: "dryer",
    capacity: "75 lb",
    capacityLbs: 75,
    productUrl: "https://www.continentalgirbau.com/products/de-series/",
    features: ["Reversing Drum", "Auto Dry", "Energy Efficient", "Mega Capacity"],
    bestFor: "High-volume operations, WDF",
    category: "both"
  },
];

const CONTINENTAL_STACK_DRYERS: EquipmentItem[] = [
  {
    id: "cg-de25x2-stack",
    name: "DE-Series 25x2 Stack Dryer",
    brand: "Continental Girbau",
    model: "DE25x2",
    type: "stack-dryer",
    capacity: "25 lb x 2",
    capacityLbs: 25,
    productUrl: "https://www.continentalgirbau.com/products/de-series/",
    features: ["Dual Pocket", "Independent Controls", "Space Saving", "Auto Dry"],
    bestFor: "Maximize drying in small footprint",
    category: "both"
  },
  {
    id: "cg-de35x2-stack",
    name: "DE-Series 35x2 Stack Dryer",
    brand: "Continental Girbau",
    model: "DE35x2",
    type: "stack-dryer",
    capacity: "35 lb x 2",
    capacityLbs: 35,
    productUrl: "https://www.continentalgirbau.com/products/de-series/",
    features: ["Dual Pocket", "Independent Controls", "Space Saving", "Auto Dry"],
    bestFor: "High-capacity stacked drying",
    category: "both"
  },
];

const ALL_EQUIPMENT: EquipmentItem[] = [
  ...DEXTER_VENDED_WASHERS,
  ...DEXTER_EXPRESS_PLUS,
  ...DEXTER_VENDED_DRYERS,
  ...DEXTER_STACK_DRYERS,
  ...CONTINENTAL_WASHERS,
  ...CONTINENTAL_DRYERS,
  ...CONTINENTAL_STACK_DRYERS,
];

interface FacilitySize {
  value: string;
  label: string;
  sqft: string;
  washers: string;
  dryers: string;
  totalMachines: string;
  estimatedRevenue: string;
  recommendedMix: { id: string; qty: number }[];
}

const FACILITY_SIZES: FacilitySize[] = [
  {
    value: "1500",
    label: "1,500 sq ft",
    sqft: "1,500",
    washers: "8-12",
    dryers: "8-12",
    totalMachines: "16-24",
    estimatedRevenue: "$8K-$15K/mo",
    recommendedMix: [
      { id: "dex-t350-express", qty: 4 },
      { id: "dex-t450-express", qty: 3 },
      { id: "dex-t650-express", qty: 2 },
      { id: "dex-t30x2-stack", qty: 3 },
      { id: "dex-t50-dryer", qty: 1 },
    ]
  },
  {
    value: "2500",
    label: "2,500 sq ft",
    sqft: "2,500",
    washers: "12-18",
    dryers: "12-18",
    totalMachines: "24-36",
    estimatedRevenue: "$15K-$25K/mo",
    recommendedMix: [
      { id: "dex-t350-express", qty: 4 },
      { id: "dex-t450-express", qty: 4 },
      { id: "dex-t650-express", qty: 4 },
      { id: "dex-t750-express", qty: 2 },
      { id: "dex-t30x2-stack", qty: 4 },
      { id: "dex-t50x2-stack", qty: 2 },
      { id: "dex-t80-dryer", qty: 1 },
    ]
  },
  {
    value: "3500",
    label: "3,500 sq ft",
    sqft: "3,500",
    washers: "18-28",
    dryers: "18-28",
    totalMachines: "36-56",
    estimatedRevenue: "$25K-$40K/mo",
    recommendedMix: [
      { id: "dex-t350-express", qty: 5 },
      { id: "dex-t450-express", qty: 5 },
      { id: "dex-t650-express", qty: 5 },
      { id: "dex-t750-express", qty: 3 },
      { id: "dex-t950-express", qty: 2 },
      { id: "dex-t30x2-stack", qty: 5 },
      { id: "dex-t50x2-stack", qty: 3 },
      { id: "dex-t80-dryer", qty: 2 },
    ]
  },
  {
    value: "5000",
    label: "5,000 sq ft",
    sqft: "5,000",
    washers: "28-40",
    dryers: "28-40",
    totalMachines: "56-80",
    estimatedRevenue: "$40K-$65K/mo",
    recommendedMix: [
      { id: "dex-t350-express", qty: 6 },
      { id: "dex-t450-express", qty: 6 },
      { id: "dex-t650-express", qty: 8 },
      { id: "dex-t750-express", qty: 4 },
      { id: "dex-t950-express", qty: 3 },
      { id: "dex-t1450-express", qty: 1 },
      { id: "dex-t30x2-stack", qty: 6 },
      { id: "dex-t50x2-stack", qty: 4 },
      { id: "dex-t80-dryer", qty: 3 },
      { id: "dex-t120-dryer", qty: 1 },
    ]
  },
  {
    value: "10000",
    label: "10,000+ sq ft",
    sqft: "10,000+",
    washers: "40-60+",
    dryers: "40-60+",
    totalMachines: "80-120+",
    estimatedRevenue: "$65K-$120K+/mo",
    recommendedMix: [
      { id: "dex-t450-express", qty: 10 },
      { id: "dex-t650-express", qty: 12 },
      { id: "dex-t750-express", qty: 8 },
      { id: "dex-t950-express", qty: 6 },
      { id: "dex-t1450-express", qty: 3 },
      { id: "dex-t30x2-stack", qty: 8 },
      { id: "dex-t50x2-stack", qty: 6 },
      { id: "dex-t80-dryer", qty: 5 },
      { id: "dex-t120-dryer", qty: 3 },
    ]
  },
];

const STEPS = [
  { id: "goal", title: "Your Goal", description: "What are you looking to do?" },
  { id: "facility", title: "Store Size", description: "How big is your space?" },
  { id: "brand", title: "Brand Preference", description: "Choose your equipment brand" },
  { id: "recommendations", title: "Recommended Mix", description: "Our expert recommendation for your store" },
  { id: "builder", title: "Build Your Mix", description: "Select exact equipment for your store" },
  { id: "summary", title: "Your Equipment Package", description: "Review, export, and get a consultation" },
];

const GOALS = [
  { value: "new-store", label: "Opening a New Store", description: "First-time owner or new location build-out", icon: Sparkles },
  { value: "retool", label: "Retooling Existing Store", description: "Replacing aging equipment with modern machines", icon: RefreshCw },
  { value: "expand", label: "Adding Capacity", description: "Growing your operation with additional machines", icon: Factory },
  { value: "upgrade", label: "Premium Upgrade", description: "Elevating to high-efficiency equipment", icon: Award },
];

const PHILOSOPHY_OPTIONS = [
  { 
    value: "workhorse", 
    label: "Reliable Workhorse", 
    description: "Proven technology, easy repairs, lower upfront cost",
    icon: HardHat,
  },
  { 
    value: "balanced", 
    label: "Best of Both Worlds", 
    description: "Modern efficiency with proven reliability",
    icon: Gauge,
  },
  { 
    value: "premium", 
    label: "Bells & Whistles", 
    description: "Latest tech, max efficiency, premium customer experience",
    icon: Sparkles,
  },
];

const PRIORITY_OPTIONS = [
  { id: "energy", label: "Energy Efficiency", icon: Leaf, description: "Lower utility costs" },
  { id: "durability", label: "30+ Year Lifespan", icon: Shield, description: "Built to last" },
  { id: "speed", label: "Fast Cycles", icon: Zap, description: "Higher throughput" },
  { id: "maintenance", label: "Easy Service", icon: Wrench, description: "Simple repairs" },
  { id: "roi", label: "Fast Payback", icon: DollarSign, description: "Quick ROI" },
  { id: "tech", label: "Smart Features", icon: Settings, description: "App & connectivity" },
];


function EquipmentCard({ 
  item, 
  quantity, 
  onAdd, 
  onRemove, 
  compact = false 
}: { 
  item: EquipmentItem; 
  quantity: number; 
  onAdd: () => void; 
  onRemove: () => void; 
  compact?: boolean;
}) {
  const typeLabel = item.type === "washer" ? "Washer" : item.type === "washer-extractor" ? "W-Extractor" : item.type === "dryer" ? "Dryer" : "Stack Dryer";
  const photo = getEquipmentPhoto(item);

  return (
    <Card className={`overflow-visible ${quantity > 0 ? "ring-2 ring-[#C8A661] bg-[#C8A661]/5" : ""}`}>
      <CardContent className="p-0">
        <div className="flex">
          <a
            href={AFFILIATE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-shrink-0 w-28 sm:w-36 bg-white dark:bg-white/95 flex items-center justify-center p-3 rounded-l-md border-r border-border/50 cursor-pointer"
            data-testid={`link-photo-${item.id}`}
          >
            <img 
              src={photo} 
              alt={`${item.brand} ${item.name} - ${item.capacity} Commercial ${typeLabel}`}
              className="max-h-28 sm:max-h-36 w-auto object-contain"
              loading="lazy"
            />
          </a>
          <div className="flex-1 min-w-0 p-3 sm:p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-xs text-muted-foreground uppercase tracking-wide">{item.brand}</span>
                  <Badge variant="secondary" className="text-xs px-1.5 py-0">{typeLabel}</Badge>
                </div>
                <h4 className="font-bold text-base sm:text-lg leading-tight mt-0.5">{item.name}</h4>
                <div className="font-semibold text-[#C8A661] text-sm">{item.capacity}</div>
              </div>
              {quantity > 0 && (
                <div className="flex-shrink-0 bg-[#C8A661] text-[#09152B] rounded-md w-8 h-8 flex items-center justify-center font-bold text-sm">
                  {quantity}x
                </div>
              )}
            </div>

            {!compact && (
              <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs">
                {item.gForce && (
                  <div className="flex items-center gap-1.5">
                    <Gauge className="w-3 h-3 text-[#C8A661] flex-shrink-0" />
                    <span className="font-semibold">{item.gForce}G</span>
                    <span className="text-muted-foreground">Extract</span>
                  </div>
                )}
                {item.cylDiameter && (
                  <div className="flex items-center gap-1.5">
                    <Ruler className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                    <span>{item.cylDiameter} Cyl</span>
                  </div>
                )}
                {item.width && item.depth && (
                  <div className="flex items-center gap-1.5">
                    <Maximize2 className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                    <span>{item.width} x {item.depth}</span>
                  </div>
                )}
                {item.height && (
                  <div className="flex items-center gap-1.5">
                    <ArrowRight className="w-3 h-3 text-muted-foreground flex-shrink-0 rotate-[-90deg]" />
                    <span>{item.height} H</span>
                  </div>
                )}
              </div>
            )}

            {!compact && (
              <div className="flex flex-wrap gap-1 mt-2">
                {item.features.slice(0, 4).map(f => (
                  <Badge key={f} variant="outline" className="text-xs px-1.5 py-0 border-[#C8A661]/30 text-[#C8A661] dark:text-[#C8A661]">{f}</Badge>
                ))}
              </div>
            )}

            {!compact && (
              <div className="text-xs text-muted-foreground mt-1.5 italic">{item.bestFor}</div>
            )}

            <div className="flex items-center gap-2 mt-2.5">
              <Button 
                size="icon" 
                variant="outline" 
                onClick={onRemove} 
                disabled={quantity === 0}
                data-testid={`button-remove-${item.id}`}
               aria-label="Remove">
                <Minus className="w-3.5 h-3.5" />
              </Button>
              <span className="w-8 text-center font-bold text-lg" data-testid={`text-qty-${item.id}`}>{quantity}</span>
              <Button 
                size="icon" 
                variant="outline" 
                onClick={onAdd}
                data-testid={`button-add-${item.id}`}
               aria-label="Add">
                <Plus className="w-3.5 h-3.5" />
              </Button>
              <a 
                href={AFFILIATE_URL} 
                target="_blank" 
                rel="noopener noreferrer" 
                data-testid={`link-quote-${item.id}`}
                className="ml-auto"
              >
                <Button size="sm" variant="outline" className="text-xs border-[#C8A661]/50 text-[#C8A661]">
                  <ExternalLink className="w-3 h-3 mr-1" />
                  Get Quote
                </Button>
              </a>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function EquipmentWizard() {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState({
    goal: "",
    facilitySize: "",
    brandPreference: "" as "" | "dexter" | "continental" | "both",
    philosophy: "",
    priorities: [] as string[],
  });
  const [selectedEquipment, setSelectedEquipment] = useState<Record<string, number>>({});
  const [activeTab, setActiveTab] = useState<"washers" | "dryers" | "stacks">("washers");
  const [showExportSuccess, setShowExportSuccess] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);

  const progress = ((currentStep + 1) / STEPS.length) * 100;
  const facilityConfig = FACILITY_SIZES.find(f => f.value === answers.facilitySize);

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const addEquipment = (id: string) => {
    setSelectedEquipment(prev => ({
      ...prev,
      [id]: (prev[id] || 0) + 1,
    }));
  };

  const removeEquipment = (id: string) => {
    setSelectedEquipment(prev => {
      const newQty = (prev[id] || 0) - 1;
      if (newQty <= 0) {
        const updated = { ...prev };
        delete updated[id];
        return updated;
      }
      return { ...prev, [id]: newQty };
    });
  };

  const loadRecommendedMix = () => {
    if (!facilityConfig) return;
    const mix: Record<string, number> = {};
    facilityConfig.recommendedMix.forEach(r => {
      mix[r.id] = r.qty;
    });
    setSelectedEquipment(mix);
  };

  const getSelectedItems = (): SelectedEquipment[] => {
    return Object.entries(selectedEquipment)
      .filter(([_, qty]) => qty > 0)
      .map(([id, qty]) => ({
        item: ALL_EQUIPMENT.find(e => e.id === id)!,
        quantity: qty,
      }))
      .filter(s => s.item);
  };

  const getTotalMachines = () => {
    const items = getSelectedItems();
    let count = 0;
    items.forEach(s => {
      if (s.item.type === "stack-dryer") {
        count += s.quantity * 2;
      } else {
        count += s.quantity;
      }
    });
    return count;
  };

  const getWasherCount = () => {
    return getSelectedItems()
      .filter(s => s.item.type === "washer" || s.item.type === "washer-extractor")
      .reduce((sum, s) => sum + s.quantity, 0);
  };

  const getDryerCount = () => {
    return getSelectedItems()
      .filter(s => s.item.type === "dryer" || s.item.type === "stack-dryer")
      .reduce((sum, s) => {
        if (s.item.type === "stack-dryer") return sum + s.quantity * 2;
        return sum + s.quantity;
      }, 0);
  };

  const getFilteredEquipment = () => {
    let equipment = ALL_EQUIPMENT;
    if (answers.brandPreference === "dexter") {
      equipment = equipment.filter(e => e.brand === "Dexter");
    } else if (answers.brandPreference === "continental") {
      equipment = equipment.filter(e => e.brand === "Continental Girbau");
    }
    return equipment;
  };

  const togglePriority = (priority: string) => {
    setAnswers(prev => ({
      ...prev,
      priorities: prev.priorities.includes(priority)
        ? prev.priorities.filter(p => p !== priority)
        : prev.priorities.length < 3
          ? [...prev.priorities, priority]
          : prev.priorities
    }));
  };

  const canProceed = () => {
    switch (STEPS[currentStep].id) {
      case "goal": return answers.goal !== "";
      case "facility": return answers.facilitySize !== "";
      case "brand": return answers.brandPreference !== "";
      default: return true;
    }
  };

  const exportAsPDF = () => {
    const items = getSelectedItems();
    if (items.length === 0) return;

    const lines = [
      "WASHBIZHUB EQUIPMENT PACKAGE",
      "=" .repeat(50),
      "",
      `Store Size: ${facilityConfig?.sqft || "N/A"} sq ft`,
      `Goal: ${GOALS.find(g => g.value === answers.goal)?.label || "N/A"}`,
      `Brand: ${answers.brandPreference === "dexter" ? "Dexter" : answers.brandPreference === "continental" ? "Continental Girbau" : "Both"}`,
      "",
      "SELECTED EQUIPMENT",
      "-".repeat(50),
      "",
    ];

    const washers = items.filter(s => s.item.type === "washer" || s.item.type === "washer-extractor");
    const dryers = items.filter(s => s.item.type === "dryer" || s.item.type === "stack-dryer");

    if (washers.length > 0) {
      lines.push("WASHERS:");
      washers.forEach(s => {
        lines.push(`  ${s.quantity}x ${s.item.brand} ${s.item.name} (${s.item.capacity})`);
        if (s.item.gForce) lines.push(`     G-Force: ${s.item.gForce} | Features: ${s.item.features.join(", ")}`);
      });
      lines.push("");
    }

    if (dryers.length > 0) {
      lines.push("DRYERS:");
      dryers.forEach(s => {
        const label = s.item.type === "stack-dryer" ? `(${s.quantity * 2} pockets)` : "";
        lines.push(`  ${s.quantity}x ${s.item.brand} ${s.item.name} (${s.item.capacity}) ${label}`);
      });
      lines.push("");
    }

    lines.push("-".repeat(50));
    lines.push(`Total Washers: ${getWasherCount()}`);
    lines.push(`Total Dryer Pockets: ${getDryerCount()}`);
    lines.push(`Total Machine Count: ${getTotalMachines()}`);
    lines.push("");
    lines.push("NEXT STEPS");
    lines.push("-".repeat(50));
    lines.push("Request a consultation with AAdvantage Laundry Systems:");
    lines.push("https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry");
    lines.push("Phone: 1-800-880-2138");
    lines.push("");
    lines.push("Generated by WashBizHub.com Equipment Wizard");
    lines.push(`Date: ${new Date().toLocaleDateString()}`);

    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `WashBizHub-Equipment-Package-${answers.facilitySize}sqft.txt`;
    a.click();
    URL.revokeObjectURL(url);
    setShowExportSuccess(true);
    setTimeout(() => setShowExportSuccess(false), 3000);
  };

  const copyToClipboard = () => {
    const items = getSelectedItems();
    if (items.length === 0) return;

    let text = `Equipment Package - ${facilityConfig?.sqft || ""} sq ft Store\n\n`;
    items.forEach(s => {
      text += `${s.quantity}x ${s.item.brand} ${s.item.name} (${s.item.capacity})\n`;
    });
    text += `\nTotal: ${getTotalMachines()} machines (${getWasherCount()} washers, ${getDryerCount()} dryer pockets)\n`;
    text += `\nGenerated by WashBizHub.com`;

    navigator.clipboard.writeText(text);
    setShowExportSuccess(true);
    setTimeout(() => setShowExportSuccess(false), 3000);
  };

  const renderStep = () => {
    const step = STEPS[currentStep];

    switch (step.id) {
      case "goal":
        return (
          <div className="space-y-3">
            <RadioGroup value={answers.goal} onValueChange={(v) => setAnswers(prev => ({ ...prev, goal: v }))}>
              {GOALS.map((goal) => {
                const Icon = goal.icon;
                return (
                  <label
                    key={goal.value}
                    data-testid={`radio-goal-${goal.value}`}
                    className={`flex items-center gap-4 p-4 rounded-md border-2 cursor-pointer transition-all ${
                      answers.goal === goal.value 
                        ? "border-[#C8A661] bg-[#C8A661]/10" 
                        : "border-border"
                    }`}
                  >
                    <RadioGroupItem value={goal.value} id={goal.value} className="sr-only" />
                    <div className={`p-3 rounded-md ${answers.goal === goal.value ? "bg-[#C8A661] text-[#09152B]" : "bg-muted"}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-lg">{goal.label}</div>
                      <div className="text-sm text-muted-foreground">{goal.description}</div>
                    </div>
                    {answers.goal === goal.value && <CheckCircle2 className="w-6 h-6 text-[#C8A661]" />}
                  </label>
                );
              })}
            </RadioGroup>
          </div>
        );

      case "facility":
        return (
          <div className="space-y-3">
            <RadioGroup value={answers.facilitySize} onValueChange={(v) => setAnswers(prev => ({ ...prev, facilitySize: v }))}>
              {FACILITY_SIZES.map((size) => (
                <label
                  key={size.value}
                  data-testid={`radio-facility-${size.value}`}
                  className={`flex items-center gap-4 p-4 rounded-md border-2 cursor-pointer transition-all ${
                    answers.facilitySize === size.value 
                      ? "border-[#C8A661] bg-[#C8A661]/10" 
                      : "border-border"
                  }`}
                >
                  <RadioGroupItem value={size.value} id={`facility-${size.value}`} className="sr-only" />
                  <div className={`p-3 rounded-md ${answers.facilitySize === size.value ? "bg-[#C8A661] text-[#09152B]" : "bg-muted"}`}>
                    <Ruler className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold">{size.label}</div>
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground mt-1">
                      <span>{size.washers} washers</span>
                      <span>{size.dryers} dryers</span>
                      <span className="text-[#C8A661] font-medium">{size.estimatedRevenue}</span>
                    </div>
                  </div>
                  {answers.facilitySize === size.value && <CheckCircle2 className="w-6 h-6 text-[#C8A661]" />}
                </label>
              ))}
            </RadioGroup>
          </div>
        );

      case "brand":
        return (
          <div className="space-y-4">
            <p className="text-muted-foreground">Both brands are distributed by AAdvantage Laundry Systems. Choose one or explore both.</p>
            <RadioGroup value={answers.brandPreference} onValueChange={(v) => setAnswers(prev => ({ ...prev, brandPreference: v as any }))}>
              <label
                data-testid="radio-brand-dexter"
                className={`block p-5 rounded-md border-2 cursor-pointer transition-all ${
                  answers.brandPreference === "dexter" ? "border-[#C8A661] bg-[#C8A661]/10" : "border-border"
                }`}
              >
                <RadioGroupItem value="dexter" id="brand-dexter" className="sr-only" />
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-md flex flex-col items-center justify-center bg-gradient-to-br from-blue-600 to-blue-800 text-white">
                    <WashingMachine className="w-7 h-7" />
                    <span className="text-[8px] font-bold mt-0.5 opacity-80">DEXTER</span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-lg">Dexter Laundry</span>
                      {answers.brandPreference === "dexter" && <CheckCircle2 className="w-5 h-5 text-[#C8A661]" />}
                    </div>
                    <p className="text-sm text-muted-foreground">Employee-owned. Made in USA since 1894. 200-381 G-Force Express washers. DexterLive app management. Industry-leading warranties.</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      <Badge variant="secondary" className="text-xs">Made in USA</Badge>
                      <Badge variant="secondary" className="text-xs">125+ Years</Badge>
                      <Badge variant="secondary" className="text-xs">DexterLive App</Badge>
                      <Badge variant="secondary" className="text-xs">Express Wash</Badge>
                    </div>
                  </div>
                </div>
              </label>

              <label
                data-testid="radio-brand-continental"
                className={`block p-5 rounded-md border-2 cursor-pointer transition-all ${
                  answers.brandPreference === "continental" ? "border-[#C8A661] bg-[#C8A661]/10" : "border-border"
                }`}
              >
                <RadioGroupItem value="continental" id="brand-continental" className="sr-only" />
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-md flex flex-col items-center justify-center bg-gradient-to-br from-emerald-600 to-emerald-800 text-white">
                    <WashingMachine className="w-7 h-7" />
                    <span className="text-[7px] font-bold mt-0.5 opacity-80">GIRBAU</span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-lg">Continental Girbau</span>
                      {answers.brandPreference === "continental" && <CheckCircle2 className="w-5 h-5 text-[#C8A661]" />}
                    </div>
                    <p className="text-sm text-muted-foreground">European engineering, 350 G-Force extraction, Inteli Controls, ProfitPlus technology. Vended and OPL solutions for all industries.</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      <Badge variant="secondary" className="text-xs">350 G-Force</Badge>
                      <Badge variant="secondary" className="text-xs">European Design</Badge>
                      <Badge variant="secondary" className="text-xs">Inteli Controls</Badge>
                      <Badge variant="secondary" className="text-xs">ProfitPlus</Badge>
                    </div>
                  </div>
                </div>
              </label>

              <label
                data-testid="radio-brand-both"
                className={`block p-5 rounded-md border-2 cursor-pointer transition-all ${
                  answers.brandPreference === "both" ? "border-[#C8A661] bg-[#C8A661]/10" : "border-border"
                }`}
              >
                <RadioGroupItem value="both" id="brand-both" className="sr-only" />
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-md ${answers.brandPreference === "both" ? "bg-[#C8A661] text-[#09152B]" : "bg-muted"}`}>
                    <Package className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-lg">Show Me Both</span>
                      {answers.brandPreference === "both" && <CheckCircle2 className="w-5 h-5 text-[#C8A661]" />}
                    </div>
                    <p className="text-sm text-muted-foreground">Compare equipment from both Dexter and Continental Girbau side by side.</p>
                  </div>
                </div>
              </label>
            </RadioGroup>
          </div>
        );

      case "recommendations":
        if (!facilityConfig) return null;
        return (
          <div className="space-y-6">
            <div className="p-4 bg-gradient-to-r from-[#09152B]/5 to-[#C8A661]/10 dark:from-[#09152B]/30 dark:to-[#C8A661]/20 rounded-md border border-[#C8A661]/30">
              <h4 className="font-bold flex items-center gap-2 text-lg">
                <Target className="w-5 h-5 text-[#C8A661]" />
                Recommended Equipment Mix for {facilityConfig.sqft} sq ft
              </h4>
              <p className="text-sm text-muted-foreground mt-1">
                Based on industry standards and Nick Kremers' 20+ years of experience consulting on laundromat builds.
              </p>
              <div className="grid grid-cols-3 gap-3 mt-4">
                <div className="text-center p-3 bg-background rounded-md border">
                  <div className="text-2xl font-bold text-[#C8A661]">{facilityConfig.washers}</div>
                  <div className="text-xs text-muted-foreground">Washers</div>
                </div>
                <div className="text-center p-3 bg-background rounded-md border">
                  <div className="text-2xl font-bold text-[#C8A661]">{facilityConfig.dryers}</div>
                  <div className="text-xs text-muted-foreground">Dryers</div>
                </div>
                <div className="text-center p-3 bg-background rounded-md border">
                  <div className="text-2xl font-bold text-green-600 dark:text-green-400">{facilityConfig.estimatedRevenue}</div>
                  <div className="text-xs text-muted-foreground">Est. Revenue</div>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-semibold mb-3">Recommended Equipment:</h4>
              <div className="space-y-2">
                {facilityConfig.recommendedMix.map(r => {
                  const equip = ALL_EQUIPMENT.find(e => e.id === r.id);
                  if (!equip) return null;
                  return (
                    <div key={r.id} className="flex items-center gap-3 p-3 rounded-md border bg-muted/30">
                      <div className="w-14 h-14 rounded-md flex-shrink-0 bg-white dark:bg-white/95 border border-border/50 flex items-center justify-center p-1">
                        <img src={getEquipmentPhoto(equip)} alt={equip.name} className="max-h-12 w-auto object-contain" loading="lazy" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm">{equip.brand} {equip.name}</div>
                        <div className="text-xs text-muted-foreground">{equip.capacity} {equip.gForce ? `\u00b7 ${equip.gForce}G` : ""}</div>
                      </div>
                      <Badge className="bg-[#09152B] text-white dark:bg-[#C8A661] dark:text-[#09152B]">{r.qty}x</Badge>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <Button onClick={() => { loadRecommendedMix(); handleNext(); }} className="bg-[#C8A661] text-[#09152B]" data-testid="button-use-recommended">
                <CheckCircle2 className="w-4 h-4 mr-2" />
                Use This Recommended Mix
              </Button>
              <Button variant="outline" onClick={handleNext} data-testid="button-build-custom">
                Build My Own Custom Mix
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        );

      case "builder": {
        const equipment = getFilteredEquipment();
        const washers = equipment.filter(e => e.type === "washer" || e.type === "washer-extractor");
        const dryers = equipment.filter(e => e.type === "dryer");
        const stacks = equipment.filter(e => e.type === "stack-dryer");

        const tabItems = activeTab === "washers" ? washers : activeTab === "dryers" ? dryers : stacks;

        return (
          <div className="space-y-4">
            <a
              href={AFFILIATE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="block p-3 rounded-md bg-gradient-to-r from-[#09152B] to-[#0d2147] text-white border border-[#C8A661]/30"
              data-testid="link-aadvantage-builder-banner"
            >
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#C8A661] flex-shrink-0" />
                  <span className="text-xs sm:text-sm font-semibold">Real equipment photos from <span className="text-[#C8A661]">AAdvantage Laundry Systems</span> — Authorized Dexter Distributor</span>
                </div>
                <Badge className="bg-[#C8A661] text-[#09152B] text-xs">Get a Free Quote</Badge>
              </div>
            </a>

            <div className="flex items-center justify-between gap-3 p-3 bg-muted/50 rounded-md border">
              <div className="flex flex-wrap gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Washers:</span>{" "}
                  <span className="font-bold text-blue-600 dark:text-blue-400">{getWasherCount()}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Dryer Pockets:</span>{" "}
                  <span className="font-bold text-[#C8A661] dark:text-[#C8A661]">{getDryerCount()}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Total:</span>{" "}
                  <span className="font-bold">{getTotalMachines()}</span>
                </div>
              </div>
              {Object.keys(selectedEquipment).length > 0 && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setSelectedEquipment({})}
                  data-testid="button-clear-all"
                >
                  <XIcon className="w-3.5 h-3.5 mr-1" /> Clear
                </Button>
              )}
            </div>

            <div className="flex gap-1 border-b">
              {[
                { key: "washers" as const, label: "Washers", count: washers.length },
                { key: "dryers" as const, label: "Dryers", count: dryers.length },
                { key: "stacks" as const, label: "Stack Dryers", count: stacks.length },
              ].map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === tab.key
                      ? "border-[#C8A661] text-[#C8A661]"
                      : "border-transparent text-muted-foreground"
                  }`}
                  data-testid={`tab-${tab.key}`}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {tabItems.map(item => (
                <EquipmentCard
                  key={item.id}
                  item={item}
                  quantity={selectedEquipment[item.id] || 0}
                  onAdd={() => addEquipment(item.id)}
                  onRemove={() => removeEquipment(item.id)}
                />
              ))}
            </div>
          </div>
        );
      }

      case "summary": {
        const items = getSelectedItems();
        const washerItems = items.filter(s => s.item.type === "washer" || s.item.type === "washer-extractor");
        const dryerItems = items.filter(s => s.item.type === "dryer" || s.item.type === "stack-dryer");

        if (items.length === 0) {
          return (
            <div className="text-center py-12 space-y-4">
              <ShoppingCart className="w-16 h-16 mx-auto text-muted-foreground/30" />
              <h4 className="text-xl font-semibold">No Equipment Selected</h4>
              <p className="text-muted-foreground">Go back to the Build step and add equipment to your package.</p>
              <Button variant="outline" onClick={handleBack} data-testid="button-go-back-build">
                <ChevronLeft className="w-4 h-4 mr-2" /> Go Back to Builder
              </Button>
            </div>
          );
        }

        return (
          <div className="space-y-6" ref={summaryRef}>
            <div className="p-4 bg-gradient-to-r from-[#09152B] to-[#0d2147] text-white rounded-md">
              <h4 className="font-bold text-xl mb-1">Your Equipment Package</h4>
              <p className="text-white/70 text-sm">{facilityConfig?.sqft || "Custom"} sq ft store \u00b7 {GOALS.find(g => g.value === answers.goal)?.label}</p>
              <div className="grid grid-cols-3 gap-3 mt-4">
                <div className="text-center p-3 bg-white/10 rounded-md">
                  <div className="text-2xl font-bold">{getWasherCount()}</div>
                  <div className="text-xs text-white/60">Washers</div>
                </div>
                <div className="text-center p-3 bg-white/10 rounded-md">
                  <div className="text-2xl font-bold">{getDryerCount()}</div>
                  <div className="text-xs text-white/60">Dryer Pockets</div>
                </div>
                <div className="text-center p-3 bg-white/10 rounded-md">
                  <div className="text-2xl font-bold">{getTotalMachines()}</div>
                  <div className="text-xs text-white/60">Total Machines</div>
                </div>
              </div>
            </div>

            {washerItems.length > 0 && (
              <div>
                <h4 className="font-bold text-sm uppercase tracking-wide text-muted-foreground mb-3 flex items-center gap-2">
                  <Droplets className="w-4 h-4 text-blue-500" /> Washers ({getWasherCount()})
                </h4>
                <div className="space-y-2">
                  {washerItems.map(s => (
                    <div key={s.item.id} className="flex items-center gap-3 p-3 border rounded-md">
                      <div className="w-14 h-14 rounded-md flex-shrink-0 bg-white dark:bg-white/95 border border-border/50 flex items-center justify-center p-1">
                        <img src={getEquipmentPhoto(s.item)} alt={s.item.name} className="max-h-12 w-auto object-contain" loading="lazy" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm">{s.item.brand} {s.item.name}</div>
                        <div className="text-xs text-muted-foreground">{s.item.capacity} {s.item.gForce ? `\u00b7 ${s.item.gForce}G Extract` : ""}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-lg">{s.quantity}x</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {dryerItems.length > 0 && (
              <div>
                <h4 className="font-bold text-sm uppercase tracking-wide text-muted-foreground mb-3 flex items-center gap-2">
                  <Timer className="w-4 h-4 text-[#C8A661]" /> Dryers ({getDryerCount()} pockets)
                </h4>
                <div className="space-y-2">
                  {dryerItems.map(s => (
                    <div key={s.item.id} className="flex items-center gap-3 p-3 border rounded-md">
                      <div className="w-14 h-14 rounded-md flex-shrink-0 bg-white dark:bg-white/95 border border-border/50 flex items-center justify-center p-1">
                        <img src={getEquipmentPhoto(s.item)} alt={s.item.name} className="max-h-12 w-auto object-contain" loading="lazy" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm">{s.item.brand} {s.item.name}</div>
                        <div className="text-xs text-muted-foreground">{s.item.capacity}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-lg">{s.quantity}x</div>
                        {s.item.type === "stack-dryer" && (
                          <div className="text-xs text-muted-foreground">{s.quantity * 2} pockets</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <Button onClick={exportAsPDF} className="bg-[#09152B] text-white" data-testid="button-export">
                <Download className="w-4 h-4 mr-2" />
                Download Package
              </Button>
              <Button variant="outline" onClick={copyToClipboard} data-testid="button-copy-package">
                <Printer className="w-4 h-4 mr-2" />
                Copy to Clipboard
              </Button>
            </div>

            {showExportSuccess && (
              <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-md text-green-700 dark:text-green-400 text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> Package exported successfully
              </div>
            )}

            <Card className="bg-gradient-to-r from-[#003DA5] to-[#0056D2] text-white overflow-visible">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 bg-white rounded-md flex flex-col items-center justify-center flex-shrink-0">
                    <Factory className="w-7 h-7 text-[#003DA5]" />
                    <span className="text-[7px] font-bold text-[#003DA5] mt-0.5">AADVANTAGE</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-xl font-bold mb-1">Get Expert Consultation</h4>
                    <p className="text-white/80 text-sm mb-4">
                      AAdvantage Laundry Systems is the leading Dexter and Continental Girbau distributor in the Southern US. 
                      Get a free consultation on your equipment package, layout design, financing, and installation.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <a 
                        href="https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        data-testid="link-aadvantage-consultation"
                      >
                        <Button className="bg-white text-[#003DA5]">
                          <Phone className="w-4 h-4 mr-2" />
                          Request Consultation
                        </Button>
                      </a>
                      <a href="tel:+18008802138" data-testid="link-aadvantage-phone">
                        <Button variant="outline" className="border-white/40 text-white bg-white/10">
                          <Phone className="w-4 h-4 mr-2" />
                          1-800-880-2138
                        </Button>
                      </a>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-r from-[#09152B] to-[#0d2147] text-white overflow-visible">
              <CardContent className="p-6 text-center">
                <Sparkles className="w-8 h-8 mx-auto mb-3 text-[#C8A661]" />
                <h4 className="text-xl font-bold mb-2">Want AI-Powered Location Analysis?</h4>
                <p className="text-white/80 text-sm mb-4">
                  Run a CLEANBI analysis on your location to see demographics, competition, and revenue potential before you invest in equipment.
                </p>
                <Link href="/cleanbi">
                  <Button className="bg-[#C8A661] text-[#09152B]" data-testid="link-cleanbi-from-wizard">
                    <TrendingUp className="w-4 h-4 mr-2" />
                    Score My Location
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <>
      <SEO 
        title="Equipment Selection Wizard — Build Your Package"
        description="Interactive wizard featuring Dexter and Continental Girbau machines. Choose your store size, select equipment, and get a free consultation."
        canonicalUrl="/equipment-wizard"
        keywords={["laundromat equipment", "Dexter laundry", "Continental Girbau", "commercial washer", "equipment package", "AAdvantage Laundry", "laundry equipment wizard"]}
      />

      <div className="min-h-screen bg-background">
        <div className="bg-muted/30 border-b">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 py-3">
            <Breadcrumb items={[
              { name: "Equipment", url: "/equipment" },
              { name: "Equipment Wizard", url: "/equipment-wizard" }
            ]} />
          </div>
        </div>

        <div className="bg-gradient-to-b from-[#09152B] to-[#0d2147] text-white py-8 sm:py-12">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
            <div className="flex items-center justify-center gap-3 mb-4">
              <span className="text-white/60 font-semibold text-sm">Dexter Laundry</span>
              <span className="text-white/30">+</span>
              <span className="text-white/60 font-semibold text-sm">Continental Girbau</span>
              <span className="text-white/30">{"\u00b7"}</span>
              <span className="text-white/60 text-sm">via AAdvantage Laundry Systems</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold mb-3" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              Equipment Selection Wizard
            </h1>
            <p className="text-white/70 max-w-2xl mx-auto">
              Choose your store size, pick real equipment from Dexter and Continental Girbau with actual specs, 
              build your equipment mix, then export and request a free consultation.
            </p>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
          <div className="mb-8">
            <div className="flex justify-between text-sm text-muted-foreground mb-2">
              <span>Step {currentStep + 1} of {STEPS.length}: {STEPS[currentStep].title}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
            <div className="flex gap-1 mt-2">
              {STEPS.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => { if (i < currentStep) setCurrentStep(i); }}
                  className={`flex-1 h-1 rounded-sm transition-colors ${
                    i <= currentStep ? "bg-[#C8A661]" : "bg-muted"
                  } ${i < currentStep ? "cursor-pointer" : "cursor-default"}`}
                  data-testid={`step-indicator-${s.id}`}
                />
              ))}
            </div>
          </div>

          <Card className="shadow-lg">
            <CardHeader className="border-b bg-muted/30">
              <CardTitle className="text-xl">{STEPS[currentStep].title}</CardTitle>
              <CardDescription>{STEPS[currentStep].description}</CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              {renderStep()}
            </CardContent>
          </Card>

          {!["recommendations", "summary"].includes(STEPS[currentStep].id) && (
            <div className="flex justify-between mt-6">
              <Button 
                variant="outline" 
                onClick={handleBack}
                disabled={currentStep === 0}
                data-testid="button-back"
              >
                <ChevronLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <Button 
                onClick={handleNext}
                disabled={!canProceed()}
                className="bg-[#09152B] text-white"
                data-testid="button-next"
              >
                {STEPS[currentStep].id === "builder" ? "Review Package" : "Continue"}
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          )}

          {STEPS[currentStep].id === "summary" && (
            <div className="flex justify-between mt-6">
              <Button 
                variant="outline" 
                onClick={handleBack}
                data-testid="button-back-summary"
              >
                <ChevronLeft className="w-4 h-4 mr-2" />
                Edit Equipment
              </Button>
              <Button 
                onClick={() => { setCurrentStep(0); setSelectedEquipment({}); }}
                variant="outline"
                data-testid="button-restart"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Start Over
              </Button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
