import React from "react";
import {
  MessageSquare,
  Video,
  Layers,
  GitBranch,
  Users,
  ShieldCheck,
  Bell,
  Settings,
  Search,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
} from "lucide-react";
import { useNexus } from "@/context/NexusContext";
import { ActiveView } from "@/types";
import NexusLogo from "./NexusLogo";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface NavItem {
  id: ActiveView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

const Sidebar: React.FC = () => {
  const {
    activeView,
    setActiveView,
    totalUnread,
    pendingAlertCount,
    unreadNotifications,
    setSearchOpen,
    identity,
    settings,
    updateSettings,
  } = useNexus();
  const [collapsed, setCollapsed] = React.useState(false);

  const primaryNav: NavItem[] = [
    { id: "inbox", label: "Inbox", icon: MessageSquare, badge: totalUnread },
    { id: "video", label: "Video & Calls", icon: Video },
    { id: "interop", label: "Interop Lab", icon: Layers },
    { id: "bridges", label: "Bridges & APIs", icon: GitBranch },
    { id: "contacts", label: "Contacts", icon: Users },
  ];

  const utilityNav: NavItem[] = [
    { id: "privacy", label: "Privacy Shield", icon: ShieldCheck, badge: pendingAlertCount },
    { id: "notifications", label: "Notifications", icon: Bell, badge: unreadNotifications },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const isDark =
    settings.theme === "dark" ||
    (settings.theme === "system" &&
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-color-scheme: dark)").matches);

  const renderItem = (item: NavItem) => {
    const active = activeView === item.id;
    const btn = (
      <button
        key={item.id}
        type="button"
        onClick={() => setActiveView(item.id)}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
          collapsed && "justify-center px-2",
          active
            ? "bg-sidebar-accent text-sidebar-foreground"
            : "text-sidebar-muted hover:text-sidebar-foreground hover:bg-sidebar-accent/60"
        )}
      >
        {active && (
          <span
            className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-sidebar-primary"
            aria-hidden="true"
          />
        )}
        <item.icon className={cn("h-4 w-4 shrink-0", active && "text-sidebar-primary")} />
        {!collapsed && <span className="truncate flex-1 text-left">{item.label}</span>}
        {!collapsed && item.badge && item.badge > 0 ? (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-sidebar-primary text-sidebar-primary-foreground px-1.5 text-[11px] font-semibold">
            {item.badge}
          </span>
        ) : null}
        {collapsed && item.badge && item.badge > 0 ? (
          <span
            className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-sidebar-primary"
            aria-label={`${item.badge} pending`}
          />
        ) : null}
      </button>
    );

    if (!collapsed) return btn;
    return (
      <Tooltip key={item.id} delayDuration={150}>
        <TooltipTrigger asChild>{btn}</TooltipTrigger>
        <TooltipContent side="right">{item.label}</TooltipContent>
      </Tooltip>
    );
  };

  return (
    <aside
      className={cn(
        "hidden md:flex flex-col h-full bg-sidebar text-sidebar-foreground border-r border-sidebar-border transition-all duration-200 shrink-0",
        collapsed ? "w-[68px]" : "w-60"
      )}
      aria-label="Primary navigation"
    >
      {/* Brand header */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-4 border-b border-sidebar-border">
        <div className={cn("flex items-center gap-2.5 min-w-0", collapsed && "mx-auto")}>
          <NexusLogo size={32} onClick={() => setActiveView("inbox")} />
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-tight text-sidebar-foreground">Nexus</div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-sidebar-muted">
                Open Interop
              </div>
            </div>
          )}
        </div>
        {!collapsed && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCollapsed(true)}
            className="h-7 w-7 text-sidebar-muted hover:text-sidebar-foreground hover:bg-sidebar-accent"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {collapsed && (
        <div className="flex justify-center pt-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCollapsed(false)}
            className="h-7 w-7 text-sidebar-muted hover:text-sidebar-foreground hover:bg-sidebar-accent"
            aria-label="Expand sidebar"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      <TooltipProvider>
        {/* Quick Search Trigger */}
        <div className="px-2.5 pt-3">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className={cn(
              "w-full flex items-center gap-2 rounded-lg border border-sidebar-border bg-sidebar-accent/40 px-2.5 py-2 text-xs text-sidebar-muted hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors",
              collapsed && "justify-center px-0"
            )}
            aria-label="Open quick search"
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            {!collapsed && (
              <>
                <span className="flex-1 text-left">Search…</span>
                <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-sidebar-background/70 border border-sidebar-border">
                  ⌘K
                </kbd>
              </>
            )}
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
          <div className="space-y-1">
            {!collapsed && (
              <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted/80">
                Communicate
              </div>
            )}
            {primaryNav.map(renderItem)}
          </div>

          <div className="space-y-1 pt-3 border-t border-sidebar-border">
            {!collapsed && (
              <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted/80">
                System
              </div>
            )}
            {utilityNav.map(renderItem)}
          </div>
        </nav>
      </TooltipProvider>

      {/* Bottom identity + theme toggle */}
      <div className="border-t border-sidebar-border p-3 space-y-2">
        <div className={cn("flex items-center gap-2", collapsed ? "justify-center" : "justify-between")}>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setActiveView("settings")}
              className="min-w-0 text-left hover:opacity-90"
            >
              <div className="text-xs font-semibold text-sidebar-foreground truncate">
                {identity.displayName}
              </div>
              <div className="font-mono text-[10px] text-sidebar-muted truncate">
                {identity.handle}
              </div>
            </button>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => updateSettings({ theme: isDark ? "light" : "dark" })}
            className="h-8 w-8 shrink-0 text-sidebar-muted hover:text-sidebar-foreground hover:bg-sidebar-accent"
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Light mode" : "Dark mode"}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
