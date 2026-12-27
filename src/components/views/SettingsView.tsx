import React, { useRef } from "react";
import {
  Sun,
  Moon,
  Monitor,
  Palette,
  Download,
  Upload,
  RotateCcw,
  KeyRound,
  Copy,
  Check,
  Sparkles,
} from "lucide-react";
import { useNexus } from "@/context/NexusContext";
import { downloadJsonFile } from "@/lib/storage";
import { WorkspaceBackup } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

const SWATCHES = [
  { name: "Protocol Teal", token: "primary", hex: "#0F5C6E", role: "Brand, active nav, outgoing chat", contrast: "7.56:1 AAA" },
  { name: "Signal Terracotta", token: "cta", hex: "#C2410C", role: "Isolated primary CTA only", contrast: "5.18:1 AA" },
  { name: "Cool Mist", token: "bg", hex: "#F6F8F9", role: "Reading canvas (reduced glare)", contrast: "15.62:1 AAA" },
  { name: "Deep Ink", token: "text", hex: "#132026", role: "Body typography", contrast: "16.64:1 AAA" },
  { name: "Verified Forest", token: "success", hex: "#166534", role: "E2EE & open standards (+ icon)", contrast: "6.49:1 AA" },
  { name: "Relay Amber", token: "warning", hex: "#92400E", role: "Bridge / metadata warning (+ icon)", contrast: "6.37:1 AA" },
];

const SettingsView: React.FC = () => {
  const {
    identity,
    updateIdentity,
    regenerateFingerprint,
    settings,
    updateSettings,
    exportBackupData,
    importBackupData,
    resetWorkspace,
  } = useNexus();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [copiedId, setCopiedId] = React.useState(false);

  const handleExport = () => {
    downloadJsonFile(`nexus-workspace-backup-${new Date().toISOString().slice(0, 10)}.json`, exportBackupData());
    toast({ title: "Backup exported", description: "Workspace saved as JSON file." });
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as WorkspaceBackup;
        importBackupData(parsed);
      } catch (err) {
        toast({
          title: "Import failed",
          description: err instanceof Error ? err.message : "Could not read backup JSON.",
          variant: "destructive",
        });
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="h-full overflow-y-auto bg-background p-4 sm:p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your universal identity, ChromaMind visual comfort, and local workspace data.
          </p>
        </header>

        {/* Universal Identity */}
        <section className="nexus-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Universal Identity Handles</h2>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void navigator.clipboard.writeText(identity.handle);
                setCopiedId(true);
                window.setTimeout(() => setCopiedId(false), 1500);
              }}
            >
              {copiedId ? <Check className="h-3.5 w-3.5 mr-1 text-success" /> : <Copy className="h-3.5 w-3.5 mr-1" />}
              Copy ID
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="id-name">Display Name</Label>
              <Input
                id="id-name"
                value={identity.displayName}
                onChange={(e) => updateIdentity({ displayName: e.target.value })}
                className="border-input"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="id-matrix">Primary Matrix Handle</Label>
              <Input
                id="id-matrix"
                value={identity.handle}
                onChange={(e) => updateIdentity({ handle: e.target.value })}
                className="font-handle border-input"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="id-email">Email / Delta Chat Handle</Label>
              <Input
                id="id-email"
                value={identity.emailHandle}
                onChange={(e) => updateIdentity({ emailHandle: e.target.value })}
                className="font-handle border-input"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="id-sip">SIP / VoIP URI</Label>
              <Input
                id="id-sip"
                value={identity.sipHandle}
                onChange={(e) => updateIdentity({ sipHandle: e.target.value })}
                className="font-handle border-input"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-subtle text-xs">
            <span className="inline-flex items-center gap-1.5 font-mono text-muted-foreground">
              <KeyRound className="h-3.5 w-3.5 text-primary" />
              SHA-256: {identity.fingerprint}
            </span>
            <Button variant="ghost" size="sm" onClick={() => void regenerateFingerprint()}>
              Rotate Device Key
            </Button>
          </div>
        </section>

        {/* Appearance & Accessibility (ChromaMind) */}
        <section className="nexus-card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">
              Appearance &amp; Visual Comfort (ChromaMind)
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "light" as const, label: "Light (Default)", icon: Sun },
              { id: "dark" as const, label: "Dark", icon: Moon },
              { id: "system" as const, label: "System", icon: Monitor },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => updateSettings({ theme: t.id })}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium transition-colors",
                  settings.theme === t.id
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-surface-raised text-foreground border-border-subtle hover:border-primary/40"
                )}
              >
                <t.icon className="h-4 w-4" />
                {t.label}
              </button>
            ))}
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="s-calm" className="text-xs leading-snug">
                <span className="font-semibold text-foreground block">
                  Calm Mode (Reduced Saturation &amp; Motion)
                </span>
                <span className="text-muted-foreground font-normal">
                  Lower visual arousal for long focus sessions and sensory sensitivity.
                </span>
              </Label>
              <Switch
                id="s-calm"
                checked={settings.calmMode}
                onCheckedChange={(checked) => updateSettings({ calmMode: checked })}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="s-dense" className="text-xs leading-snug">
                <span className="font-semibold text-foreground block">Compact Message Density</span>
                <span className="text-muted-foreground font-normal">
                  Show more threads and messages per screen.
                </span>
              </Label>
              <Switch
                id="s-dense"
                checked={settings.compactDensity}
                onCheckedChange={(checked) => updateSettings({ compactDensity: checked })}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="s-badges" className="text-xs leading-snug">
                <span className="font-semibold text-foreground block">Show Protocol Badges in Inbox</span>
                <span className="text-muted-foreground font-normal">
                  Always pairs icons with text labels for color-vision accessibility.
                </span>
              </Label>
              <Switch
                id="s-badges"
                checked={settings.showRouteBadges}
                onCheckedChange={(checked) => updateSettings({ showRouteBadges: checked })}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="s-enter" className="text-xs leading-snug">
                <span className="font-semibold text-foreground block">Press Enter to Send</span>
                <span className="text-muted-foreground font-normal">
                  Use Shift+Enter for a newline inside the message composer.
                </span>
              </Label>
              <Switch
                id="s-enter"
                checked={settings.enterToSend}
                onCheckedChange={(checked) => updateSettings({ enterToSend: checked })}
              />
            </div>
          </div>

          <div className="pt-3 border-t border-border-subtle space-y-2.5">
            <h3 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Active Palette Tokens (WCAG 2.2 AA/AAA Verified)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {SWATCHES.map((s) => (
                <div
                  key={s.token}
                  className="flex items-center gap-2.5 rounded-md border border-border-subtle bg-surface-raised p-2 text-[11px]"
                >
                  <span
                    className="h-7 w-7 rounded-md border border-black/15 shrink-0"
                    style={{ backgroundColor: s.hex }}
                  />
                  <div className="min-w-0">
                    <div className="font-semibold text-foreground truncate">{s.name}</div>
                    <div className="font-mono text-muted-foreground">
                      {s.hex} • {s.contrast}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Data Management */}
        <section className="nexus-card p-5 space-y-3">
          <h2 className="text-sm font-semibold text-foreground">Local Workspace Data</h2>
          <p className="text-xs text-muted-foreground">
            All chats, contacts, handles, and settings live locally in your browser. Export a JSON
            backup anytime or restore onto another device.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="border-input" onClick={handleExport}>
              <Download className="h-4 w-4 mr-1.5" />
              Export Backup
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={handleImport}
            />
            <Button
              variant="outline"
              className="border-input"
              onClick={() => fileRef.current?.click()}
            >
              <Upload className="h-4 w-4 mr-1.5" />
              Import Backup
            </Button>
            <Button
              variant="ghost"
              className="text-danger hover:bg-danger-subtle hover:text-danger ml-auto"
              onClick={resetWorkspace}
            >
              <RotateCcw className="h-4 w-4 mr-1.5" />
              Reset Demo Data
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default SettingsView;
