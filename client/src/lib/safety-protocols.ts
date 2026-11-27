export interface SafetyStep {
  id: string;
  text: string;
  critical: boolean;
}

export interface SafetyProtocol {
  id: string;
  category: string;
  title: string;
  machineTypes: string[];
  repairCategories: string[];
  steps: SafetyStep[];
}

export const safetyProtocols: SafetyProtocol[] = [
  {
    id: "gas-dryer",
    category: "gas",
    title: "Gas Dryer Safety Protocol",
    machineTypes: ["dryer"],
    repairCategories: ["gas", "heating", "ignition", "burner", "flame", "thermostat", "gas valve", "overheating"],
    steps: [
      { id: "gas-1", text: "Shut off gas supply at the shutoff valve behind the dryer", critical: true },
      { id: "gas-2", text: "Ventilate the area — open doors and windows before starting work", critical: true },
      { id: "gas-3", text: "Check for gas odor — if detected, evacuate immediately and call the gas company", critical: true },
      { id: "gas-4", text: "Verify CO detector is present and functioning in the work area", critical: false },
      { id: "gas-5", text: "Use a gas leak detector solution on all gas fittings before and after repair", critical: true },
      { id: "gas-6", text: "Never use open flames or sparking tools near gas connections", critical: true },
    ],
  },
  {
    id: "electric-dryer",
    category: "electrical",
    title: "Electric Dryer Safety Protocol",
    machineTypes: ["dryer"],
    repairCategories: ["electrical", "heating", "motor", "control board", "thermostat", "wiring", "element", "overheating", "breaker"],
    steps: [
      { id: "elec-d-1", text: "Disconnect power at the breaker panel — turn off the dedicated 240V breaker", critical: true },
      { id: "elec-d-2", text: "Test with a multimeter to verify zero voltage at the terminal block", critical: true },
      { id: "elec-d-3", text: "Capacitor discharge warning — wait at least 5 minutes after disconnecting power before touching capacitors", critical: true },
      { id: "elec-d-4", text: "Use insulated tools rated for electrical work", critical: false },
      { id: "elec-d-5", text: "Never bypass safety switches or thermostats", critical: true },
      { id: "elec-d-6", text: "Ensure proper grounding before restoring power", critical: true },
    ],
  },
  {
    id: "electric-washer",
    category: "electrical",
    title: "Electric Washer Safety Protocol",
    machineTypes: ["washer"],
    repairCategories: ["electrical", "motor", "control board", "pump", "valve", "wiring", "drain", "breaker"],
    steps: [
      { id: "elec-w-1", text: "Disconnect power at the breaker panel or unplug the unit", critical: true },
      { id: "elec-w-2", text: "Shut off both hot and cold water supply valves", critical: true },
      { id: "elec-w-3", text: "Release pressure from hoses — place towels below connections before disconnecting", critical: false },
      { id: "elec-w-4", text: "Test with multimeter to verify zero voltage", critical: true },
      { id: "elec-w-5", text: "Be aware of residual water in drum and hoses — have a bucket and towels ready", critical: false },
      { id: "elec-w-6", text: "Use insulated tools rated for electrical work", critical: false },
    ],
  },
  {
    id: "gas-washer",
    category: "gas",
    title: "Gas-Heated Washer Safety Protocol",
    machineTypes: ["washer"],
    repairCategories: ["gas", "heating", "gas valve"],
    steps: [
      { id: "gas-w-1", text: "Disconnect power at the breaker panel or unplug the unit", critical: true },
      { id: "gas-w-2", text: "Shut off gas supply at the shutoff valve", critical: true },
      { id: "gas-w-3", text: "Shut off both hot and cold water supply valves", critical: true },
      { id: "gas-w-4", text: "Ventilate the area — open doors and windows", critical: true },
      { id: "gas-w-5", text: "Check for gas odor before starting work", critical: true },
      { id: "gas-w-6", text: "Release pressure from hoses before disconnecting", critical: false },
      { id: "gas-w-7", text: "Test with multimeter to verify zero voltage", critical: true },
    ],
  },
  {
    id: "general-ppe",
    category: "ppe",
    title: "Personal Protective Equipment (PPE)",
    machineTypes: ["washer", "dryer", "combo", "folder", "press"],
    repairCategories: ["all"],
    steps: [
      { id: "ppe-1", text: "Wear ANSI-rated safety glasses or goggles", critical: false },
      { id: "ppe-2", text: "Wear cut-resistant work gloves appropriate for the task", critical: false },
      { id: "ppe-3", text: "Wear steel-toe boots — heavy components may shift during repair", critical: false },
      { id: "ppe-4", text: "Use a back brace when lifting heavy components (motors, drums, etc.)", critical: false },
      { id: "ppe-5", text: "Remove jewelry, watches, and loose clothing before working on equipment", critical: true },
    ],
  },
  {
    id: "lockout-tagout",
    category: "electrical",
    title: "Lockout/Tagout (LOTO) Procedure",
    machineTypes: ["washer", "dryer", "combo", "folder", "press"],
    repairCategories: ["electrical", "motor", "control board", "wiring", "breaker"],
    steps: [
      { id: "loto-1", text: "Notify all affected personnel that lockout/tagout is being applied", critical: true },
      { id: "loto-2", text: "Shut down the equipment using normal operating controls", critical: true },
      { id: "loto-3", text: "Isolate all energy sources (electrical, gas, water, pneumatic)", critical: true },
      { id: "loto-4", text: "Apply lockout device and personal lock to each energy isolation point", critical: true },
      { id: "loto-5", text: "Attach a tag identifying who applied the lock, date, and reason", critical: true },
      { id: "loto-6", text: "Verify zero energy state — attempt to start the machine to confirm lockout", critical: true },
      { id: "loto-7", text: "Test all circuits with a multimeter to confirm zero voltage", critical: true },
    ],
  },
  {
    id: "plumbing",
    category: "plumbing",
    title: "Plumbing Safety Protocol",
    machineTypes: ["washer", "combo"],
    repairCategories: ["plumbing", "drain", "pump", "valve", "hose", "inlet", "leak", "water"],
    steps: [
      { id: "plumb-1", text: "Shut off water supply valves (both hot and cold)", critical: true },
      { id: "plumb-2", text: "Have towels and a bucket ready to catch residual water", critical: false },
      { id: "plumb-3", text: "Check water temperature before disconnecting hoses — hot water can cause burns", critical: true },
      { id: "plumb-4", text: "Release pressure by running a short cycle before disconnecting lines", critical: false },
      { id: "plumb-5", text: "Use proper pipe wrench and thread seal tape for reconnections", critical: false },
      { id: "plumb-6", text: "Check for leaks after reassembly before restoring full water pressure", critical: true },
    ],
  },
];

export type RepairCategory = "electrical" | "gas" | "plumbing" | "mechanical" | "general";

export function getApplicableProtocols(
  machineType?: string,
  repairDescription?: string,
  errorCode?: string
): SafetyProtocol[] {
  const normalizedType = (machineType || "").toLowerCase();
  const normalizedDesc = (repairDescription || "").toLowerCase() + " " + (errorCode || "").toLowerCase();

  const keywords = normalizedDesc.split(/\s+/);

  return safetyProtocols.filter((protocol) => {
    const machineMatch =
      protocol.machineTypes.includes(normalizedType) ||
      protocol.repairCategories.includes("all");

    if (!machineMatch) return false;

    if (protocol.repairCategories.includes("all")) return true;

    return protocol.repairCategories.some((cat) =>
      keywords.some((kw) => kw.includes(cat) || cat.includes(kw))
    );
  });
}

export function detectRepairCategories(description: string): RepairCategory[] {
  const desc = description.toLowerCase();
  const categories: RepairCategory[] = [];

  const electricalKeywords = ["electrical", "power", "breaker", "voltage", "wire", "wiring", "motor", "control board", "capacitor", "fuse", "circuit", "element", "heating element", "thermostat"];
  const gasKeywords = ["gas", "ignition", "burner", "flame", "pilot", "gas valve", "natural gas", "propane", "co detector"];
  const plumbingKeywords = ["water", "drain", "pump", "valve", "hose", "leak", "inlet", "plumbing", "pipe", "flood", "overflow"];
  const mechanicalKeywords = ["bearing", "belt", "drum", "spider", "shock", "spring", "seal", "door latch", "coin", "mechanism"];

  if (electricalKeywords.some((kw) => desc.includes(kw))) categories.push("electrical");
  if (gasKeywords.some((kw) => desc.includes(kw))) categories.push("gas");
  if (plumbingKeywords.some((kw) => desc.includes(kw))) categories.push("plumbing");
  if (mechanicalKeywords.some((kw) => desc.includes(kw))) categories.push("mechanical");

  if (categories.length === 0) categories.push("general");

  return categories;
}

export function hasHighRiskWork(description: string, machineType?: string): boolean {
  const desc = description.toLowerCase();
  const type = (machineType || "").toLowerCase();

  const highRiskTerms = [
    "electrical", "power", "breaker", "voltage", "wire", "motor", "control board",
    "gas", "ignition", "burner", "flame", "heating", "element", "thermostat",
    "drain", "pump", "valve", "hose", "leak", "water", "plumbing",
    "capacitor", "fuse", "circuit"
  ];

  if (type === "dryer") return true;

  return highRiskTerms.some((term) => desc.includes(term));
}
