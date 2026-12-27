import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  ActiveView,
  AppSettings,
  Contact,
  Conversation,
  MatrixConnection,
  Message,
  MessageAttachment,
  NotificationItem,
  Platform,
  ProtocolId,
  UnknownSenderAlert,
  UserIdentity,
  WorkspaceBackup,
} from "@/types";
import { DEFAULT_CONNECTED_PLATFORMS } from "@/data/platforms";
import {
  DEFAULT_IDENTITY,
  DEFAULT_SETTINGS,
  SEED_ALERTS,
  SEED_CONTACTS,
  SEED_CONVERSATIONS,
  SEED_MESSAGES,
  SEED_NOTIFICATIONS,
} from "@/data/seed";
import {
  assessSenderRisk,
  buildRouteHops,
  computeFingerprint,
  parseAddress,
  PROTOCOL_META,
} from "@/lib/interop";
import { loadJson, removeKey, saveJson, STORAGE_KEYS } from "@/lib/storage";
import { matrixSendMessage } from "@/lib/matrixClient";
import { useToast } from "@/components/ui/use-toast";

const CHANNEL_NAME = "nexus-interop-v2";

interface BroadcastPayload {
  kind: "chat_message" | "typing";
  tabId: string;
  conversationId: string;
  message?: Message;
  senderName?: string;
}

interface NexusContextValue {
  activeView: ActiveView;
  setActiveView: (v: ActiveView) => void;
  platforms: Platform[];
  addPlatform: (p: Platform) => boolean;
  removePlatform: (id: string) => void;
  togglePlatformConnected: (id: string) => void;
  contacts: Contact[];
  addContact: (c: Omit<Contact, "id" | "avatarInitials">) => Contact;
  updateContact: (id: string, patch: Partial<Contact>) => void;
  deleteContact: (id: string) => void;
  conversations: Conversation[];
  activeConversationId: string | null;
  setActiveConversationId: (id: string | null) => void;
  startConversationWithHandle: (rawHandle: string, title?: string) => Conversation;
  openConversationForContact: (contact: Contact) => Conversation;
  togglePinConversation: (id: string) => void;
  toggleMuteConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
  markConversationRead: (id: string) => void;
  messages: Message[];
  sendMessage: (
    conversationId: string,
    content: string,
    options?: { replyToId?: string; attachments?: MessageAttachment[] }
  ) => Promise<void>;
  toggleReaction: (messageId: string, emoji: string) => void;
  typingConversations: Record<string, string>;
  notifyTyping: (conversationId: string) => void;
  alerts: UnknownSenderAlert[];
  resolveAlert: (id: string, decision: "allowed" | "blocked") => void;
  runSecurityScan: (handle: string, preview: string) => UnknownSenderAlert;
  notifications: NotificationItem[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  identity: UserIdentity;
  updateIdentity: (patch: Partial<UserIdentity>) => void;
  regenerateFingerprint: () => Promise<void>;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  matrixConn: MatrixConnection | null;
  setMatrixConn: (c: MatrixConnection | null) => void;
  importMatrixRooms: (rooms: Array<{ roomId: string; name: string; lastMessage?: string; lastSender?: string; lastTimestamp?: number }>) => void;
  totalUnread: number;
  pendingAlertCount: number;
  unreadNotifications: number;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  exportBackupData: () => WorkspaceBackup;
  importBackupData: (backup: WorkspaceBackup) => void;
  resetWorkspace: () => void;
  prefillVideoRoom: string | null;
  setPrefillVideoRoom: (room: string | null) => void;
  openCallForConversation: (conv: Conversation) => void;
}

const NexusContext = createContext<NexusContextValue | null>(null);

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "NX";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const NexusProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useToast();
  const tabIdRef = useRef(`tab_${Math.random().toString(36).slice(2, 10)}`);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const [activeView, setActiveView] = useState<ActiveView>("inbox");
  const [searchOpen, setSearchOpen] = useState(false);
  const [prefillVideoRoom, setPrefillVideoRoom] = useState<string | null>(null);

  const [platforms, setPlatforms] = useState<Platform[]>(() =>
    loadJson<Platform[]>(STORAGE_KEYS.platforms, DEFAULT_CONNECTED_PLATFORMS)
  );
  const [contacts, setContacts] = useState<Contact[]>(() =>
    loadJson<Contact[]>(STORAGE_KEYS.contacts, SEED_CONTACTS)
  );
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadJson<Conversation[]>(STORAGE_KEYS.conversations, SEED_CONVERSATIONS)
  );
  const [activeConversationId, setActiveConversationId] = useState<string | null>(() => {
    const initial = loadJson<Conversation[]>(STORAGE_KEYS.conversations, SEED_CONVERSATIONS);
    return initial[0]?.id ?? null;
  });
  const [messages, setMessages] = useState<Message[]>(() =>
    loadJson<Message[]>(STORAGE_KEYS.messages, SEED_MESSAGES)
  );
  const [alerts, setAlerts] = useState<UnknownSenderAlert[]>(() =>
    loadJson<UnknownSenderAlert[]>(STORAGE_KEYS.alerts, SEED_ALERTS)
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadJson<NotificationItem[]>(STORAGE_KEYS.notifications, SEED_NOTIFICATIONS)
  );
  const [identity, setIdentity] = useState<UserIdentity>(() =>
    loadJson<UserIdentity>(STORAGE_KEYS.identity, DEFAULT_IDENTITY)
  );
  const [settings, setSettings] = useState<AppSettings>(() =>
    loadJson<AppSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS)
  );
  const [matrixConn, setMatrixConnState] = useState<MatrixConnection | null>(() =>
    loadJson<MatrixConnection | null>(STORAGE_KEYS.matrix, null)
  );
  const [typingConversations, setTypingConversations] = useState<Record<string, string>>({});

  // Remove legacy broken key once migrated
  useEffect(() => {
    removeKey(STORAGE_KEYS.legacyPlatforms);
  }, []);

  // Persist cleanly (no icon components serialized!)
  useEffect(() => saveJson(STORAGE_KEYS.platforms, platforms), [platforms]);
  useEffect(() => saveJson(STORAGE_KEYS.contacts, contacts), [contacts]);
  useEffect(() => saveJson(STORAGE_KEYS.conversations, conversations), [conversations]);
  useEffect(() => saveJson(STORAGE_KEYS.messages, messages), [messages]);
  useEffect(() => saveJson(STORAGE_KEYS.alerts, alerts), [alerts]);
  useEffect(() => saveJson(STORAGE_KEYS.notifications, notifications), [notifications]);
  useEffect(() => saveJson(STORAGE_KEYS.identity, identity), [identity]);
  useEffect(() => saveJson(STORAGE_KEYS.settings, settings), [settings]);

  const setMatrixConn = useCallback((conn: MatrixConnection | null) => {
    setMatrixConnState(conn);
    if (conn) saveJson(STORAGE_KEYS.matrix, conn);
    else removeKey(STORAGE_KEYS.matrix);
  }, []);

  // Apply ChromaMind theme + sensory-friendly Calm Mode
  useEffect(() => {
    const root = document.documentElement;
    const prefersDark =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-color-scheme: dark)").matches;
    const useDark =
      settings.theme === "dark" || (settings.theme === "system" && prefersDark);

    root.classList.toggle("dark", useDark);
    root.classList.toggle("calm", settings.calmMode);
  }, [settings.theme, settings.calmMode]);

  // Global Cmd/Ctrl + K search shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Real cross-tab messaging via BroadcastChannel (zero server required)
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const ch = new BroadcastChannel(CHANNEL_NAME);
    channelRef.current = ch;

    ch.onmessage = (event: MessageEvent<BroadcastPayload>) => {
      const payload = event.data;
      if (!payload || payload.tabId === tabIdRef.current) return;

      if (payload.kind === "typing" && payload.senderName) {
        setTypingConversations((prev) => ({
          ...prev,
          [payload.conversationId]: payload.senderName!,
        }));
        window.setTimeout(() => {
          setTypingConversations((prev) => {
            const next = { ...prev };
            delete next[payload.conversationId];
            return next;
          });
        }, 2500);
      }

      if (payload.kind === "chat_message" && payload.message) {
        const incoming: Message = {
          ...payload.message,
          senderId: "peer-tab",
          senderName: `${payload.message.senderName} (Live Tab)`,
          status: "delivered",
          viaBroadcast: true,
        };
        setMessages((prev) =>
          prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
        );
        setConversations((prev) =>
          prev.map((c) =>
            c.id === incoming.conversationId
              ? {
                  ...c,
                  lastMessageAt: incoming.timestamp,
                  unreadCount: c.id === activeConversationId ? 0 : c.unreadCount + 1,
                }
              : c
          )
        );
        setNotifications((prev) => [
          {
            id: `n-${Date.now()}`,
            type: "message",
            title: `Live message in ${incoming.senderName}`,
            body: incoming.content.slice(0, 120),
            timestamp: incoming.timestamp,
            read: false,
            conversationId: incoming.conversationId,
            protocol: incoming.protocol,
          },
          ...prev,
        ]);
      }
    };

    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, [activeConversationId]);

  const addPlatform = useCallback(
    (platform: Platform) => {
      const exists = platforms.some(
        (p) => p.id === platform.id && (platform.id !== "custom" || p.url === platform.url)
      );
      if (exists) {
        toast({
          title: "Endpoint already added",
          description: `${platform.name} is already in your workspace.`,
          variant: "destructive",
        });
        return false;
      }
      setPlatforms((prev) => [...prev, { ...platform, connected: true }]);
      toast({
        title: "Endpoint connected",
        description: `${platform.name} is now available in your hub.`,
      });
      return true;
    },
    [platforms, toast]
  );

  const removePlatform = useCallback(
    (id: string) => {
      setPlatforms((prev) => prev.filter((p) => p.id !== id));
      toast({ title: "Endpoint removed", description: "You can re-add it anytime from Bridges." });
    },
    [toast]
  );

  const togglePlatformConnected = useCallback((id: string) => {
    setPlatforms((prev) =>
      prev.map((p) => (p.id === id ? { ...p, connected: !p.connected } : p))
    );
  }, []);

  const addContact = useCallback(
    (input: Omit<Contact, "id" | "avatarInitials">) => {
      const newContact: Contact = {
        ...input,
        id: `c-${Date.now()}`,
        avatarInitials: makeInitials(input.name),
      };
      setContacts((prev) => [newContact, ...prev]);
      toast({ title: "Contact saved", description: `${newContact.name} added to your directory.` });
      return newContact;
    },
    [toast]
  );

  const updateContact = useCallback((id: string, patch: Partial<Contact>) => {
    setContacts((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              ...patch,
              avatarInitials: patch.name ? makeInitials(patch.name) : c.avatarInitials,
            }
          : c
      )
    );
  }, []);

  const deleteContact = useCallback(
    (id: string) => {
      setContacts((prev) => prev.filter((c) => c.id !== id));
      toast({ title: "Contact deleted" });
    },
    [toast]
  );

  const startConversationWithHandle = useCallback(
    (rawHandle: string, customTitle?: string): Conversation => {
      const parsed = parseAddress(rawHandle, identity.handle);
      const existing = conversations.find(
        (c) => c.participantHandle.toLowerCase() === parsed.normalized.toLowerCase()
      );
      if (existing) {
        setActiveConversationId(existing.id);
        setActiveView("inbox");
        return existing;
      }

      const meta = PROTOCOL_META[parsed.protocol];
      const title =
        customTitle?.trim() ||
        parsed.userPart.replace(/^[@+]/, "") ||
        parsed.normalized;

      const conv: Conversation = {
        id: `conv-${Date.now()}`,
        title,
        subtitle: `Routed via ${meta.label}`,
        participantHandle: parsed.normalized,
        protocol: parsed.protocol,
        isGroup: false,
        pinned: false,
        muted: false,
        unreadCount: 0,
        lastMessageAt: new Date().toISOString(),
        encryptionSpec: meta.encryption,
        bridgeLabel: meta.shortLabel,
      };

      const welcomeSys: Message = {
        id: `m-sys-${Date.now()}`,
        conversationId: conv.id,
        senderId: "system",
        senderName: "Nexus Router",
        senderHandle: "router@nexus.local",
        protocol: parsed.protocol,
        content: `Route established for **${parsed.normalized}**. ${parsed.summary}`,
        timestamp: new Date().toISOString(),
        status: "delivered",
        encrypted: true,
        encryptionSpec: meta.encryption,
        routeHops: parsed.hops,
        isSystem: true,
      };

      setConversations((prev) => [conv, ...prev]);
      setMessages((prev) => [...prev, welcomeSys]);
      setActiveConversationId(conv.id);
      setActiveView("inbox");
      return conv;
    },
    [conversations, identity.handle]
  );

  const openConversationForContact = useCallback(
    (contact: Contact) => {
      const existing = conversations.find((c) => c.contactId === contact.id);
      if (existing) {
        setActiveConversationId(existing.id);
        setActiveView("inbox");
        return existing;
      }
      const primary =
        contact.handles.find((h) => h.protocol === contact.primaryProtocol) ||
        contact.handles[0];
      const conv = startConversationWithHandle(
        primary?.address || `@${contact.name.toLowerCase().replace(/\s+/g, ".")}:nexus.local`,
        contact.name
      );
      setConversations((prev) =>
        prev.map((c) => (c.id === conv.id ? { ...c, contactId: contact.id } : c))
      );
      return conv;
    },
    [conversations, startConversationWithHandle]
  );

  const togglePinConversation = useCallback((id: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c))
    );
  }, []);

  const toggleMuteConversation = useCallback((id: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, muted: !c.muted } : c))
    );
  }, []);

  const deleteConversation = useCallback(
    (id: string) => {
      setConversations((prev) => {
        const next = prev.filter((c) => c.id !== id);
        if (activeConversationId === id) {
          setActiveConversationId(next[0]?.id ?? null);
        }
        return next;
      });
      setMessages((prev) => prev.filter((m) => m.conversationId !== id));
      toast({ title: "Conversation removed" });
    },
    [activeConversationId, toast]
  );

  const markConversationRead = useCallback((id: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
    );
  }, []);

  const notifyTyping = useCallback(
    (conversationId: string) => {
      channelRef.current?.postMessage({
        kind: "typing",
        tabId: tabIdRef.current,
        conversationId,
        senderName: identity.displayName,
      } satisfies BroadcastPayload);
    },
    [identity.displayName]
  );

  const sendMessage = useCallback(
    async (
      conversationId: string,
      content: string,
      options?: { replyToId?: string; attachments?: MessageAttachment[] }
    ) => {
      const conv = conversations.find((c) => c.id === conversationId);
      if (!conv) return;
      const trimmed = content.trim();
      if (!trimmed && (!options?.attachments || options.attachments.length === 0)) return;

      const parsed = parseAddress(conv.participantHandle, identity.handle);
      const msgId = `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const now = new Date().toISOString();

      const msg: Message = {
        id: msgId,
        conversationId,
        senderId: "me",
        senderName: identity.displayName,
        senderHandle: identity.handle,
        protocol: conv.protocol,
        content: trimmed,
        timestamp: now,
        status: "queued",
        encrypted: conv.protocol !== "discord" && conv.protocol !== "slack",
        encryptionSpec: conv.encryptionSpec,
        routeHops: buildRouteHops(conv.protocol, identity.handle, conv.participantHandle, parsed.domainPart),
        replyToId: options?.replyToId,
        attachments: options?.attachments,
      };

      setMessages((prev) => [...prev, msg]);
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId ? { ...c, lastMessageAt: now, unreadCount: 0 } : c
        )
      );

      // Broadcast live to any other open Nexus tab
      channelRef.current?.postMessage({
        kind: "chat_message",
        tabId: tabIdRef.current,
        conversationId,
        message: msg,
      } satisfies BroadcastPayload);

      // If this is a real Matrix room and user connected credentials, send over HTTPS!
      if (conv.matrixRoomId && matrixConn?.connected && matrixConn.accessToken) {
        try {
          await matrixSendMessage(
            matrixConn.homeserverUrl,
            matrixConn.accessToken,
            conv.matrixRoomId,
            trimmed
          );
          setMessages((prev) =>
            prev.map((m) => (m.id === msgId ? { ...m, status: "delivered" } : m))
          );
          return;
        } catch (err) {
          setMessages((prev) =>
            prev.map((m) => (m.id === msgId ? { ...m, status: "failed" } : m))
          );
          toast({
            title: "Matrix send failed",
            description: err instanceof Error ? err.message : "Could not reach homeserver",
            variant: "destructive",
          });
          return;
        }
      }

      // Local progression: queued -> routed -> delivered
      window.setTimeout(() => {
        setMessages((prev) =>
          prev.map((m) => (m.id === msgId && m.status === "queued" ? { ...m, status: "routed" } : m))
        );
      }, 220);

      window.setTimeout(() => {
        setMessages((prev) =>
          prev.map((m) => (m.id === msgId && m.status === "routed" ? { ...m, status: "delivered" } : m))
        );
      }, 650);
    },
    [conversations, identity.displayName, identity.handle, matrixConn, toast]
  );

  const toggleReaction = useCallback((messageId: string, emoji: string) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId) return m;
        const list = m.reactions ? [...m.reactions] : [];
        const idx = list.findIndex((r) => r.emoji === emoji);
        if (idx === -1) {
          list.push({ emoji, count: 1, reactedByMe: true });
        } else {
          const item = list[idx];
          if (item.reactedByMe) {
            if (item.count <= 1) list.splice(idx, 1);
            else list[idx] = { ...item, count: item.count - 1, reactedByMe: false };
          } else {
            list[idx] = { ...item, count: item.count + 1, reactedByMe: true };
          }
        }
        return { ...m, reactions: list };
      })
    );
  }, []);

  const resolveAlert = useCallback(
    (id: string, decision: "allowed" | "blocked") => {
      const target = alerts.find((a) => a.id === id);
      setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, status: decision } : a)));
      if (!target) return;

      if (decision === "allowed") {
        addContact({
          name: target.senderName,
          role: "Verified from Privacy Shield",
          status: "online",
          primaryProtocol: target.protocol,
          encryptionVerified: false,
          handles: [{ protocol: target.protocol, address: target.handle }],
        });
      } else {
        toast({
          title: "Sender blocked",
          description: `${target.handle} can no longer reach your inbox.`,
          variant: "destructive",
        });
      }
    },
    [alerts, addContact, toast]
  );

  const runSecurityScan = useCallback((handle: string, preview: string): UnknownSenderAlert => {
    const parsed = parseAddress(handle, identity.handle);
    const { riskLevel, reasons } = assessSenderRisk(handle, preview);
    const alert: UnknownSenderAlert = {
      id: `alert-${Date.now()}`,
      senderName: parsed.userPart || handle,
      handle,
      protocol: parsed.protocol,
      originNetwork: parsed.domainPart,
      messagePreview: preview,
      timestamp: new Date().toISOString(),
      riskLevel,
      riskReasons: reasons,
      status: "pending",
    };
    setAlerts((prev) => [alert, ...prev]);
    setNotifications((prev) => [
      {
        id: `n-sec-${Date.now()}`,
        type: "security",
        title: `Risk scan: ${riskLevel.toUpperCase()} (${handle})`,
        body: reasons[0] || "Scan complete.",
        timestamp: alert.timestamp,
        read: false,
        protocol: parsed.protocol,
      },
      ...prev,
    ]);
    return alert;
  }, [identity.handle]);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const updateIdentity = useCallback((patch: Partial<UserIdentity>) => {
    setIdentity((prev) => ({ ...prev, ...patch }));
  }, []);

  const regenerateFingerprint = useCallback(async () => {
    const seed = `${identity.handle}|${identity.deviceId}|${Date.now()}`;
    const fp = await computeFingerprint(seed);
    setIdentity((prev) => ({ ...prev, fingerprint: fp }));
    toast({
      title: "Device fingerprint rotated",
      description: `SHA-256: ${fp}`,
    });
  }, [identity.deviceId, identity.handle, toast]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const importMatrixRooms = useCallback(
    (rooms: Array<{ roomId: string; name: string; lastMessage?: string; lastSender?: string; lastTimestamp?: number }>) => {
      if (rooms.length === 0) return;
      setConversations((prev) => {
        const next = [...prev];
        for (const r of rooms) {
          if (next.some((c) => c.matrixRoomId === r.roomId)) continue;
          next.unshift({
            id: `conv-mx-${r.roomId.replace(/[^a-zA-Z0-9]/g, "")}`,
            title: r.name,
            subtitle: `Live Matrix room (${r.roomId})`,
            participantHandle: r.roomId,
            protocol: "matrix",
            isGroup: true,
            pinned: false,
            muted: false,
            unreadCount: 0,
            lastMessageAt: r.lastTimestamp
              ? new Date(r.lastTimestamp).toISOString()
              : new Date().toISOString(),
            encryptionSpec: "Matrix Live API",
            bridgeLabel: "Real Homeserver",
            matrixRoomId: r.roomId,
          });
        }
        return next;
      });
      setMessages((prev) => {
        const next = [...prev];
        for (const r of rooms) {
          const convId = `conv-mx-${r.roomId.replace(/[^a-zA-Z0-9]/g, "")}`;
          if (r.lastMessage && !next.some((m) => m.conversationId === convId && m.content === r.lastMessage)) {
            next.push({
              id: `m-mx-${r.roomId}-${r.lastTimestamp || Date.now()}`,
              conversationId: convId,
              senderId: r.lastSender || "matrix",
              senderName: r.lastSender || "Matrix Peer",
              senderHandle: r.lastSender || r.roomId,
              protocol: "matrix",
              content: r.lastMessage,
              timestamp: r.lastTimestamp ? new Date(r.lastTimestamp).toISOString() : new Date().toISOString(),
              status: "delivered",
              encrypted: false,
              encryptionSpec: "Matrix Client-Server v3",
            });
          }
        }
        return next;
      });
    },
    []
  );

  const openCallForConversation = useCallback((conv: Conversation) => {
    const cleanRoom = conv.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "nexus-room";
    setPrefillVideoRoom(`nexus-${cleanRoom}`);
    setActiveView("video");
  }, []);

  const exportBackupData = useCallback((): WorkspaceBackup => ({
    version: 2,
    exportedAt: new Date().toISOString(),
    identity,
    settings,
    platforms,
    contacts,
    conversations,
    messages,
    alerts,
    notifications,
  }), [alerts, contacts, conversations, identity, messages, notifications, platforms, settings]);

  const importBackupData = useCallback(
    (backup: WorkspaceBackup) => {
      if (!backup || !Array.isArray(backup.conversations) || !Array.isArray(backup.messages)) {
        throw new Error("Invalid backup file format");
      }
      if (backup.identity) setIdentity(backup.identity);
      if (backup.settings) setSettings(backup.settings);
      if (Array.isArray(backup.platforms)) setPlatforms(backup.platforms);
      if (Array.isArray(backup.contacts)) setContacts(backup.contacts);
      setConversations(backup.conversations);
      setMessages(backup.messages);
      if (Array.isArray(backup.alerts)) setAlerts(backup.alerts);
      if (Array.isArray(backup.notifications)) setNotifications(backup.notifications);
      setActiveConversationId(backup.conversations[0]?.id ?? null);
      toast({ title: "Workspace restored", description: "Backup imported successfully." });
    },
    [toast]
  );

  const resetWorkspace = useCallback(() => {
    setPlatforms(DEFAULT_CONNECTED_PLATFORMS);
    setContacts(SEED_CONTACTS);
    setConversations(SEED_CONVERSATIONS);
    setMessages(SEED_MESSAGES);
    setAlerts(SEED_ALERTS);
    setNotifications(SEED_NOTIFICATIONS);
    setIdentity(DEFAULT_IDENTITY);
    setSettings(DEFAULT_SETTINGS);
    setMatrixConn(null);
    setActiveConversationId(SEED_CONVERSATIONS[0].id);
    toast({ title: "Workspace reset", description: "Restored default demo state." });
  }, [setMatrixConn, toast]);

  const totalUnread = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.muted ? 0 : c.unreadCount), 0),
    [conversations]
  );
  const pendingAlertCount = useMemo(
    () => alerts.filter((a) => a.status === "pending").length,
    [alerts]
  );
  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const value: NexusContextValue = {
    activeView,
    setActiveView,
    platforms,
    addPlatform,
    removePlatform,
    togglePlatformConnected,
    contacts,
    addContact,
    updateContact,
    deleteContact,
    conversations,
    activeConversationId,
    setActiveConversationId,
    startConversationWithHandle,
    openConversationForContact,
    togglePinConversation,
    toggleMuteConversation,
    deleteConversation,
    markConversationRead,
    messages,
    sendMessage,
    toggleReaction,
    typingConversations,
    notifyTyping,
    alerts,
    resolveAlert,
    runSecurityScan,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    identity,
    updateIdentity,
    regenerateFingerprint,
    settings,
    updateSettings,
    matrixConn,
    setMatrixConn,
    importMatrixRooms,
    totalUnread,
    pendingAlertCount,
    unreadNotifications,
    searchOpen,
    setSearchOpen,
    exportBackupData,
    importBackupData,
    resetWorkspace,
    prefillVideoRoom,
    setPrefillVideoRoom,
    openCallForConversation,
  };

  return <NexusContext.Provider value={value}>{children}</NexusContext.Provider>;
};

export function useNexus(): NexusContextValue {
  const ctx = useContext(NexusContext);
  if (!ctx) throw new Error("useNexus must be used within NexusProvider");
  return ctx;
}

export const SUPPORTED_PROTOCOLS: ProtocolId[] = [
  "matrix",
  "webrtc",
  "sip",
  "xmpp",
  "email",
  "whatsapp",
  "telegram",
  "signal",
  "discord",
  "slack",
  "sms",
];
