/**
 * Re-export of server simulator types so the client can `import` them
 * without pulling in server-only deps. Pure type re-export.
 */
export type {
  Audience,
  SimMachine,
  SimulationInput,
  MachineFootprint,
  WeeklyFrame,
  YearTotals,
  OptimizerScenario,
  CitedNumber,
  SimulationResult,
  LenderVerdict,
  MonteCarloBands,
} from "../server/simulator/types";
