import React, { useState } from "react";
import {
  ShieldCheck,
  AlertTriangle,
  OctagonAlert,
  Download,
  RefreshCcw,
  ScanSearch,
  ThumbsUp,
  Ban,
  KeyRound,
} from "lucide-react";
import { useNexus } from "@/context/NexusContext";
import { downloadJsonFile } from "@/lib/storage";
import { formatRelativeTime } from "@/lib/interop";
import ProtocolBadge from "@/components/ProtocolBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

const PrivacyShieldView: React.FC = () => {
  const {
    alerts,
    resolveAlert,
    runSecurityScan,
    settings,
    updateSettings,
    identity,
    regenerateFingerprint,
  } = useNexus();
  const { toast } = useToast();

  const [scanHandle, setScanHandle] = useState("");
  const [scanText, setScanText] = useState("");

  const pendingAlerts = alerts.filter((a) => a.status === "pending");
  const resolvedAlerts = alerts.filter((a) => a.status !== "pending");

  const handleScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanHandle.trim() || !scanText.trim()) return;
    const result = runSecurityScan(scanHandle.trim(), scanText.trim());
    toast({
      title: `Local scan complete: ${result.riskLevel.toUpperCase()} risk`,
      description: result.riskReasons[0],
    });
    setScanHandle("");
    setScanText("");
  };

  const handleExportReport = () => {
    downloadJsonFile(`nexus-privacy-report-${new Date().toISOString().slice(0, 10)}.json`, {
      exportedAt: new Date().toISOString(),
      identity: {
        handle: identity.handle,
        deviceId: identity.deviceId,
        fingerprint: identity.fingerprint,
      },
      protections: {
        hideIpWithRelay: settings.hideIpWithRelay,
        blockUnknownAuto: settings.blockUnknownAuto,
        stripMetadata: settings.stripMetadata,
      },
      alerts,
    });
    toast({
      title: "Report downloaded",
      description: "Saved privacy audit JSON directly to your device.",
    });
  };

  return (
    <div className="h-full overflow-y-auto bg-background p-4 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Privacy Shield
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Client-side protection controls, real SHA-256 device identity fingerprint, and local
              sender risk screening.
            </p>
          </div>
          <Button variant="outline" className="border-input" onClick={handleExportReport}>
            <Download className="h-4 w-4 mr-1.5" />
            Export Audit JSON
          </Button>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Protection Controls */}
          <section className="nexus-card p-5 space-y-4">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-success" />
              Active Protections
            </h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="p-relay" className="text-xs leading-snug">
                  <span className="font-semibold text-foreground block">Relay IP Masking</span>
                  <span className="text-muted-foreground font-normal">
                    Route calls via TURN relay to hide your home IP.
                  </span>
                </Label>
                <Switch
                  id="p-relay"
                  checked={settings.hideIpWithRelay}
                  onCheckedChange={(checked) => updateSettings({ hideIpWithRelay: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="p-unknown" className="text-xs leading-snug">
                  <span className="font-semibold text-foreground block">Quarantine Unknown Senders</span>
                  <span className="text-muted-foreground font-normal">
                    Hold first messages from unverified external servers.
                  </span>
                </Label>
                <Switch
                  id="p-unknown"
                  checked={settings.blockUnknownAuto}
                  onCheckedChange={(checked) => updateSettings({ blockUnknownAuto: checked })}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="p-meta" className="text-xs leading-snug">
                  <span className="font-semibold text-foreground block">Strip Attachment Metadata</span>
                  <span className="text-muted-foreground font-normal">
                    Warn before sharing unstripped files externally.
                  </span>
                </Label>
                <Switch
                  id="p-meta"
                  checked={settings.stripMetadata}
                  onCheckedChange={(checked) => updateSettings({ stripMetadata: checked })}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-border-subtle space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5 text-primary" />
                  Device Key Fingerprint
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs"
                  onClick={() => void regenerateFingerprint()}
                >
                  <RefreshCcw className="h-3 w-3 mr-1" />
                  Rotate
                </Button>
              </div>
              <div className="rounded-md bg-surface-raised border border-border-subtle p-2.5 font-mono text-xs text-foreground tracking-wider">
                {identity.fingerprint}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Computed locally via Web Crypto API (<code>SHA-256</code>). Compare out-of-band to
                verify contacts.
              </p>
            </div>
          </section>

          {/* Local Risk Scanner */}
          <section className="nexus-card p-5 lg:col-span-2 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <ScanSearch className="h-4 w-4 text-primary" />
                Local Unknown-Sender Scanner
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Screens handle formatting, external links, and urgency/OTP keywords 100% locally in
                your browser—nothing leaves your device.
              </p>
            </div>
            <form onSubmit={handleScan} className="space-y-3">
              <Input
                value={scanHandle}
                onChange={(e) => setScanHandle(e.target.value)}
                placeholder="Sender handle (e.g., support_88219 or @stranger:example.org)"
                className="font-handle border-input"
              />
              <Textarea
                value={scanText}
                onChange={(e) => setScanText(e.target.value)}
                rows={3}
                placeholder="Paste incoming message text to evaluate…"
                className="border-input"
              />
              <Button
                type="submit"
                disabled={!scanHandle.trim() || !scanText.trim()}
                className="bg-primary hover:bg-primary-hover text-primary-foreground"
              >
                Run Local Risk Scan
              </Button>
            </form>
          </section>
        </div>

        {/* Pending Alerts */}
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-foreground">
            Quarantined Senders ({pendingAlerts.length})
          </h2>
          {pendingAlerts.length === 0 ? (
            <div className="nexus-card p-6 text-center text-sm text-muted-foreground">
              All clear — no pending unknown sender alerts.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingAlerts.map((alert) => {
                const isHigh = alert.riskLevel === "high";
                const isMed = alert.riskLevel === "medium";
                return (
                  <article
                    key={alert.id}
                    className={cn(
                      "nexus-card p-5 space-y-3",
                      isHigh && "border-danger/40",
                      isMed && "border-warning/40"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold border",
                              isHigh
                                ? "bg-danger-subtle text-danger border-danger/30"
                                : isMed
                                ? "bg-warning-subtle text-warning border-warning/30"
                                : "bg-success-subtle text-success border-success/30"
                            )}
                          >
                            {isHigh ? (
                              <OctagonAlert className="h-3 w-3" />
                            ) : isMed ? (
                              <AlertTriangle className="h-3 w-3" />
                            ) : (
                              <ShieldCheck className="h-3 w-3" />
                            )}
                            {alert.riskLevel.toUpperCase()} RISK
                          </span>
                          <ProtocolBadge protocol={alert.protocol} compact />
                        </div>
                        <h3 className="text-sm font-semibold text-foreground truncate">
                          {alert.senderName}
                        </h3>
                        <p className="font-handle text-xs text-muted-foreground">{alert.handle}</p>
                      </div>
                      <span className="text-[11px] text-muted-foreground shrink-0">
                        {formatRelativeTime(alert.timestamp)}
                      </span>
                    </div>

                    <p className="text-xs bg-surface-raised rounded-md p-3 border border-border-subtle text-foreground leading-relaxed">
                      &ldquo;{alert.messagePreview}&rdquo;
                    </p>

                    <ul className="space-y-1 text-[11px] text-muted-foreground list-disc list-inside">
                      {alert.riskReasons.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>

                    <div className="flex gap-2 pt-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 border-danger/40 text-danger hover:bg-danger-subtle"
                        onClick={() => resolveAlert(alert.id, "blocked")}
                      >
                        <Ban className="h-3.5 w-3.5 mr-1.5" />
                        Block Sender
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 border-success/40 text-success hover:bg-success-subtle"
                        onClick={() => resolveAlert(alert.id, "allowed")}
                      >
                        <ThumbsUp className="h-3.5 w-3.5 mr-1.5" />
                        Allow &amp; Save
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {resolvedAlerts.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground">
              Recently Reviewed ({resolvedAlerts.length})
            </h3>
            <div className="nexus-card divide-y divide-border-subtle">
              {resolvedAlerts.map((a) => (
                <div
                  key={a.id}
                  className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-handle text-foreground">{a.handle}</span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 font-medium capitalize",
                      a.status === "blocked"
                        ? "bg-danger-subtle text-danger"
                        : "bg-success-subtle text-success"
                    )}
                  >
                    {a.status}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default PrivacyShieldView;
