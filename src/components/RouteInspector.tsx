import React from "react";
import {
  ShieldCheck,
  ShieldAlert,
  Radio,
  Search,
  Lock,
  GitBranch,
  CheckCircle2,
  ArrowDown,
  Clock,
} from "lucide-react";
import { ProtocolId, RouteHop } from "@/types";
import { PROTOCOL_META } from "@/lib/interop";
import ProtocolBadge from "./ProtocolBadge";
import { cn } from "@/lib/utils";

interface RouteInspectorProps {
  protocol: ProtocolId;
  hops: RouteHop[];
  title?: string;
  compact?: boolean;
}

function HopIcon({ kind }: { kind: RouteHop["kind"] }) {
  const cls = "h-4 w-4 shrink-0";
  switch (kind) {
    case "origin":
      return <Radio className={cls} />;
    case "discovery":
      return <Search className={cls} />;
    case "encrypt":
      return <Lock className={cls} />;
    case "gateway":
      return <GitBranch className={cls} />;
    case "relay":
      return <GitBranch className={cls} />;
    case "destination":
      return <CheckCircle2 className={cls} />;
  }
}

const RouteInspector: React.FC<RouteInspectorProps> = ({
  protocol,
  hops,
  title = "Federation Route Trace",
  compact = false,
}) => {
  const meta = PROTOCOL_META[protocol] || PROTOCOL_META.custom;
  const totalLatency = hops.reduce((sum, h) => sum + h.latencyMs, 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h4 className="text-sm font-semibold text-foreground">{title}</h4>
          <ProtocolBadge protocol={protocol} compact />
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-mono text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />
          Est. {totalLatency} ms
        </span>
      </div>

      {!compact && (
        <p className="text-xs text-muted-foreground bg-surface-raised rounded-md p-2.5 border border-border-subtle">
          <span className="font-semibold text-foreground">Real-world analogy:</span> {meta.analogy}
        </p>
      )}

      <ol className="space-y-1.5">
        {hops.map((hop, idx) => (
          <li key={hop.step}>
            <div
              className={cn(
                "flex items-start gap-3 rounded-lg border border-border-subtle bg-surface p-2.5 transition-colors",
                hop.kind === "encrypt" && "bg-success-subtle/35 border-success/30",
                hop.kind === "gateway" && "bg-warning-subtle/35 border-warning/30"
              )}
            >
              <div
                className={cn(
                  "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                  hop.encrypted
                    ? "bg-primary-subtle text-primary"
                    : "bg-warning-subtle text-warning"
                )}
              >
                <HopIcon kind={hop.kind} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-foreground">
                    {hop.step}. {hop.label}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[11px] text-muted-foreground bg-surface-raised px-1.5 py-0.5 rounded">
                      {hop.protocol}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {hop.latencyMs}ms
                    </span>
                  </div>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed [overflow-wrap:anywhere]">
                  {hop.detail}
                </p>
                <div className="mt-1 flex items-center gap-1 text-[11px]">
                  {hop.encrypted ? (
                    <span className="inline-flex items-center gap-1 text-success font-medium">
                      <ShieldCheck className="h-3 w-3" /> Encrypted hop
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-warning font-medium">
                      <ShieldAlert className="h-3 w-3" /> Lookup metadata visible
                    </span>
                  )}
                </div>
              </div>
            </div>
            {idx < hops.length - 1 && (
              <div className="flex justify-center py-0.5 text-muted-foreground/70" aria-hidden="true">
                <ArrowDown className="h-3.5 w-3.5" />
              </div>
            )}
          </li>
        ))}
      </ol>

      {!compact && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
          <div className="rounded-md bg-surface-raised p-2.5 border border-border-subtle">
            <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Discovery
            </div>
            <div className="mt-0.5 font-medium text-foreground">{meta.discovery}</div>
          </div>
          <div className="rounded-md bg-surface-raised p-2.5 border border-border-subtle">
            <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Encryption
            </div>
            <div className="mt-0.5 font-medium text-foreground">{meta.encryption}</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RouteInspector;
