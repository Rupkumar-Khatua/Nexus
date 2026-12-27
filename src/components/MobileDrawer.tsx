import React from "react";
import {
  Menu,
  MessageSquare,
  Video,
  Layers,
  GitBranch,
  Users,
  ShieldCheck,
  Bell,
  Settings,
  Search,
  Sun,
  Moon,
} from "lucide-react";
import { useNexus } from "@/context/NexusContext";
import { ActiveView } from "@/types";
import NexusLogo from "./NexusLogo";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/ui/drawer";
import { cn } from "@/lib/utils";

const VIEW_TITLES: Record<ActiveView, string> = {
  inbox: "Unified Inbox",
  video: "Video & Calls",
  interop: "Interop Lab",
  bridges: "Bridges & APIs",
  contacts: "Contacts",
  privacy: "Privacy Shield",
  notifications: "Notifications",
  settings: "Settings",
};

const MobileDrawer: React.FC = () => {
  const {
    activeView,
    setActiveView,
    totalUnread,
    pendingAlertCount,
    unreadNotifications,
    setSearchOpen,
    settings,
    updateSettings,
  } = useNexus();
  const [open, setOpen] = React.useState(false);

  const items: Array<{ id: ActiveView; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: "inbox", label: "Unified Inbox", icon: MessageSquare, badge: totalUnread },
    { id: "video", label: "Video & Calls", icon: Video },
    { id: "interop", label: "Interop Lab", icon: Layers },
    { id: "bridges", label: "Bridges & APIs", icon: GitBranch },
    { id: "contacts", label: "Contacts", icon: Users },
    { id: "privacy", label: "Privacy Shield", icon: ShieldCheck, badge: pendingAlertCount },
    { id: "notifications", label: "Notifications", icon: Bell, badge: unreadNotifications },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const isDark = settings.theme === "dark";

  return (
    <header className="md:hidden flex items-center justify-between gap-2 px-3 py-2.5 border-b border-border-subtle bg-surface shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Open navigation menu">
              <Menu className="h-5 w-5" />
            </Button>
          </DrawerTrigger>
          <DrawerContent className="bg-sidebar text-sidebar-foreground border-sidebar-border">
            <div className="p-4 space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-sidebar-border">
                <NexusLogo size={30} />
                <div>
                  <div className="text-sm font-bold text-sidebar-foreground">Nexus</div>
                  <div className="text-[11px] text-sidebar-muted">Interoperable Chat &amp; Video</div>
                </div>
              </div>
              <nav className="grid grid-cols-1 gap-1">
                {items.map((item) => {
                  const active = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveView(item.id);
                        setOpen(false);
                      }}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "bg-sidebar-accent text-sidebar-foreground"
                          : "text-sidebar-muted hover:text-sidebar-foreground"
                      )}
                    >
                      <item.icon className={cn("h-4 w-4", active && "text-sidebar-primary")} />
                      <span className="flex-1 text-left">{item.label}</span>
                      {item.badge && item.badge > 0 ? (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-sidebar-primary text-sidebar-primary-foreground px-1.5 text-[11px] font-semibold">
                          {item.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </nav>
            </div>
          </DrawerContent>
        </Drawer>
        <NexusLogo size={26} onClick={() => setActiveView("inbox")} />
        <span className="text-sm font-semibold text-foreground truncate">
          {VIEW_TITLES[activeView]}
        </span>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <Button variant="ghost" size="icon" onClick={() => setSearchOpen(true)} aria-label="Search">
          <Search className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => updateSettings({ theme: isDark ? "light" : "dark" })}
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>
      </div>
    </header>
  );
};

export default MobileDrawer;