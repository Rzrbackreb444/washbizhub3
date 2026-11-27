import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, Store, Users, FileText, Settings, 
  LogOut, ChevronLeft, ChevronRight, Search, 
  BarChart3, Mail, Megaphone, Wrench, Shield, 
  PanelLeftClose, PanelLeftOpen, Command, Sparkles, Handshake
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface SidebarProps {
  className?: string;
}

export function AdminSidebar({ className }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [location] = useLocation();
  const { user, logoutMutation } = useAuth();

  // Navigation Groups
  const navGroups = [
    {
      title: "Overview",
      items: [
        { title: "Dashboard", icon: LayoutDashboard, href: "/admin", badge: null },
        { title: "Analytics", icon: BarChart3, href: "/admin/analytics", badge: null },
        { title: "Inbox", icon: Mail, href: "/admin/inbox", badge: "3" },
      ]
    },
    {
      title: "Management",
      items: [
        { title: "Listings", icon: Store, href: "/admin/listings", badge: null },
        { title: "Listings Scout", icon: Sparkles, href: "/admin/listings-scout", badge: "AI" },
        { title: "Users", icon: Users, href: "/admin/users", badge: null },
        { title: "Content Studio", icon: FileText, href: "/admin/blog", badge: "New" },
        { title: "Resource Index", icon: Handshake, href: "/admin/partners", badge: null },
      ]
    },
    {
      title: "Growth Tools",
      items: [
        { title: "Marketing", icon: Megaphone, href: "/admin/marketing", badge: null },
        { title: "SEO Suite", icon: Sparkles, href: "/admin/seo", badge: null },
        { title: "Tools & Config", icon: Wrench, href: "/admin/tools", badge: null },
      ]
    },
    {
      title: "System",
      items: [
        { title: "Settings", icon: Settings, href: "/admin/settings", badge: null },
        { title: "Security", icon: Shield, href: "/admin/security", badge: null },
      ]
    }
  ];

  return (
    <aside 
      className={cn(
        "group/sidebar relative flex h-screen flex-col border-r bg-sidebar text-sidebar-foreground transition-all duration-300 ease-in-out",
        collapsed ? "w-[70px]" : "w-[280px]",
        className
      )}
    >
      {/* --- Header & Brand --- */}
      <div className="flex h-16 items-center px-4 py-4">
        <div className={cn("flex items-center gap-2 overflow-hidden transition-all", collapsed ? "w-0 opacity-0" : "w-full opacity-100")}>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold">
            WB
          </div>
          <div className="flex flex-col">
            <span className="font-bold tracking-tight text-sm">WASHBIZHUB</span>
            <span className="text-xs text-muted-foreground">Admin Console</span>
          </div>
        </div>

        {/* Collapse Toggle */}
        <Button
          variant="ghost"
          size="icon" aria-label="Next"
          className={cn("absolute -right-4 top-5 z-20 h-7 w-7 rounded-full border bg-background shadow-sm hover:bg-accent", collapsed ? "right-1/2 translate-x-1/2 top-4" : "")}
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      {/* --- Search / Command --- */}
      <div className={cn("px-3 py-2", collapsed && "px-2")}>
        {collapsed ? (
          <Button variant="ghost" size="icon" className="w-full h-10" title="Search (Cmd+K)" aria-label="Search">
            <Search className="h-5 w-5" />
          </Button>
        ) : (
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search..." 
              className="pl-9 h-9 bg-background/50 border-input/50 focus:bg-background" 
            />
            <kbd className="pointer-events-none absolute right-2.5 top-2.5 inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-xs font-medium text-muted-foreground opacity-100">
              <span className="text-xs">⌘</span>K
            </kbd>
          </div>
        )}
      </div>

      <Separator className="my-2 opacity-50" />

      {/* --- Navigation --- */}
      <ScrollArea className="flex-1 px-3">
        <div className="space-y-6 py-2">
          {navGroups.map((group, i) => (
            <div key={i} className="space-y-1">
              {!collapsed && (
                <h4 className="px-2 text-xs font-semibold uppercase text-muted-foreground/70 tracking-wider mb-2">
                  {group.title}
                </h4>
              )}
              {group.items.map((item) => {
                const isActive = location === item.href;
                return (
                  <Link key={item.href} href={item.href}>
                    <Button
                      variant={isActive ? "secondary" : "ghost"}
                      className={cn(
                        "w-full justify-start h-10 mb-1 transition-all",
                        collapsed ? "px-0 justify-center" : "px-3",
                        isActive && "bg-sidebar-accent text-sidebar-accent-foreground font-medium shadow-sm"
                      )}
                      title={collapsed ? item.title : undefined}
                    >
                      <item.icon className={cn("h-4 w-4", !collapsed && "mr-3", isActive && "text-primary")} />
                      {!collapsed && (
                        <span className="flex-1 text-left truncate">{item.title}</span>
                      )}
                      {!collapsed && item.badge && (
                        <Badge variant="outline" className="ml-auto text-xs h-5 px-1.5 min-w-[1.25rem] justify-center bg-background/50">
                          {item.badge}
                        </Badge>
                      )}
                    </Button>
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      </ScrollArea>

      <Separator className="opacity-50" />

      {/* --- User Footer --- */}
      <div className="p-3">
        <div className={cn(
          "flex items-center gap-3 rounded-lg border bg-card p-3 shadow-sm transition-all hover:bg-accent cursor-pointer",
          collapsed && "justify-center p-2 border-0 bg-transparent shadow-none"
        )}>
          <Avatar className="h-9 w-9 border-2 border-background">
            <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.username || 'admin'}`} />
            <AvatarFallback>AD</AvatarFallback>
          </Avatar>

          {!collapsed && (
            <div className="flex flex-1 flex-col overflow-hidden">
              <span className="truncate text-sm font-medium">{user?.username || 'Admin User'}</span>
              <span className="truncate text-xs text-muted-foreground">{user?.email || 'admin@washbiz.com'}</span>
            </div>
          )}

          {!collapsed && (
            <Button 
              variant="ghost" 
              size="icon" aria-label="Log out" 
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              onClick={() => logoutMutation.mutate()}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </aside>
  );
}