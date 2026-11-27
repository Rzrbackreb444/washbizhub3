import { createContext, useContext, useState, useEffect, useCallback } from "react";

export interface ActiveMachine {
  id: string;
  machineNumber: string;
  manufacturer: string;
  model: string;
  machineType: string;
  serialNumber: string;
}

interface MachineContextValue {
  activeMachine: ActiveMachine | null;
  setActiveMachine: (machine: ActiveMachine) => void;
  clearActiveMachine: () => void;
}

const STORAGE_KEY = "wbh_active_machine";

export const MachineContext = createContext<MachineContextValue>({
  activeMachine: null,
  setActiveMachine: () => {},
  clearActiveMachine: () => {},
});

export function useMachineContextState(): MachineContextValue {
  const [activeMachine, setActiveMachineState] = useState<ActiveMachine | null>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) return JSON.parse(stored);
    } catch {}
    return null;
  });

  const setActiveMachine = useCallback((machine: ActiveMachine) => {
    setActiveMachineState(machine);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(machine));
    } catch {}
  }, []);

  const clearActiveMachine = useCallback(() => {
    setActiveMachineState(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  }, []);

  return { activeMachine, setActiveMachine, clearActiveMachine };
}

export function useMachineContext(): MachineContextValue {
  return useContext(MachineContext);
}
