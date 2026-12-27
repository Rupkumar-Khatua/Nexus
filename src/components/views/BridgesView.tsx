import React, { useState } from "react";
import {
  Plus,
  Trash2,
  ExternalLink,
  CheckCircle2,
  Terminal,
  RefreshCcw,
  Unplug,
  Server,
  AlertCircle,
  Copy,
  Check,
  Info,
} from "lucide-react";
import { useNexus } from "@/context/NexusContext";
import { BRIDGE_SETUP_GUIDES, PLATFORM_CATALOG } from "@/data/platforms";
import { Platform } from "@/types";
import {
  matrixFetchRooms,
  matrixLoginPassword,
  matrixVerifyToken,
} from "@/lib/matrixClient";
import ProtocolBadge from "@/components/ProtocolBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";

const STRATEGY_LABEL: Record<Platform["strategy"], string> = {
  "native-p2p": "Browser P2P Native",
  "matrix-api": "Real Matrix API",
  "matrix-bridge": "Matrix Bridge + Web",
  "jitsi-embed": "Open Video Embed",
  "external-launch": "Secure External Launch",
};

const BridgesView: React.FC = () => {
  const {
    platforms,
    addPlatform,
    removePlatform,
    togglePlatformConnected,
    matrixConn,
    setMatrixConn,
    importMatrixRooms,
    setActiveView,
  } = useNexus();
  const { toast } = useToast();

  // Real Matrix Homeserver Connector state
  const [homeserver, setHomeserver] = useState(matrixConn?.homeserverUrl || "https://matrix.org");
  const [authMode, setAuthMode] = useState<"token" | "password">("token");
  const [accessToken, setAccessToken] = useState(matrixConn?.accessToken || "");
  const [mxUser, setMxUser] = useState("");
  const [mxPassword, setMxPassword] = useState("");
  const [mxLoading, setMxLoading] = useState(false);
  const [mxError, setMxError] = useState<string | null>(null);

  // Add endpoint modal
  const [addOpen, setAddOpen] = useState(false);
  const [selectedCatalog, setSelectedCatalog] = useState<Platform | null>(null);
  const [customUrl, setCustomUrl] = useState("");
  const [customName, setCustomName] = useState("");
  const [guideOpen, setGuideOpen] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const handleMatrixConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setMxError(null);
    setMxLoading(true);
    try {
      let token = accessToken.trim();
      let userId = "";

      if (authMode === "password") {
        if (!mxUser.trim() || !mxPassword) {
          throw new Error("Enter both your Matrix username and password.");
        }
        const res = await matrixLoginPassword(homeserver, mxUser, mxPassword);
        token = res.access_token;
        userId = res.user_id;
        setAccessToken(token);
        setMxPassword("");
      } else {
        if (!token) throw new Error("Paste a valid Matrix access token.");
        const who = await matrixVerifyToken(homeserver, token);
        userId = who.user_id;
      }

      const rooms = await matrixFetchRooms(homeserver, token);
      importMatrixRooms(rooms);
      setMatrixConn({
        homeserverUrl: homeserver.trim(),
        userId,
        accessToken: token,
        connected: true,
        lastSyncAt: new Date().toISOString(),
        roomCount: rooms.length,
      });

      toast({
        title: "Connected to Matrix homeserver",
        description: `Signed in as ${userId}. Imported ${rooms.length} room(s) into Inbox.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not connect to homeserver.";
      setMxError(msg);
      toast({ title: "Matrix connection failed", description: msg, variant: "destructive" });
    } finally {
      setMxLoading(false);
    }
  };

  const handleMatrixSync = async () => {
    if (!matrixConn?.accessToken) return;
    setMxLoading(true);
    setMxError(null);
    try {
      const rooms = await matrixFetchRooms(matrixConn.homeserverUrl, matrixConn.accessToken);
      importMatrixRooms(rooms);
      setMatrixConn({
        ...matrixConn,
        lastSyncAt: new Date().toISOString(),
        roomCount: rooms.length,
      });
      toast({ title: "Matrix rooms synced", description: `Synced ${rooms.length} room(s).` });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sync failed.";
      setMxError(msg);
    } finally {
      setMxLoading(false);
    }
  };

  const handleConfirmAdd = () => {
    if (!selectedCatalog) return;
    const urlToUse = customUrl.trim() || selectedCatalog.url;
    if (!urlToUse) {
      toast({
        title: "URL required",
        description: "Please enter a valid endpoint URL (e.g., https://meet.jit.si/my-room).",
        variant: "destructive",
      });
      return;
    }
    try {
      new URL(urlToUse);
    } catch {
      if (!urlToUse.startsWith("sip:") && !urlToUse.startsWith("webrtc:")) {
        toast({
          title: "Invalid URL",
          description: "Include https://, sip:, or webrtc:// at the start.",
          variant: "destructive",
        });
        return;
      }
    }

    const ok = addPlatform({
      ...selectedCatalog,
      id: selectedCatalog.id === "custom" ? `custom-${Date.now()}` : selectedCatalog.id,
      name: customName.trim() || selectedCatalog.name,
      url: urlToUse,
    });
    if (ok) {
      setAddOpen(false);
      setSelectedCatalog(null);
      setCustomUrl("");
      setCustomName("");
    }
  };

  const openEndpoint = (p: Platform) => {
    if (p.strategy === "native-p2p" || p.strategy === "jitsi-embed") {
      setActiveView("video");
      return;
    }
    if (p.url) {
      window.open(p.url, "_blank", "noopener,noreferrer");
    }
  };

  const activeGuide = guideOpen ? BRIDGE_SETUP_GUIDES[guideOpen] : null;

  return (
    <div className="h-full overflow-y-auto bg-background p-4 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Protocols &amp; Bridges
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Connect a real Matrix homeserver, configure self-hosted bridges, or launch web apps
              safely without broken iframe embeds.
            </p>
          </div>
          <Button
            onClick={() => setAddOpen(true)}
            className="bg-cta hover:bg-cta-hover text-cta-foreground"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Add Endpoint
          </Button>
        </header>

        {/* Honest note explaining why iframes were replaced */}
        <div className="rounded-lg border border-info/30 bg-info-subtle/60 px-4 py-3 text-xs text-foreground flex items-start gap-2.5">
          <Info className="h-4 w-4 text-info shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Why Nexus no longer traps you in blank iframes:</strong> WhatsApp, Discord,
            Telegram, and Instagram block browser framing via <code>X-Frame-Options</code>. Real
            interoperability uses open federation APIs (like Matrix below) or self-hosted bridges
            (<code>mautrix-*</code>) — plus safe one-click web launchers.
          </p>
        </div>

        {/* Real Matrix Homeserver Connector */}
        <section className="nexus-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-subtle text-primary border border-primary/20">
                <Server className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Live Matrix Homeserver Connection
                </h2>
                <p className="text-xs text-muted-foreground">
                  Authenticates directly via <code>/_matrix/client/v3/</code> from your browser (zero
                  intermediary server).
                </p>
              </div>
            </div>
            {matrixConn?.connected && (
              <span className="inline-flex items-center gap-1 rounded-full bg-success-subtle text-success border border-success/30 px-2.5 py-0.5 text-xs font-medium">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Connected: {matrixConn.userId}
              </span>
            )}
          </div>

          {matrixConn?.connected ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface-raised p-4 border border-border-subtle">
              <div className="text-xs space-y-1">
                <div className="font-medium text-foreground">
                  Homeserver: <span className="font-handle">{matrixConn.homeserverUrl}</span>
                </div>
                <div className="text-muted-foreground">
                  Rooms synced: {matrixConn.roomCount ?? 0}
                  {matrixConn.lastSyncAt &&
                    ` • Last sync ${new Date(matrixConn.lastSyncAt).toLocaleTimeString()}`}
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleMatrixSync} disabled={mxLoading}>
                  <RefreshCcw className="h-3.5 w-3.5 mr-1.5" />
                  Sync Rooms
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    setMatrixConn(null);
                    setAccessToken("");
                    toast({ title: "Disconnected from Matrix homeserver" });
                  }}
                >
                  <Unplug className="h-3.5 w-3.5 mr-1.5" />
                  Disconnect
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleMatrixConnect} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="mx-hs">Homeserver URL</Label>
                  <Input
                    id="mx-hs"
                    value={homeserver}
                    onChange={(e) => setHomeserver(e.target.value)}
                    placeholder="https://matrix.org"
                    className="font-handle border-input"
                  />
                </div>
                <Tabs
                  value={authMode}
                  onValueChange={(v) => setAuthMode(v as "token" | "password")}
                >
                  <TabsList className="grid grid-cols-2 bg-surface-raised">
                    <TabsTrigger value="token">Access Token</TabsTrigger>
                    <TabsTrigger value="password">Username / Password</TabsTrigger>
                  </TabsList>
                  <TabsContent value="token" className="mt-2 space-y-1.5">
                    <Input
                      type="password"
                      value={accessToken}
                      onChange={(e) => setAccessToken(e.target.value)}
                      placeholder="syt_..."
                      className="font-handle border-input"
                      aria-label="Matrix access token"
                    />
                  </TabsContent>
                  <TabsContent value="password" className="mt-2 grid grid-cols-2 gap-2">
                    <Input
                      value={mxUser}
                      onChange={(e) => setMxUser(e.target.value)}
                      placeholder="@you:matrix.org"
                      className="font-handle border-input"
                      aria-label="Matrix username"
                    />
                    <Input
                      type="password"
                      value={mxPassword}
                      onChange={(e) => setMxPassword(e.target.value)}
                      placeholder="Password"
                      className="border-input"
                      aria-label="Matrix password"
                    />
                  </TabsContent>
                </Tabs>
              </div>

              {mxError && (
                <div className="flex items-start gap-2 rounded-md border border-danger/30 bg-danger-subtle px-3 py-2 text-xs text-danger">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{mxError}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-muted-foreground">
                  Token is stored only in this browser&apos;s local storage and sent only to your
                  chosen homeserver.
                </span>
                <Button
                  type="submit"
                  disabled={mxLoading}
                  className="bg-primary hover:bg-primary-hover text-primary-foreground"
                >
                  {mxLoading ? "Verifying…" : "Verify & Sync Rooms"}
                </Button>
              </div>
            </form>
          )}
        </section>

        {/* Connected Endpoints Grid */}
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-foreground">
            Connected Endpoints ({platforms.length})
          </h2>
          {platforms.length === 0 ? (
            <div className="nexus-card p-8 text-center space-y-2">
              <p className="text-sm font-medium text-foreground">No endpoints configured yet</p>
              <Button size="sm" onClick={() => setAddOpen(true)}>
                Add your first protocol or bridge
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {platforms.map((p) => {
                const hasGuide = Boolean(BRIDGE_SETUP_GUIDES[p.id]);
                return (
                  <article key={p.id} className="nexus-card p-4 flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-semibold text-foreground truncate">
                            {p.name}
                          </h3>
                        </div>
                        <ProtocolBadge protocol={p.protocol} compact />
                      </div>
                      <Switch
                        checked={p.connected !== false}
                        onCheckedChange={() => togglePlatformConnected(p.id)}
                        aria-label={`Toggle ${p.name}`}
                      />
                    </div>

                    <p className="text-xs text-muted-foreground leading-relaxed flex-1">
                      {p.description}
                    </p>

                    <div className="text-[11px] text-muted-foreground flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 pt-2 border-t border-border-subtle">
                      <span className="font-medium text-foreground">
                        {STRATEGY_LABEL[p.strategy]}
                      </span>
                      {p.bridgeSpec && <span className="font-mono text-[11px]">{p.bridgeSpec}</span>}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 border-input"
                        onClick={() => openEndpoint(p)}
                      >
                        <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                        {p.strategy === "native-p2p" || p.strategy === "jitsi-embed"
                          ? "Open Call Hub"
                          : "Launch"}
                      </Button>
                      {hasGuide && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-input"
                          onClick={() => setGuideOpen(p.id)}
                          title="View self-hosted bridge setup"
                        >
                          <Terminal className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-danger"
                        onClick={() => removePlatform(p.id)}
                        aria-label={`Remove ${p.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Add Endpoint Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedCatalog ? `Configure ${selectedCatalog.name}` : "Add Protocol or Bridge"}
            </DialogTitle>
            <DialogDescription>
              {selectedCatalog
                ? selectedCatalog.description
                : "Select an open federation standard, video room, or bridged messaging app."}
            </DialogDescription>
          </DialogHeader>

          {!selectedCatalog ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 py-2">
              {PLATFORM_CATALOG.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedCatalog(item);
                    setCustomUrl(item.url);
                    setCustomName(item.name);
                  }}
                  className="nexus-card-interactive p-3.5 text-left space-y-2"
                >
                  <ProtocolBadge protocol={item.protocol} compact />
                  <div className="text-sm font-semibold text-foreground">{item.name}</div>
                  <p className="text-[11px] text-muted-foreground line-clamp-2">
                    {item.description}
                  </p>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor="ep-name">Display Name</Label>
                <Input
                  id="ep-name"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="border-input"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ep-url">Endpoint URL / URI</Label>
                <Input
                  id="ep-url"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="https://... or sip:... or webrtc://..."
                  className="font-handle border-input"
                />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setSelectedCatalog(null)}>
                  Back
                </Button>
                <Button
                  onClick={handleConfirmAdd}
                  className="bg-cta hover:bg-cta-hover text-cta-foreground"
                >
                  Add Endpoint
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Bridge Setup Guide Dialog */}
      <Dialog open={Boolean(activeGuide)} onOpenChange={(o) => !o && setGuideOpen(null)}>
        <DialogContent className="sm:max-w-lg">
          {activeGuide && (
            <>
              <DialogHeader>
                <DialogTitle>{activeGuide.title}</DialogTitle>
                <DialogDescription>{activeGuide.summary}</DialogDescription>
              </DialogHeader>
              <div className="space-y-3 py-2">
                <div className="rounded-lg bg-sidebar text-sidebar-foreground p-3 font-mono text-xs flex items-center justify-between gap-2 overflow-x-auto">
                  <code className="whitespace-nowrap">{activeGuide.command}</code>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-sidebar-foreground shrink-0 hover:bg-sidebar-accent"
                    onClick={() => {
                      void navigator.clipboard.writeText(activeGuide.command);
                      setCopiedCmd(true);
                      window.setTimeout(() => setCopiedCmd(false), 1500);
                    }}
                    aria-label="Copy Docker command"
                  >
                    {copiedCmd ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  </Button>
                </div>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => window.open(activeGuide.docsUrl, "_blank", "noopener,noreferrer")}
                >
                  <ExternalLink className="h-4 w-4 mr-1.5" />
                  Read Official Bridge Docs
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BridgesView;
