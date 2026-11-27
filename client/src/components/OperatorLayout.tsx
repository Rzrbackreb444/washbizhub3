import { ReactNode } from "react";
import { AdminSidebar } from "./AdminSidebar";
import { Toaster } from "@/components/ui/toaster";

// If you have a separate mobile header, import it here
// import { MobileHeader } from "./MobileHeader"; 

// FIXED: Changed 'export default function' to 'export function'
export function OperatorLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen w-full bg-slate-50/50 dark:bg-slate-950">
      {/* Sidebar - Hidden on mobile, visible on desktop */}
      <div className="hidden md:block fixed inset-y-0 z-50 h-full">
        <AdminSidebar />
      </div>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col md:pl-[280px] transition-all duration-300 ease-in-out group-has-[[data-collapsed=true]]:md:pl-[70px]">
        
        {/* Optional: Mobile Header trigger can go here if needed */}
        {/* <div className="md:hidden">...Mobile Menu Trigger...</div> */}

        {/* The Page Content */}
        <div className="flex-1 p-6 md:p-8 overflow-y-auto">
          <div className="mx-auto max-w-7xl animate-in fade-in slide-in-from-bottom-4 duration-500">
            {children}
          </div>
        </div>
      </main>
      
      <Toaster />
    </div>
  );
}