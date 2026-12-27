import React from "react";
import {
  Bell,
  MessageSquare,
  PhoneMissed,
  GitBranch,
  ShieldAlert,
  CheckCheck,
  Trash2,
} from "lucide-react";
import { useNexus } from "@/context/NexusContext";
import { formatRelativeTime } from "@/lib/interop";
import ProtocolBadge from "@/components/ProtocolBadge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NotificationsView: React.FC = () => {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    setActiveConversationId,
    setActiveView,
  } = useNexus();

  const handleOpen = (n: (typeof notifications)[number]) => {
    markNotificationRead(n.id);
    if (n.conversationId) {
      setActiveConversationId(n.conversationId);
      setActiveView("inbox");
    } else if (n.type === "security") {
      setActiveView("privacy");
    } else if (n.type === "bridge") {
      setActiveView("bridges");
    } else if (n.type === "call") {
      setActiveView("video");
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-background p-4 sm:p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Notifications
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Calm, batched activity from federated chats, bridges, calls, and Privacy Shield.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={markAllNotificationsRead}>
              <CheckCheck className="h-4 w-4 mr-1.5" />
              Mark all read
            </Button>
            <Button variant="ghost" size="sm" onClick={clearNotifications}>
              <Trash2 className="h-4 w-4 mr-1.5" />
              Clear
            </Button>
          </div>
        </header>

        {notifications.length === 0 ? (
          <div className="nexus-card p-10 text-center space-y-2">
            <Bell className="h-8 w-8 text-muted-foreground mx-auto opacity-70" />
            <p className="text-sm font-medium text-foreground">All caught up</p>
            <p className="text-xs text-muted-foreground">
              No pending notifications across your connected protocols.
            </p>
          </div>
        ) : (
          <div className="nexus-card divide-y divide-border-subtle">
            {notifications.map((n) => {
              const Icon =
                n.type === "message"
                  ? MessageSquare
                  : n.type === "call"
                  ? PhoneMissed
                  : n.type === "security"
                  ? ShieldAlert
                  : GitBranch;

              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleOpen(n)}
                  className={cn(
                    "w-full text-left p-4 flex items-start gap-3 transition-colors hover:bg-surface-raised/60",
                    !n.read && "bg-primary-subtle/35"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
                      n.type === "security"
                        ? "bg-warning-subtle text-warning border-warning/30"
                        : n.type === "call"
                        ? "bg-danger-subtle text-danger border-danger/30"
                        : "bg-primary-subtle text-primary border-primary/20"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground flex items-center gap-2">
                        {n.title}
                        {!n.read && (
                          <span className="h-2 w-2 rounded-full bg-primary" aria-label="Unread" />
                        )}
                      </span>
                      <span className="text-[11px] text-muted-foreground shrink-0">
                        {formatRelativeTime(n.timestamp)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">{n.body}</p>
                    {n.protocol && (
                      <div className="pt-0.5">
                        <ProtocolBadge protocol={n.protocol} compact />
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsView;
