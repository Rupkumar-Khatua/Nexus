import React, { useMemo, useState } from "react";
import {
  Search,
  UserPlus,
  MessageSquare,
  Video,
  ShieldCheck,
  Ban,
  Trash2,
  MapPin,
  Plus,
  X,
} from "lucide-react";
import { useNexus, SUPPORTED_PROTOCOLS } from "@/context/NexusContext";
import { ContactHandle, ProtocolId } from "@/types";
import { parseAddress, PROTOCOL_META } from "@/lib/interop";
import ProtocolBadge from "@/components/ProtocolBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const ContactsView: React.FC = () => {
  const {
    contacts,
    addContact,
    updateContact,
    deleteContact,
    openConversationForContact,
    setPrefillVideoRoom,
    setActiveView,
  } = useNexus();

  const [query, setQuery] = useState("");
  const [protoFilter, setProtoFilter] = useState<ProtocolId | "all">("all");
  const [dialogOpen, setDialogOpen] = useState(false);

  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [region, setRegion] = useState("");
  const [handleInput, setHandleInput] = useState("");
  const [handles, setHandles] = useState<ContactHandle[]>([]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return contacts.filter((c) => {
      if (protoFilter !== "all" && !c.handles.some((h) => h.protocol === protoFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.role || "").toLowerCase().includes(q) ||
        c.handles.some((h) => h.address.toLowerCase().includes(q))
      );
    });
  }, [contacts, protoFilter, query]);

  const handleAddDraftHandle = () => {
    if (!handleInput.trim()) return;
    const parsed = parseAddress(handleInput);
    setHandles((prev) => [
      ...prev,
      { protocol: parsed.protocol, address: parsed.normalized, verified: false },
    ]);
    setHandleInput("");
  };

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const finalHandles =
      handles.length > 0
        ? handles
        : handleInput.trim()
        ? [{ protocol: parseAddress(handleInput).protocol, address: handleInput.trim() }]
        : [{ protocol: "matrix" as ProtocolId, address: `@${name.toLowerCase().replace(/\s+/g, ".")}:nexus.local` }];

    addContact({
      name: name.trim(),
      role: role.trim() || undefined,
      region: region.trim() || undefined,
      status: "online",
      handles: finalHandles,
      primaryProtocol: finalHandles[0].protocol,
      encryptionVerified: false,
    });

    setName("");
    setRole("");
    setRegion("");
    setHandleInput("");
    setHandles([]);
    setDialogOpen(false);
  };

  return (
    <div className="h-full overflow-y-auto bg-background p-4 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Contacts</h1>
            <p className="text-sm text-muted-foreground mt-1">
              One person, multiple reachable handles — Matrix, Email, SIP, WhatsApp Bridge, and
              Telegram.
            </p>
          </div>
          <Button
            onClick={() => setDialogOpen(true)}
            className="bg-cta hover:bg-cta-hover text-cta-foreground"
          >
            <UserPlus className="h-4 w-4 mr-1.5" />
            Add Contact
          </Button>
        </header>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, role, or handle…"
              className="pl-8 bg-surface border-input"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setProtoFilter("all")}
              className={cn(
                "px-2.5 py-1 rounded-full text-xs font-medium border whitespace-nowrap",
                protoFilter === "all"
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-surface text-muted-foreground border-border-subtle"
              )}
            >
              All ({contacts.length})
            </button>
            {SUPPORTED_PROTOCOLS.slice(0, 6).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setProtoFilter(p)}
                className={cn(
                  "px-2.5 py-1 rounded-full text-xs font-medium border whitespace-nowrap",
                  protoFilter === p
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-surface text-muted-foreground border-border-subtle"
                )}
              >
                {PROTOCOL_META[p].shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c) => (
            <article
              key={c.id}
              className={cn(
                "nexus-card p-5 flex flex-col gap-3",
                c.blocked && "opacity-65 bg-danger-subtle/20 border-danger/30"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary font-semibold text-sm border border-primary/20">
                    {c.avatarInitials}
                    <span
                      className={cn(
                        "absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-surface",
                        c.status === "online"
                          ? "bg-success"
                          : c.status === "away"
                          ? "bg-warning"
                          : "bg-muted-foreground"
                      )}
                      aria-label={`Status: ${c.status}`}
                    />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-foreground truncate flex items-center gap-1.5">
                      {c.name}
                      {c.encryptionVerified && (
                        <ShieldCheck
                          className="h-3.5 w-3.5 text-success shrink-0"
                          aria-label="Encryption verified"
                        />
                      )}
                    </h2>
                    <p className="text-xs text-muted-foreground truncate">
                      {c.role || "Federated contact"}
                    </p>
                  </div>
                </div>
                {c.blocked && (
                  <span className="rounded-full bg-danger-subtle text-danger px-2 py-0.5 text-[11px] font-medium">
                    Blocked
                  </span>
                )}
              </div>

              {c.region && (
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>{c.region}</span>
                </div>
              )}

              <div className="space-y-1.5 flex-1">
                {c.handles.map((h, i) => (
                  <div
                    key={`${h.address}-${i}`}
                    className="flex items-center justify-between gap-2 rounded-md bg-surface-raised px-2.5 py-1.5 text-xs border border-border-subtle"
                  >
                    <span className="font-handle text-foreground truncate">{h.address}</span>
                    <ProtocolBadge protocol={h.protocol} compact />
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-border-subtle">
                <Button
                  size="sm"
                  className="flex-1 bg-primary hover:bg-primary-hover text-primary-foreground"
                  onClick={() => openConversationForContact(c)}
                  disabled={c.blocked}
                >
                  <MessageSquare className="h-3.5 w-3.5 mr-1.5" />
                  Chat
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-input"
                  disabled={c.blocked}
                  onClick={() => {
                    setPrefillVideoRoom(
                      `nexus-${c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`
                    );
                    setActiveView("video");
                  }}
                >
                  <Video className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-muted-foreground hover:text-warning"
                  onClick={() => updateContact(c.id, { blocked: !c.blocked })}
                  aria-label={c.blocked ? `Unblock ${c.name}` : `Block ${c.name}`}
                  title={c.blocked ? "Unblock contact" : "Block contact"}
                >
                  <Ban className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-muted-foreground hover:text-danger"
                  onClick={() => deleteContact(c.id)}
                  aria-label={`Delete ${c.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Add Contact Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Interoperable Contact</DialogTitle>
            <DialogDescription>
              Attach one or more handles (Matrix, Email, SIP, WhatsApp, Telegram) to a single card.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveContact} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="c-name">Full Name</Label>
              <Input
                id="c-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="e.g., Ananya Bose"
                className="border-input"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="c-role">Role</Label>
                <Input
                  id="c-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Engineer"
                  className="border-input"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="c-region">Location</Label>
                <Input
                  id="c-region"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  placeholder="Hyderabad, IN"
                  className="border-input"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-handle">Add Handle(s)</Label>
              <div className="flex gap-2">
                <Input
                  id="c-handle"
                  value={handleInput}
                  onChange={(e) => setHandleInput(e.target.value)}
                  placeholder="@ananya:matrix.org or email"
                  className="font-handle border-input"
                />
                <Button type="button" variant="outline" onClick={handleAddDraftHandle}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {handles.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {handles.map((h, i) => (
                    <span
                      key={`${h.address}-${i}`}
                      className="inline-flex items-center gap-1 rounded-full bg-surface-raised border border-border-subtle px-2 py-0.5 text-xs font-handle"
                    >
                      {h.address}
                      <button
                        type="button"
                        onClick={() => setHandles((prev) => prev.filter((_, idx) => idx !== i))}
                        aria-label="Remove handle"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-cta hover:bg-cta-hover text-cta-foreground">
                Save Contact
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ContactsView;
