import { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { useSubscription } from "@/hooks/useSubscription";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import {
 AlertTriangle, FileText, Download, Lock, Crown,
 CheckCircle, XCircle, ArrowLeft, Shield,
 Zap, Clock, DollarSign, Building2, FileSignature, Scale,
 Wrench, Truck, Camera, Wifi, Droplets, Flame, Star,
 ChevronRight, Copy, Printer
} from "lucide-react";

interface TrapAlert {
 id: string;
 category: string;
 title: string;
 description: string;
 negotiationTip: string;
 severity: "critical" | "high" | "medium";
 isPremium: boolean;
}

const ALL_ALERTS: TrapAlert[] = [
 // FREE — 7 Critical
 {
 id: "1", category: "Rent & CAM", title: "Uncapped CAM Charge Escalation",
 description: "Common Area Maintenance charges with no annual cap can increase your effective rent by 20–40% over a 5-year lease. Landlords can pass through any expense — including parking lot resurfacing, landscaping overhauls, or roof repairs — without limit.",
 negotiationTip: "Negotiate a hard CAM cap of 3–5% annual increase. Exclude capital expenditures from CAM entirely. Demand an audit right for CAM reconciliations.",
 severity: "critical", isPremium: false,
 },
 {
 id: "2", category: "Personal Guarantee", title: "Unlimited Personal Guarantee",
 description: "An unlimited personal guarantee puts your home, savings, and personal assets at risk for the full remaining term of the lease if the business fails. Many landlords require this for new operators.",
 negotiationTip: "Negotiate a 'burn-down' guarantee that decreases each year. Cap it at 12 months of rent after year 2. Ask for a release upon successful sale of the business.",
 severity: "critical", isPremium: false,
 },
 {
 id: "3", category: "Utilities", title: "Sub-Metered Utility Markup",
 description: "Landlords who control utility access via sub-metering can charge marked-up rates — sometimes 15–25% above actual utility cost. For a laundromat using $6,000/month in water and gas, this can cost you $10,000+ per year extra.",
 negotiationTip: "Demand direct utility accounts in your name. If sub-metering is unavoidable, cap the markup to actual cost + 5% administrative fee with monthly documentation required.",
 severity: "high", isPremium: false,
 },
 {
 id: "4", category: "Exclusivity", title: "No Exclusive Use Clause",
 description: "Without an exclusivity clause, your landlord can legally lease the suite next door to a competitor — including WDF pickup, fluff-and-fold services, or even another laundromat. This has destroyed dozens of laundromat businesses.",
 negotiationTip: "Require exclusive use for all 'self-service laundry, wash-dry-fold, and laundry drop-off services' within the shopping center. Be specific — vague exclusivity clauses have loopholes.",
 severity: "critical", isPremium: false,
 },
 {
 id: "5", category: "Assignment Rights", title: "Landlord Approval Required for Business Sale",
 description: "If your lease requires landlord consent to assign (transfer) the lease, the landlord can block your ability to sell the business — or demand a fee for approval. This kills deals and reduces your business value at exit.",
 negotiationTip: "Negotiate assignment rights that cannot be unreasonably withheld. Define 'reasonable' — no fee over $1,000, decision within 30 days, approval based solely on financial qualification of buyer.",
 severity: "critical", isPremium: false,
 },
 {
 id: "6", category: "Improvements", title: "Landlord Claims Ownership of Equipment",
 description: "Leases that define washers, dryers, and vending machines as 'fixtures' give the landlord ownership of your equipment at lease end — potentially $200,000+ in assets.",
 negotiationTip: "Add a rider clearly defining all laundry equipment as 'trade fixtures' that remain tenant property. List equipment by serial number as an exhibit. Confirm removal rights with no restoration obligation.",
 severity: "critical", isPremium: false,
 },
 {
 id: "7", category: "Renewal Options", title: "Renewal at 'Fair Market Value'",
 description: "'Fair market value' renewal options allow the landlord to reset your rent to current market rates — potentially doubling it. If you've built a thriving business, your location has become more valuable, and you pay the price.",
 negotiationTip: "Replace 'fair market value' with a fixed percentage increase (e.g., prior rent × 1.10). If you must accept FMV, negotiate an arbitration process with industry-specific appraisers and a cap of 15%.",
 severity: "critical", isPremium: false,
 },

 // PREMIUM — 45+ Alerts
 {
 id: "8", category: "Insurance", title: "Excessive Insurance Minimums",
 description: "Some leases require $5M–$10M in general liability coverage. Standard laundromat coverage is $1M–$2M. The premium difference can be $3,000–$8,000/year in unnecessary insurance costs.",
 negotiationTip: "Negotiate liability coverage to $2M aggregate / $1M per occurrence. Get competing quotes before signing to know the true cost impact.", severity: "high", isPremium: true,
 },
 {
 id: "9", category: "Operating Hours", title: "Hours Restriction Clause",
 description: "Some leases restrict operating to shopping center hours (e.g., 8am–10pm). 24-hour laundromats generate 20–35% of revenue during off-hours. This clause alone can cost $40,000–$80,000/year in lost revenue.",
 negotiationTip: "Negotiate 24-hour operating rights explicitly in the lease. If the landlord insists on restrictions, tie them only to security concerns and ensure 24-hour access for maintenance.", severity: "critical", isPremium: true,
 },
 {
 id: "10", category: "Rent & CAM", title: "Percentage Rent Clause",
 description: "Percentage rent clauses require you to pay additional rent (typically 5–8%) on gross sales above a 'natural breakpoint.' As your business grows, you pay more rent for your own success.",
 negotiationTip: "Negotiate out percentage rent entirely. If unavoidable, ensure the breakpoint is set above your highest realistic projection and that it phases out after year 3.", severity: "high", isPremium: true,
 },
 {
 id: "11", category: "Maintenance", title: "HVAC Replacement Responsibility",
 description: "HVAC units cost $8,000–$25,000 to replace. Leases that make tenants responsible for HVAC capital replacement — not just maintenance — create massive unexpected expenses in older buildings.",
 negotiationTip: "Limit tenant responsibility to maintenance and repairs under $1,500/unit. Landlord assumes responsibility for replacement after age 7 or cost over $2,500. Get HVAC age/condition before signing.", severity: "high", isPremium: true,
 },
 {
 id: "12", category: "Signage", title: "Signage Rights Not Guaranteed",
 description: "Without explicit signage rights, the landlord can approve or deny your signage, restrict size, location, and lighting — severely limiting customer-facing visibility for your business.",
 negotiationTip: "Negotiate specific signage rights as a lease exhibit: dimensions, lighting type, placement location, pylon inclusion. Include a right to maintain existing signage through the lease term.", severity: "medium", isPremium: true,
 },
 {
 id: "13", category: "Plumbing & Drainage", title: "Inadequate Drain Capacity Not Disclosed",
 description: "Commercial laundromats discharge 2,000–8,000+ gallons per day. If existing drain lines can't handle capacity, you face a $10,000–$75,000 plumbing upgrade before you can operate at full capacity.",
 negotiationTip: "Get a plumbing capacity assessment as a due diligence condition. If upgrade required, negotiate a tenant improvement allowance or landlord completion of upgrades before lease commencement.", severity: "critical", isPremium: true,
 },
 {
 id: "14", category: "Plumbing & Drainage", title: "Sewer Tap Fees Not Addressed",
 description: "Adding new drain connections or upgrading sewer capacity can trigger municipal sewer tap fees of $5,000–$50,000+ depending on the city. Leases often leave this cost ambiguous.",
 negotiationTip: "Clarify in the lease who is responsible for all sewer tap, capacity, and connection fees. Obtain a municipal estimate before signing and adjust purchase price accordingly.", severity: "high", isPremium: true,
 },
 {
 id: "15", category: "Electrical", title: "Insufficient Electrical Capacity",
 description: "A 50-machine laundromat needs 400–800 amps of three-phase power. If the existing service is 200 amps single-phase, you're looking at a $15,000–$60,000 electrical upgrade — often at tenant expense.",
 negotiationTip: "Get a licensed electrician to assess capacity before lease signing. Require landlord to deliver space with minimum electrical specification for your machine count. Put the spec in the lease.", severity: "critical", isPremium: true,
 },
 {
 id: "16", category: "Electrical", title: "Gas Line Inadequacy",
 description: "High-efficiency commercial dryers require substantial gas capacity. An undersized gas main or meter forces you into all-electric operation or costly gas upgrades — sometimes impossible in the landlord's building.",
 negotiationTip: "Specify minimum BTU delivery requirement in lease. Test gas pressure before executing. If expansion required, make it a landlord TI obligation or a condition precedent to lease effectiveness.", severity: "critical", isPremium: true,
 },
 {
 id: "17", category: "Parking", title: "Shared Parking Reduction Rights",
 description: "Landlords can grant new tenants parking rights, reducing your available parking. For attended laundromats, losing 20–30% of parking can directly reduce revenue by cutting customer capacity.",
 negotiationTip: "Negotiate a minimum dedicated parking ratio (1 space per 200 sq ft of laundromat space) that cannot be reduced. Define exclusive laundromat parking zones in a recorded parking exhibit.", severity: "high", isPremium: true,
 },
 {
 id: "18", category: "Parking", title: "No Loading Zone Rights",
 description: "WDF and commercial laundry operators need regular delivery vehicle access. Without guaranteed loading zone rights, your route drivers compete with other tenants for limited spots — creating operational chaos.",
 negotiationTip: "Negotiate a dedicated loading zone with 24/7 access rights. Include GPS coordinates or a site map exhibit. Ensure no other tenant can use it during your operating hours.", severity: "medium", isPremium: true,
 },
 {
 id: "19", category: "Environmental", title: "Hazardous Materials Liability",
 description: "If a previous tenant used chemicals on the property (dry cleaner, auto shop, gas station), you could inherit environmental remediation liability. Laundromats operating on contaminated sites have faced six-figure cleanup costs.",
 negotiationTip: "Require a Phase I Environmental Site Assessment before lease signing. Include a lease provision that landlord is solely responsible for pre-existing contamination. Do not waive environmental indemnification.", severity: "critical", isPremium: true,
 },
 {
 id: "20", category: "Environmental", title: "Drain Backflow Liability",
 description: "Some municipalities hold the property operator responsible for chemical discharge into storm drains. Detergent runoff during a flood or drain overflow can result in municipal fines of $1,000–$100,000.",
 negotiationTip: "Install backflow prevention as a standard operating measure. Ensure your lease limits liability for unforeseeable municipal sewer failures. Obtain environmental liability insurance.", severity: "medium", isPremium: true,
 },
 {
 id: "21", category: "Rent & CAM", title: "Real Estate Tax Passthrough Without Cap",
 description: "In triple-net (NNN) leases, property tax increases are passed directly to tenants. In rapidly appreciating markets, this can add $5,000–$20,000/year to your occupancy cost with no warning.",
 negotiationTip: "Cap tax passthrough increases at 5% annually. Exclude supplemental tax assessments triggered by the landlord's sale of the property. Require 60-day notice of any tax assessment appeals.", severity: "high", isPremium: true,
 },
 {
 id: "22", category: "Rent & CAM", title: "Landlord's Management Fee in CAM",
 description: "Landlords often include a 10–15% 'management fee' on top of all CAM charges as their compensation for administering the property. This is a profit center, not a real cost.",
 negotiationTip: "Cap management fees at 5% of actual controllable CAM expenses. Exclude non-controllable expenses (taxes, insurance) from the management fee base entirely.", severity: "medium", isPremium: true,
 },
 {
 id: "23", category: "Term & Renewal", title: "Demolition / Redevelopment Clause",
 description: "Some leases include a landlord right to terminate with 180 days' notice for redevelopment. If your landlord sells to a developer, you can lose a profitable laundromat with no compensation.",
 negotiationTip: "Remove demolition clauses or require a minimum 3-year notice period plus substantial relocation compensation (1 year's rent minimum). Negotiate termination penalties payable to tenant.", severity: "critical", isPremium: true,
 },
 {
 id: "24", category: "Term & Renewal", title: "Co-Tenancy Clause (Missing or Adverse)",
 description: "If an anchor tenant leaves (major grocery store, Walmart, etc.), your foot traffic can drop 30–60%. Without a co-tenancy clause, you're stuck paying full rent even as the center empties.",
 negotiationTip: "Negotiate a co-tenancy clause: if anchor tenant vacates and is not replaced within 90 days, you have the right to reduce rent by 25–40% or terminate with 60-day notice.", severity: "high", isPremium: true,
 },
 {
 id: "25", category: "Term & Renewal", title: "First Right of Refusal Not Included",
 description: "Without a right of first refusal or first offer to purchase, your landlord can sell the building to anyone — including someone who wants to convert your laundromat space to another use.",
 negotiationTip: "Negotiate a right of first offer (landlord must present terms to you before marketing) or first refusal (match any bona fide offer). These are critical for long-term operators.", severity: "medium", isPremium: true,
 },
 {
 id: "26", category: "Assignment Rights", title: "Sublease Prohibition",
 description: "If the lease prohibits subleasing, you cannot lease a portion of your space to another business (coin-op phone charging, vending partner, alterations shop). This eliminates a significant ancillary revenue stream.",
 negotiationTip: "Negotiate the right to sublease up to 25% of your leased area for complementary services (vending, alterations, cell phone repair) without landlord approval.", severity: "medium", isPremium: true,
 },
 {
 id: "27", category: "Assignment Rights", title: "Assignment Fee Not Capped",
 description: "When selling your laundromat, landlords can charge assignment fees of $5,000–$25,000+ for the right to transfer the lease. This comes directly off your sale proceeds.",
 negotiationTip: "Cap assignment fees at $1,500 or 0.5% of assignment consideration, whichever is lower. Require that the fee be the sole consideration for consent — no other conditions.", severity: "high", isPremium: true,
 },
 {
 id: "28", category: "Improvements", title: "Restoration Obligation at Lease End",
 description: "If you're required to restore the space to original condition, removing laundromat-specific plumbing, electrical, and flooring can cost $15,000–$50,000 at lease end.",
 negotiationTip: "Negotiate a complete restoration waiver for all laundry-specific improvements. The enhanced infrastructure (drains, electrical) typically increases property value — use this as leverage.", severity: "high", isPremium: true,
 },
 {
 id: "29", category: "Improvements", title: "No Tenant Improvement Allowance for New Operators",
 description: "Landlords in laundromat-ready spaces sometimes refuse TI allowances, leaving new operators to fund $50,000–$300,000 in buildout costs entirely from pocket or financing.",
 negotiationTip: "For a 10-year lease on a buildout space, push for $15–$40 per square foot in TI allowance. If cash TI is refused, negotiate free rent periods of 2–6 months to offset.", severity: "medium", isPremium: true,
 },
 {
 id: "30", category: "Improvements", title: "Landlord Approval Bottleneck for Modifications",
 description: "Requiring landlord written approval for all modifications — including equipment upgrades, POS installation, camera systems, or new plumbing connections — can delay critical upgrades by weeks or months.",
 negotiationTip: "Negotiate blanket approval for improvements under $5,000 that don't affect the structural integrity. Get advance written consent for specific planned upgrades during lease execution.", severity: "medium", isPremium: true,
 },
 {
 id: "31", category: "Security", title: "No Camera/Surveillance Rights",
 description: "Some leases prohibit or restrict exterior camera installation, which is critical for theft prevention, liability protection, and operational safety in laundromats that operate 24 hours.",
 negotiationTip: "Negotiate explicit rights to install and operate exterior and interior surveillance cameras, lighting upgrades, and security systems. Ensure landlord cannot require camera access.", severity: "medium", isPremium: true,
 },
 {
 id: "32", category: "Security", title: "ATM Placement Not Permitted",
 description: "An ATM generates $300–$800/month in passive income for laundromat operators. If the lease prohibits ATM placement, you lose this revenue stream entirely.",
 negotiationTip: "Secure explicit written rights to operate one ATM within the leased premises. Specify that ATM income belongs solely to the tenant. Include in the permitted use clause.", severity: "medium", isPremium: true,
 },
 {
 id: "33", category: "Utilities", title: "Water Rate Risk in Municipal Drought Zones",
 description: "Laundromats in drought-prone areas face municipal water surcharges of 20–100% during drought conditions. Some leases pass these surcharges directly through without limit.",
 negotiationTip: "Add a water surcharge cap: if municipal water rates increase by more than 15% due to drought surcharges, you have the right to pass 50% of the overage to landlord via reduced rent.", severity: "medium", isPremium: true,
 },
 {
 id: "34", category: "Utilities", title: "Internet Access Not Guaranteed",
 description: "Modern laundromats need fiber internet for card payment systems, IoT machine monitoring, customer Wi-Fi, and camera systems. If your space has no fiber and no landlord cooperation, you're stuck with slow connections.",
 negotiationTip: "Require landlord to grant easements for fiber installation and conduit access. Negotiate the right to bring your own ISP into the building. Critical for card-only operations.", severity: "medium", isPremium: true,
 },
 {
 id: "35", category: "Competition", title: "Laundromat Added to Landlord's Other Properties",
 description: "Your exclusivity clause only covers your specific shopping center. If the same landlord owns a strip mall 0.3 miles away, they can open a competing laundromat there.",
 negotiationTip: "Expand exclusivity to all properties owned or controlled by the same landlord entity within a 1-mile radius. Define 'landlord entity' broadly to include affiliates and related parties.", severity: "high", isPremium: true,
 },
 {
 id: "36", category: "Competition", title: "Vending / Ancillary Services Not Protected",
 description: "Without specific protections, your landlord can allow other tenants to install laundry-product vending machines, sell laundry supplies, or offer drop-off laundry services — eating directly into your revenue.",
 negotiationTip: "Extend your exclusivity to cover laundry products sold within the shopping center. Include detergent, dryer sheets, bleach, and laundry bags in your exclusive use protection.", severity: "medium", isPremium: true,
 },
 {
 id: "37", category: "Lease Structure", title: "Rent Abatement for Casualty Not Included",
 description: "If a fire, flood, or major mechanical failure forces you to close for 2–4 weeks, you may still owe full rent. Without a casualty-rent abatement clause, your fixed costs continue even with zero revenue.",
 negotiationTip: "Negotiate full rent abatement for any closure period exceeding 5 consecutive days due to casualty, structural failure, or landlord-controlled utility outage. Include business interruption protections.", severity: "high", isPremium: true,
 },
 {
 id: "38", category: "Lease Structure", title: "Force Majeure Excludes Rent Abatement",
 description: "Many leases define force majeure as suspending landlord's obligations but explicitly state that tenant's rent obligations continue. COVID-19 exposed this — operators paid full rent while closed by government order.",
 negotiationTip: "Negotiate symmetric force majeure treatment: if government orders force your closure, rent is proportionally abated. Define 'government-ordered closure' broadly to include capacity restrictions.", severity: "high", isPremium: true,
 },
 {
 id: "39", category: "Lease Structure", title: "Confession of Judgment Clause",
 description: "Confession of judgment clauses (illegal in many states but present in lease boilerplate) allow landlords to obtain a court judgment against you without notice or hearing. They can freeze your bank accounts instantly.",
 negotiationTip: "Remove confession of judgment clauses entirely. This is non-negotiable — it removes due process rights. If the landlord refuses to remove it, walk away from the deal.", severity: "critical", isPremium: true,
 },
 {
 id: "40", category: "Lease Structure", title: "No Cure Period Before Eviction",
 description: "Some leases allow landlord to file for eviction after just 3 days of non-payment, with no cure period for operational issues. Equipment failure or delayed deposits can trigger this accidentally.",
 negotiationTip: "Negotiate a minimum 10-day cure period for monetary defaults and 30 days for non-monetary defaults. First-time violations should carry written notice before any default action.", severity: "critical", isPremium: true,
 },
 {
 id: "41", category: "Lease Structure", title: "Relocation Clause",
 description: "Some commercial leases include a landlord right to relocate your business to a different suite in the center. A different location could have worse traffic, less parking, or be less visible to customers.",
 negotiationTip: "Remove relocation clauses entirely. If landlord insists, require: (1) comparable or better space, (2) landlord pays all relocation costs, (3) 180-day minimum notice, (4) no rent increase.", severity: "high", isPremium: true,
 },
 {
 id: "42", category: "Lease Structure", title: "Landlord Access Without Notice",
 description: "Overly broad landlord access rights allow entry with no advance notice. This can disrupt attended operations, violate customer privacy, or interfere with sensitive equipment during repairs.",
 negotiationTip: "Negotiate minimum 48-hour advance notice for non-emergency access. Define 'emergency' narrowly (fire, flood, immediate safety risk). Require landlord to coordinate with your manager.", severity: "medium", isPremium: true,
 },
 {
 id: "43", category: "Maintenance", title: "Roof Repair Responsibility Ambiguity",
 description: "Roof leaks that damage laundry equipment, ruin customer belongings, or force temporary closure are a real risk. Who is responsible — and how quickly — is critical. Ambiguous leases lead to costly disputes.",
 negotiationTip: "Define roof repair responsibility with a clear timeline: landlord must repair any leak affecting the laundromat within 48 hours of written notice or tenant can withhold rent for costs of self-repair.", severity: "high", isPremium: true,
 },
 {
 id: "44", category: "Maintenance", title: "Structural Maintenance Not Defined",
 description: "Structural repairs (foundation cracks, load-bearing walls, building envelope) can cost $50,000–$500,000. Many leases leave responsibility ambiguous or require tenants to share the cost.",
 negotiationTip: "Landlord is solely responsible for structural maintenance and repair of the building envelope, foundation, and exterior walls. Tenant responsible only for interior non-structural improvements.", severity: "high", isPremium: true,
 },
 {
 id: "45", category: "Maintenance", title: "Pest Control Responsibility",
 description: "In food-adjacent or older strip malls, pest control is an ongoing cost. Who pays for cockroach, rodent, or termite treatment is often unspecified — leading to arguments that delay treatment and damage equipment.",
 negotiationTip: "Define pest control as a landlord responsibility for structural pests (termites, rodents entering via building). Tenant responsible for interior cleanliness-related pests. Annual building inspection required.", severity: "medium", isPremium: true,
 },
 {
 id: "46", category: "Operating Covenant", title: "Continuous Operations Requirement",
 description: "Some leases require the tenant to operate continuously (no prolonged closures). If you need 2 weeks for a full remodel, major equipment replacement, or owner illness, you could be in technical default.",
 negotiationTip: "Negotiate permitted closure periods: up to 30 consecutive days for renovation, 14 days for emergency repair, 21 days for owner health events — all without triggering default.", severity: "medium", isPremium: true,
 },
 {
 id: "47", category: "Operating Covenant", title: "Minimum Hours Requirement",
 description: "Required operating hours (e.g., 'must be open minimum 60 hours/week') can conflict with staffing challenges, local conditions, or seasonal demand adjustments.",
 negotiationTip: "If minimum hours are required, ensure they are below your planned operating hours. Negotiate a 'grace period' for seasonal adjustments and allow unattended operation to count toward minimum hours.", severity: "medium", isPremium: true,
 },
 {
 id: "48", category: "Financial", title: "Late Fee Structure Excessive",
 description: "Late fees of 10% per month or 'interest at 18% annually' on overdue rent compound quickly if a payment is even slightly delayed. Unexpected equipment failures can cause delayed payments.",
 negotiationTip: "Negotiate late fees capped at 5% of the overdue amount with a 5-day grace period before any late fee applies. Cap ongoing interest at prime rate + 2%. Remove compounding provisions.", severity: "medium", isPremium: true,
 },
 {
 id: "49", category: "Financial", title: "Security Deposit Not Refundable with Interest",
 description: "Security deposits of $10,000–$50,000 held for 5–10 years without interest represent real money. In many states, landlords must hold deposits in escrow and pay interest — but the lease may waive this.",
 negotiationTip: "Require security deposit to be held in an escrow account with interest credited to tenant. Negotiate a letter of credit alternative to avoid tying up large cash deposits.", severity: "medium", isPremium: true,
 },
 {
 id: "50", category: "Financial", title: "Landlord Can Demand Additional Deposit",
 description: "Some leases allow landlords to demand additional security deposit if your business 'appears financially impaired' — giving them discretion to require more cash based on subjective assessment.",
 negotiationTip: "Remove all provisions allowing additional deposit demands. If retained, tie trigger only to objective criteria (30+ days rent in default) with a 60-day cure period before demand is effective.", severity: "high", isPremium: true,
 },
 {
 id: "51", category: "Legal", title: "Attorneys' Fees Provision One-Sided",
 description: "One-sided attorneys' fees provisions require you to pay the landlord's legal fees if they prevail in any dispute — but don't require them to pay yours if you prevail. This chills your ability to enforce the lease.",
 negotiationTip: "Negotiate a mutual attorneys' fees provision or remove it entirely. At minimum, it must be bilateral — the prevailing party in any dispute recovers fees from the losing party.", severity: "high", isPremium: true,
 },
 {
 id: "52", category: "Legal", title: "Mandatory Arbitration in Remote Location",
 description: "Mandatory arbitration clauses requiring disputes to be resolved in a specific city (often where the landlord is headquartered) create travel costs and logistical burdens for operators.",
 negotiationTip: "Require arbitration in the county where the leased premises are located. Alternatively, negotiate opt-out rights for disputes under $50,000 to allow small claims court.", severity: "medium", isPremium: true,
 },
 {
 id: "53", category: "Legal", title: "Waiver of Jury Trial",
 description: "Jury trial waivers in commercial leases prevent you from having a jury of peers decide landlord-tenant disputes. Judges in commercial courts often favor institutional landlords over small business operators.",
 negotiationTip: "Push to remove the jury trial waiver entirely. If the landlord insists, ensure it applies symmetrically and doesn't prevent recovery of damages for landlord's wrongful eviction or interference.", severity: "medium", isPremium: true,
 },
 {
 id: "54", category: "Competition", title: "Anchor Tenant Change of Use",
 description: "If your anchor tenant (grocery, pharmacy) is sold and changes use to a competitor or incompatible business, your foot traffic model collapses. Most leases don't protect against anchor tenant use changes.",
 negotiationTip: "Define protected anchor tenants in a lease exhibit. If anchor tenant changes use to incompatible business, you have the right to reduce rent by 20% and a 6-month termination right.", severity: "medium", isPremium: true,
 },
];

const FREE_ALERTS = ALL_ALERTS.filter(a => !a.isPremium);
const PREMIUM_ALERTS = ALL_ALERTS.filter(a => a.isPremium);

const CATEGORIES = [
 { name: "Rent & CAM", icon: DollarSign, color: "text-red-400" },
 { name: "Personal Guarantee", icon: Shield, color: "text-red-400" },
 { name: "Utilities", icon: Zap, color: "text-blue-400" },
 { name: "Exclusivity", icon: Shield, color: "text-purple-400" },
 { name: "Assignment Rights", icon: FileSignature, color: "text-emerald-400" },
 { name: "Improvements", icon: Wrench, color: "text-[#C8A661]" },
 { name: "Insurance", icon: Scale, color: "text-pink-400" },
 { name: "Plumbing & Drainage", icon: Droplets, color: "text-cyan-400" },
 { name: "Electrical", icon: Zap, color: "text-yellow-400" },
 { name: "Parking", icon: Truck, color: "text-indigo-400" },
 { name: "Environmental", icon: Flame, color: "text-[#C8A661]" },
 { name: "Security", icon: Camera, color: "text-slate-400" },
 { name: "Competition", icon: Building2, color: "text-rose-400" },
 { name: "Lease Structure", icon: FileText, color: "text-violet-400" },
 { name: "Maintenance", icon: Wrench, color: "text-lime-400" },
 { name: "Operating Covenant", icon: Clock, color: "text-sky-400" },
 { name: "Financial", icon: DollarSign, color: "text-teal-400" },
 { name: "Legal", icon: Scale, color: "text-fuchsia-400" },
];

function SeverityBadge({ severity }: { severity: string }) {
 if (severity === "critical") return <span className="px-2 py-0.5 rounded text-xs font-bold bg-red-500/20 text-red-400 border border-red-500/30">CRITICAL</span>;
 if (severity === "high") return <span className="px-2 py-0.5 rounded text-xs font-bold bg-[#C8A661]/50/20 text-[#C8A661] border border-[#C8A661]/30">HIGH</span>;
 return <span className="px-2 py-0.5 rounded text-xs font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">MEDIUM</span>;
}

export default function LeaseChecklist() {
 const { canAccessTier } = useSubscription();
 const { toast } = useToast();
 const [checkedItems, setCheckedItems] = useState<Set<string>>(new Set());
 const [selectedCat, setSelectedCat] = useState<string>("all");
 const [filterSeverity, setFilterSeverity] = useState<string>("all");

 const hasPremiumAccess = canAccessTier("pro");
 const allVisible = hasPremiumAccess ? ALL_ALERTS : FREE_ALERTS;

 useEffect(() => {
 const saved = localStorage.getItem("lease_checklist_v2");
 if (saved) {
 try { setCheckedItems(new Set(JSON.parse(saved))); } catch (_) {}
 }
 }, []);

 const toggleCheck = (id: string) => {
 const next = new Set(checkedItems);
 next.has(id) ? next.delete(id) : next.add(id);
 setCheckedItems(next);
 localStorage.setItem("lease_checklist_v2", JSON.stringify(Array.from(next)));
 };

 const filtered = allVisible.filter(a => {
 const catMatch = selectedCat === "all" || a.category === selectedCat;
 const sevMatch = filterSeverity === "all" || a.severity === filterSeverity;
 return catMatch && sevMatch;
 });

 const progress = allVisible.length > 0 ? (checkedItems.size / allVisible.length) * 100 : 0;
 const criticalCount = ALL_ALERTS.filter(a => a.severity === "critical").length;

 const handleExport = () => {
 if (!hasPremiumAccess) {
 toast({ title: "Pro Required", description: "Upgrade to Pro to export the full checklist.", variant: "destructive" });
 return;
 }
 const text = ALL_ALERTS.map(a =>
 `[${checkedItems.has(a.id) ? "X" : " "}] ${a.title} (${a.severity.toUpperCase()}) — ${a.category}\n ${a.description}\n TIP: ${a.negotiationTip}`
 ).join("\n\n");
 navigator.clipboard.writeText(text);
 toast({ title: "Copied to Clipboard", description: "All 54 alerts exported. Paste into any document." });
 };

 return (
 <>
 <Helmet>
 <title>Lease Red Flag Checklist — 54 Trap Alerts — WashBizHub Template Vault</title>
 <meta name="description" content="54 specific lease trap alerts for laundromat buyers and operators. Covers CAM charges, exclusivity, assignment rights, plumbing, electrical, environmental, and more. $49 one-time." />
 </Helmet>

 <div className="min-h-screen" style={{ background: "linear-gradient(180deg, #09152B 0%, #0f1f3d 100%)" }}>

 {/* Header */}
 <div className="border-b border-white/10" style={{ background: "linear-gradient(135deg, #09152B 0%, #2d1515 100%)" }}>
 <div className="container mx-auto px-4 py-8">
 <Link href="/template-vault">
 <Button variant="ghost" size="sm" className="mb-5 gap-2 text-white/60 hover:text-white">
 <ArrowLeft className="w-4 h-4" /> Back to Template Vault
 </Button>
 </Link>

 <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
 <div className="flex items-start gap-5">
 <div className="p-4 rounded-xl bg-red-500/20 flex-shrink-0">
 <AlertTriangle className="w-8 h-8 text-red-400" />
 </div>
 <div>
 <div className="flex flex-wrap items-center gap-2 mb-2">
 <h1 className="text-3xl font-black text-white" data-testid="text-page-title">
 Lease Red Flag Checklist
 </h1>
 <Badge className="bg-emerald-500 text-white border-0">NEW</Badge>
 <Badge className="bg-[#C8A661] text-[#09152B] font-bold border-0">
 <Star className="w-3 h-3 mr-1" /> BESTSELLER
 </Badge>
 </div>
 <p className="text-white/60 max-w-xl">
 54 specific trap alerts covering every clause that has cost laundromat operators real money.
 Includes negotiation tips for every single item.
 </p>
 <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-white/40">
 <span className="flex items-center gap-1.5"><AlertTriangle className="w-4 h-4 text-red-400" /> {criticalCount} Critical alerts</span>
 <span className="flex items-center gap-1.5"><FileText className="w-4 h-4" /> 28 pages</span>
 <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4" /> 4,521 sold</span>
 </div>
 </div>
 </div>

 <div className="flex-shrink-0 text-center bg-white/5 border border-white/10 rounded-xl p-6">
 <div className="text-white/50 text-sm line-through mb-0.5">$99</div>
 <div className="text-4xl font-black text-white mb-1">$49</div>
 <div className="text-white/50 text-sm mb-4">one-time purchase</div>
 <Link href="/pricing">
 <Button size="sm" className="w-full bg-red-500 text-white font-bold hover:bg-red-600 mb-2">
 Purchase Full Checklist
 </Button>
 </Link>
 <p className="text-white/30 text-xs">7 alerts free — 47 require purchase</p>
 </div>
 </div>

 {/* Progress bar */}
 <div className="mt-8 max-w-md">
 <div className="flex justify-between text-sm mb-2">
 <span className="text-white/50">Your Review Progress</span>
 <span className="text-white font-semibold">{checkedItems.size} / {allVisible.length} Reviewed</span>
 </div>
 <Progress value={progress} className="h-2 bg-white/10 [&>div]:bg-red-500" />
 </div>
 </div>
 </div>

 <div className="container mx-auto px-4 py-8">
 <div className="flex flex-col lg:flex-row gap-8">

 {/* Sidebar */}
 <div className="lg:w-64 flex-shrink-0">
 <div className="sticky top-4 space-y-4">
 {/* Stats */}
 <div className="rounded-xl bg-[#0d1b35] border border-white/10 p-4">
 <div className="text-white/40 text-xs font-semibold uppercase tracking-wider mb-3">Alert Summary</div>
 <div className="space-y-2">
 {[
 { label: "Critical", count: criticalCount, color: "text-red-400 bg-red-500/10 border-red-500/20" },
 { label: "High Risk", count: ALL_ALERTS.filter(a => a.severity === "high").length, color: "text-[#C8A661] bg-[#C8A661]/50/10 border-[#C8A661]/20" },
 { label: "Medium", count: ALL_ALERTS.filter(a => a.severity === "medium").length, color: "text-blue-400 bg-blue-500/10 border-blue-500/20" },
 ].map(s => (
 <div key={s.label} className="flex items-center justify-between">
 <span className="text-white/60 text-sm">{s.label}</span>
 <span className={`text-xs font-bold px-2 py-0.5 rounded border ${s.color}`}>{s.count}</span>
 </div>
 ))}
 <div className="pt-2 border-t border-white/10 flex items-center justify-between">
 <span className="text-white font-bold text-sm">Total</span>
 <span className="text-white font-bold">{ALL_ALERTS.length}</span>
 </div>
 </div>
 </div>

 {/* Severity filter */}
 <div className="rounded-xl bg-[#0d1b35] border border-white/10 p-4">
 <div className="text-white/40 text-xs font-semibold uppercase tracking-wider mb-3">Filter by Severity</div>
 <div className="space-y-1">
 {[{ v: "all", label: "All Severities" }, { v: "critical", label: "Critical" }, { v: "high", label: "High" }, { v: "medium", label: "Medium" }].map(opt => (
 <button key={opt.v} onClick={() => setFilterSeverity(opt.v)}
 className={`w-full text-left text-sm px-3 py-1.5 rounded transition-colors ${filterSeverity === opt.v ? "bg-white/10 text-white" : "text-white/50 hover:text-white hover:bg-white/5"}`}>
 {opt.label}
 </button>
 ))}
 </div>
 </div>

 {/* Categories */}
 <div className="rounded-xl bg-[#0d1b35] border border-white/10 p-4">
 <div className="text-white/40 text-xs font-semibold uppercase tracking-wider mb-3">Categories</div>
 <button onClick={() => setSelectedCat("all")}
 className={`w-full text-left text-sm px-2 py-1 rounded mb-1 transition-colors ${selectedCat === "all" ? "bg-white/10 text-white" : "text-white/50 hover:text-white"}`}>
 All Categories
 </button>
 <div className="space-y-0.5 max-h-60 overflow-y-auto">
 {CATEGORIES.map(cat => {
 const Icon = cat.icon;
 const count = ALL_ALERTS.filter(a => a.category === cat.name).length;
 return (
 <button key={cat.name} onClick={() => setSelectedCat(cat.name)}
 className={`w-full text-left text-xs px-2 py-1.5 rounded flex items-center justify-between transition-colors ${selectedCat === cat.name ? "bg-white/10 text-white" : "text-white/40 hover:text-white/70 hover:bg-white/5"}`}>
 <span className="flex items-center gap-1.5 truncate">
 <Icon className={`w-3 h-3 flex-shrink-0 ${cat.color}`} />
 {cat.name}
 </span>
 <span className="text-white/30 ml-1">{count}</span>
 </button>
 );
 })}
 </div>
 </div>

 {/* Export */}
 <div className="flex flex-col gap-2">
 <Button onClick={handleExport} variant="outline"
 className="gap-2 border-white/20 text-white hover:bg-white/10 w-full" data-testid="button-export">
 <Copy className="w-4 h-4" /> Export All to Clipboard
 </Button>
 <Button onClick={() => window.print()} variant="outline"
 className="gap-2 border-white/20 text-white hover:bg-white/10 w-full" data-testid="button-print">
 <Printer className="w-4 h-4" /> Print Checklist
 </Button>
 </div>
 </div>
 </div>

 {/* Main content */}
 <div className="flex-1 min-w-0 space-y-8">

 {/* Free Section */}
 <div>
 <div className="flex items-center justify-between mb-4">
 <h2 className="text-white font-bold text-lg flex items-center gap-2">
 <CheckCircle className="w-5 h-5 text-emerald-400" />
 Free Preview — 7 Critical Alerts
 </h2>
 <span className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded">
 Free Access
 </span>
 </div>

 <Accordion type="multiple" className="space-y-2">
 {(selectedCat === "all" ? FREE_ALERTS : FREE_ALERTS.filter(a => a.category === selectedCat))
 .filter(a => filterSeverity === "all" || a.severity === filterSeverity)
 .map(alert => (
 <AccordionItem key={alert.id} value={alert.id}
 className="rounded-xl border border-white/10 bg-[#0d1b35] overflow-hidden px-0 data-[state=open]:border-red-500/30">
 <AccordionTrigger className="hover:no-underline px-5 py-4" data-testid={`button-alert-${alert.id}`}>
 <div className="flex items-center gap-3 text-left w-full mr-3">
 <Checkbox
 checked={checkedItems.has(alert.id)}
 onCheckedChange={() => toggleCheck(alert.id)}
 onClick={e => e.stopPropagation()}
 className="border-white/30 data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500 flex-shrink-0"
 data-testid={`checkbox-alert-${alert.id}`}
 />
 <div className="flex-1 min-w-0">
 <div className="flex flex-wrap items-center gap-2 mb-0.5">
 <span className="font-bold text-white">{alert.title}</span>
 <SeverityBadge severity={alert.severity} />
 </div>
 <span className="text-xs text-white/40">{alert.category}</span>
 </div>
 </div>
 </AccordionTrigger>
 <AccordionContent className="px-5 pb-5">
 <div className="pl-7 space-y-3">
 <p className="text-white/70 text-sm leading-relaxed">{alert.description}</p>
 <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3">
 <div className="text-emerald-400 text-xs font-bold mb-1">NEGOTIATION TIP</div>
 <p className="text-emerald-300/80 text-sm leading-relaxed">{alert.negotiationTip}</p>
 </div>
 </div>
 </AccordionContent>
 </AccordionItem>
 ))}
 </Accordion>
 </div>

 {/* Premium Section */}
 <div>
 <div className="flex items-center justify-between mb-4">
 <h2 className="text-white font-bold text-lg flex items-center gap-2">
 <Crown className="w-5 h-5 text-[#C8A661]" />
 Complete Checklist — 47 More Alerts
 </h2>
 <span className="text-xs text-[#C8A661] bg-[#C8A661]/10 border border-[#C8A661]/30 px-2 py-1 rounded">
 $49 Purchase
 </span>
 </div>

 {hasPremiumAccess ? (
 <Accordion type="multiple" className="space-y-2">
 {(selectedCat === "all" ? PREMIUM_ALERTS : PREMIUM_ALERTS.filter(a => a.category === selectedCat))
 .filter(a => filterSeverity === "all" || a.severity === filterSeverity)
 .map(alert => (
 <AccordionItem key={alert.id} value={alert.id}
 className="rounded-xl border border-white/10 bg-[#0d1b35] overflow-hidden px-0 data-[state=open]:border-[#C8A661]/30">
 <AccordionTrigger className="hover:no-underline px-5 py-4">
 <div className="flex items-center gap-3 text-left w-full mr-3">
 <Checkbox
 checked={checkedItems.has(alert.id)}
 onCheckedChange={() => toggleCheck(alert.id)}
 onClick={e => e.stopPropagation()}
 className="border-white/30 data-[state=checked]:bg-[#C8A661] data-[state=checked]:border-[#C8A661] flex-shrink-0"
 />
 <div className="flex-1 min-w-0">
 <div className="flex flex-wrap items-center gap-2 mb-0.5">
 <span className="font-bold text-white">{alert.title}</span>
 <SeverityBadge severity={alert.severity} />
 </div>
 <span className="text-xs text-white/40">{alert.category}</span>
 </div>
 </div>
 </AccordionTrigger>
 <AccordionContent className="px-5 pb-5">
 <div className="pl-7 space-y-3">
 <p className="text-white/70 text-sm leading-relaxed">{alert.description}</p>
 <div className="rounded-lg bg-[#C8A661]/10 border border-[#C8A661]/20 p-3">
 <div className="text-[#C8A661] text-xs font-bold mb-1">NEGOTIATION TIP</div>
 <p className="text-[#C8A661]/80 text-sm leading-relaxed">{alert.negotiationTip}</p>
 </div>
 </div>
 </AccordionContent>
 </AccordionItem>
 ))}
 </Accordion>
 ) : (
 <div className="rounded-xl border border-[#C8A661]/30 overflow-hidden">
 {/* Blurred preview */}
 <div className="relative">
 <div className="space-y-2 p-4 blur-sm pointer-events-none select-none" aria-hidden>
 {PREMIUM_ALERTS.slice(0, 4).map(a => (
 <div key={a.id} className="rounded-xl border border-white/10 bg-[#0d1b35] px-5 py-4">
 <div className="flex items-center gap-3">
 <div className="w-4 h-4 rounded bg-white/10" />
 <div>
 <div className="font-bold text-white text-sm">{a.title}</div>
 <div className="text-white/40 text-xs mt-0.5">{a.category}</div>
 </div>
 </div>
 </div>
 ))}
 </div>
 <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#09152B]/80 p-8 text-center">
 <div className="p-4 rounded-full bg-[#C8A661]/10 mb-4">
 <Lock className="w-8 h-8 text-[#C8A661]" />
 </div>
 <h3 className="text-white font-black text-2xl mb-2">47 More Trap Alerts</h3>
 <p className="text-white/60 text-sm max-w-sm mb-6 leading-relaxed">
 Including Plumbing & Drainage, Electrical capacity, Environmental liability,
 Demolition clauses, Co-tenancy, Force majeure, Confession of judgment, and 40 more.
 </p>
 <div className="flex flex-wrap justify-center gap-2 mb-6 text-xs text-white/50">
 {["Plumbing", "Electrical", "Environmental", "Demolition", "Co-Tenancy", "Force Majeure", "Legal", "Operating Covenant"].map(t => (
 <span key={t} className="bg-white/10 px-2 py-1 rounded">{t}</span>
 ))}
 </div>
 <Link href="/pricing">
 <Button size="lg" className="bg-[#C8A661] text-[#09152B] font-black text-lg px-10 hover:bg-[#C8A661]/90 gap-2">
 Purchase Full Checklist — $49
 <ChevronRight className="w-5 h-5" />
 </Button>
 </Link>
 <p className="text-white/30 text-xs mt-3">30-day money-back guarantee · Instant access</p>
 </div>
 </div>
 </div>
 )}
 </div>

 {/* Larry's Quote */}
 <div className="rounded-xl border border-white/10 bg-[#0d1b35] p-6 md:p-8">
 <blockquote className="text-xl italic text-white/80 leading-relaxed mb-4">
 "In 50 years, I've seen more deals killed by lease clauses than by bad locations.
 Every operator I know who lost money on a laundromat — it started with a lease they didn't read carefully enough."
 </blockquote>
 <div className="flex items-center gap-3">
 <div className="w-10 h-10 rounded-full bg-[#C8A661]/20 flex items-center justify-center">
 <span className="text-[#C8A661] font-black text-sm">LL</span>
 </div>
 <div>
 <div className="text-white font-bold">Larry Larsen</div>
 <div className="text-white/50 text-sm">50+ years · The Laundromat Whisperer</div>
 </div>
 </div>
 </div>
 </div>
 </div>
 </div>
 </div>
 </>
 );
}
