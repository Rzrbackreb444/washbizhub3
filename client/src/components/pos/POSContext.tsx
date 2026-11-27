import { createContext, useContext } from "react";

export interface POSContextType {
  settingsForm: any;
  setSettingsForm: (v: any) => void;
  activeTemplate: string;
  setActiveTemplate: (v: any) => void;
  activeCalculator: string;
  setActiveCalculator: (v: any) => void;
  templateReceiptData: any;
  templateInvoiceData: any;
  toast: (opts: any) => void;
  navigate: (path: string) => void;
  orders: any[];
  customers: any[];
  machines: any[];
  routes: any[];
  selectedLaundromat: any;
  selectedRouteId: string | null;
  setSelectedRouteId: (v: string | null) => void;
  selectedRouteData: any;
  dndSensors: any;
  handleDragEnd: (event: any) => void;
  reorderStopsMutation: any;
  sendNotificationMutation: any;
  maintCalcForm: any;
  setMaintCalcForm: (v: any) => void;
  dtCalcForm: any;
  setDtCalcForm: (v: any) => void;
  pricingForm: any;
  setPricingForm: (v: any) => void;
  sdeForm: any;
  setSdeForm: (v: any) => void;
  capRateForm: any;
  setCapRateForm: (v: any) => void;
  revMultipleForm: any;
  setRevMultipleForm: (v: any) => void;
  setPlanComparisonOpen: (v: boolean) => void;
  setNewOrderOpen: (v: boolean) => void;
  setActiveSection: (v: string) => void;
  analyticsKPIs: any;
  dashboardStats: any;
  analyticsData: any;
  repairTicketsData: any;
  inventoryData: any;
  chartData: any;
  maintenanceSchedules: any;
  promotionsData: any;
  newRouteForm: any;
  setNewRouteForm: (v: any) => void;
  routeBuilderOpen: boolean;
  setRouteBuilderOpen: (v: boolean) => void;
  selectedDriver: string | null;
  setSelectedDriver: (v: string | null) => void;
}

export const POSContext = createContext<POSContextType | null>(null);

export function usePOS() {
  const ctx = useContext(POSContext);
  if (!ctx) throw new Error("usePOS must be used within POSContext.Provider");
  return ctx;
}
