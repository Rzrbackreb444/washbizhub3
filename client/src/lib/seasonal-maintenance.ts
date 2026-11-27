export type MaintenanceTask = {
  id: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  machineTypes: string[];
  partsNeeded?: string[];
  priority: "high" | "medium" | "low";
};

export type SeasonData = {
  season: string;
  months: number[];
  icon: string;
  tasks: MaintenanceTask[];
};

export const seasons: SeasonData[] = [
  {
    season: "Winter",
    months: [12, 1, 2],
    icon: "Snowflake",
    tasks: [
      {
        id: "w1",
        title: "Inspect Heating Elements",
        description: "Check all dryer heating elements for wear, corrosion, or damage. Measure resistance with a multimeter to verify they are within spec. Replace any elements showing signs of degradation before peak winter demand.",
        estimatedMinutes: 45,
        machineTypes: ["dryer", "stack_dryer"],
        partsNeeded: ["Heating Elements"],
        priority: "high",
      },
      {
        id: "w2",
        title: "Gas Line Inspection & Leak Test",
        description: "Perform a thorough gas line inspection on all gas-fired dryers. Use a gas leak detector or soap solution on all fittings and connections. Verify pilot ignition systems and flame sensors are functioning properly.",
        estimatedMinutes: 60,
        machineTypes: ["dryer", "stack_dryer"],
        partsNeeded: ["Gas Line Fittings"],
        priority: "high",
      },
      {
        id: "w3",
        title: "Door Seal Replacement Check",
        description: "Inspect all washer and dryer door seals/gaskets for cracks, mold, or deterioration. Cold weather causes rubber to harden and crack. Replace any compromised seals to prevent leaks and maintain efficiency.",
        estimatedMinutes: 30,
        machineTypes: ["washer", "dryer", "stack_dryer", "combo"],
        partsNeeded: ["Door Seals"],
        priority: "medium",
      },
      {
        id: "w4",
        title: "Anti-Freeze Protection for Water Lines",
        description: "Insulate exposed water supply lines in unheated areas. Check water heater temperature settings and ensure mixing valves are operating correctly. Verify heat trace systems on exterior pipes if applicable.",
        estimatedMinutes: 40,
        machineTypes: ["washer", "combo"],
        priority: "high",
      },
      {
        id: "w5",
        title: "Indoor Humidity & Ventilation Check",
        description: "Assess indoor humidity levels caused by dryer steam and washer moisture. Verify exhaust fans and HVAC dehumidification are operating. Excess humidity causes condensation on windows, floors, and equipment leading to corrosion and slip hazards.",
        estimatedMinutes: 25,
        machineTypes: ["washer", "dryer", "stack_dryer", "combo"],
        priority: "medium",
      },
      {
        id: "w6",
        title: "Emergency Shutoff Valve Test",
        description: "Test all emergency gas and water shutoff valves for proper operation. Ensure they are clearly labeled and accessible. Exercise valves that have not been operated recently to prevent seizure.",
        estimatedMinutes: 20,
        machineTypes: ["washer", "dryer", "stack_dryer", "combo"],
        priority: "medium",
      },
    ],
  },
  {
    season: "Spring",
    months: [3, 4, 5],
    icon: "Sprout",
    tasks: [
      {
        id: "sp1",
        title: "Deep Clean Lint Traps & Ducts",
        description: "Perform a thorough cleaning of all dryer lint traps, lint screens, and exhaust ductwork. After heavy winter use, lint accumulation is at its peak. Use a duct cleaning brush and vacuum. This is the #1 fire prevention task.",
        estimatedMinutes: 60,
        machineTypes: ["dryer", "stack_dryer"],
        priority: "high",
      },
      {
        id: "sp2",
        title: "Belt Inspection & Replacement",
        description: "Inspect all drive belts on washers and dryers for cracking, fraying, glazing, or stretching. Belts that survived heavy winter use may be near end of life. Replace any questionable belts proactively.",
        estimatedMinutes: 45,
        machineTypes: ["washer", "dryer", "stack_dryer", "combo"],
        partsNeeded: ["Belts"],
        priority: "medium",
      },
      {
        id: "sp3",
        title: "Water Heater Flush & Service",
        description: "Drain and flush the water heater to remove sediment buildup. Check the anode rod condition and replace if more than 50% depleted. Verify thermostat accuracy and inspect T&P relief valve operation.",
        estimatedMinutes: 60,
        machineTypes: ["washer", "combo"],
        partsNeeded: ["Thermostats"],
        priority: "high",
      },
      {
        id: "sp4",
        title: "Drain System Cleaning",
        description: "Clear all floor drains, standpipes, and drain traps. Run a drain snake through main lines. Spring thaw and heavy winter use can cause buildup. Check for slow drains that indicate developing clogs.",
        estimatedMinutes: 45,
        machineTypes: ["washer", "combo"],
        priority: "medium",
      },
      {
        id: "sp5",
        title: "Machine Calibration & Cycle Testing",
        description: "Run calibration cycles on all machines. Verify water fill levels, wash times, spin speeds, and dryer temperature accuracy. Recalibrate any machines that are out of spec after heavy winter use.",
        estimatedMinutes: 90,
        machineTypes: ["washer", "dryer", "stack_dryer", "combo"],
        priority: "medium",
      },
      {
        id: "sp6",
        title: "Coin Mechanism Spring Service",
        description: "Clean and lubricate all coin slides and coin acceptors. Test with various coin types. Check for wear on slides and replace any that are sticking or not returning properly.",
        estimatedMinutes: 30,
        machineTypes: ["washer", "dryer", "stack_dryer", "combo"],
        partsNeeded: ["Coin Mechanisms"],
        priority: "low",
      },
    ],
  },
  {
    season: "Summer",
    months: [6, 7, 8],
    icon: "Sun",
    tasks: [
      {
        id: "su1",
        title: "HVAC & Cooling System Service",
        description: "Service all HVAC units, clean condenser coils, replace air filters, and verify refrigerant levels. A comfortable store temperature drives customer satisfaction and prevents equipment overheating during peak summer loads.",
        estimatedMinutes: 60,
        machineTypes: ["washer", "dryer", "stack_dryer", "combo"],
        priority: "high",
      },
      {
        id: "su2",
        title: "Bearing Inspection & Lubrication",
        description: "Inspect drum bearings on all washers and dryers. Listen for grinding, squealing, or rumbling during operation. Check bearing play and lubricate where applicable. Replace bearings showing signs of wear before they fail catastrophically.",
        estimatedMinutes: 60,
        machineTypes: ["washer", "dryer", "stack_dryer", "combo"],
        partsNeeded: ["Bearings"],
        priority: "high",
      },
      {
        id: "su3",
        title: "Water Pressure Verification",
        description: "Test incoming water pressure at all machines. Summer demand can cause pressure drops. Verify pressure regulators are functioning. Check for water hammer and install arrestors if needed. Optimal pressure: 20-120 PSI.",
        estimatedMinutes: 30,
        machineTypes: ["washer", "combo"],
        partsNeeded: ["Valves"],
        priority: "medium",
      },
      {
        id: "su4",
        title: "Coin & Payment System Audit",
        description: "Deep clean all coin mechanisms, card readers, and payment kiosks. Test every payment method on every machine. Summer is peak revenue season — every lost vend is lost money. Replace worn coin slides.",
        estimatedMinutes: 45,
        machineTypes: ["washer", "dryer", "stack_dryer", "combo"],
        partsNeeded: ["Coin Mechanisms"],
        priority: "high",
      },
      {
        id: "su5",
        title: "Drain Pump Inspection",
        description: "Inspect all washer drain pumps for debris, wear, and seal integrity. Summer heat accelerates rubber degradation. Listen for unusual pump noises and check for slow draining cycles.",
        estimatedMinutes: 40,
        machineTypes: ["washer", "combo"],
        partsNeeded: ["Pumps"],
        priority: "medium",
      },
      {
        id: "su6",
        title: "Exterior & Signage Inspection",
        description: "Check exterior signage lighting, parking lot conditions, and storefront appearance. Summer brings the most foot traffic. Ensure all exterior lights work, signs are visible, and the entrance is inviting.",
        estimatedMinutes: 20,
        machineTypes: ["washer", "dryer", "stack_dryer", "combo"],
        priority: "low",
      },
    ],
  },
  {
    season: "Fall",
    months: [9, 10, 11],
    icon: "Leaf",
    tasks: [
      {
        id: "f1",
        title: "Exhaust Vent Deep Cleaning",
        description: "Perform annual exhaust vent cleaning on all dryers. Disconnect vent ducting and clean from machine to exterior termination. Inspect vent caps and bird guards. This is critical fire prevention before winter heating season.",
        estimatedMinutes: 90,
        machineTypes: ["dryer", "stack_dryer"],
        priority: "high",
      },
      {
        id: "f2",
        title: "Motor & Moving Part Lubrication",
        description: "Lubricate all motor bearings, idler pulleys, belt tensioners, and pivot points on all machines. Proper lubrication before heavy winter use extends component life and reduces noise complaints.",
        estimatedMinutes: 45,
        machineTypes: ["washer", "dryer", "stack_dryer", "combo"],
        priority: "medium",
      },
      {
        id: "f3",
        title: "Electrical Connection Tightening",
        description: "Open electrical junction boxes and tighten all wire connections, terminal blocks, and breaker connections. Thermal cycling through summer causes connections to loosen. Loose connections are a fire hazard and cause intermittent failures.",
        estimatedMinutes: 60,
        machineTypes: ["washer", "dryer", "stack_dryer", "combo"],
        priority: "high",
      },
      {
        id: "f4",
        title: "Emergency Shutoff System Test",
        description: "Test all emergency shutoff systems including gas valves, water shutoffs, electrical disconnects, and emergency stop buttons. Verify all are properly labeled and accessible. Document test results.",
        estimatedMinutes: 30,
        machineTypes: ["washer", "dryer", "stack_dryer", "combo"],
        priority: "high",
      },
      {
        id: "f5",
        title: "Water Inlet Valve Inspection",
        description: "Inspect all water inlet valves for leaks, corrosion, or slow operation. Check valve screens/filters for debris. Replace any valves showing signs of wear before freezing temperatures arrive.",
        estimatedMinutes: 40,
        machineTypes: ["washer", "combo"],
        partsNeeded: ["Valves"],
        priority: "medium",
      },
      {
        id: "f6",
        title: "Control Board Diagnostic Scan",
        description: "Run diagnostic modes on all machine control boards. Record any stored error codes. Clear codes after documenting. Check for corroded pins, burnt components, or loose ribbon cables. Address any issues before winter rush.",
        estimatedMinutes: 60,
        machineTypes: ["washer", "dryer", "stack_dryer", "combo"],
        partsNeeded: ["Control Boards"],
        priority: "medium",
      },
    ],
  },
];

export function getCurrentSeason(): SeasonData {
  const month = new Date().getMonth() + 1;
  return seasons.find((s) => s.months.includes(month)) || seasons[0];
}

export function getSeasonByName(name: string): SeasonData | undefined {
  return seasons.find((s) => s.season.toLowerCase() === name.toLowerCase());
}
