import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Plus,
  Send,
  Paperclip,
  Mic,
  Square,
  Video,
  Route,
  Pin,
  VolumeX,
  Volume2,
  Trash2,
  Check,
  CheckCheck,
  Clock,
  AlertCircle,
  Lock,
  Reply,
  X,
  ArrowLeft,
  Smile,
  MoreVertical,
  Download,
  Radio,
} from "lucide-react";
import { useNexus } from "@/context/NexusContext";
import { Conversation, Message, MessageAttachment, ProtocolId } from "@/types";
import { formatRelativeTime, parseAddress, PROTOCOL_META } from "@/lib/interop";
import ProtocolBadge, { ProtocolIcon } from "@/components/ProtocolBadge";
import RouteInspector from "@/components/RouteInspector";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

const QUICK_EMOJIS = ["👍", "❤️", "🎯", "🔥", "😄"];

const FILTER_OPTIONS: Array<{ id: "all" | "unread" | "open" | "bridged"; label: string }> = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "open", label: "Open" },
  { id: "bridged", label: "Bridged" },
];

const OPEN_PROTOCOLS = new Set<ProtocolId>(["matrix", "webrtc", "sip", "xmpp", "email", "sms"]);

/** Safe inline formatter for **bold** and https:// links (no dangerouslySetInnerHTML). */
function renderRichText(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|https?:\/\/[^\s]+)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (/^https?:\/\//i.test(part)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 hover:opacity-80 break-all"
        >
          {part}
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function StatusTick({ status }: { status: Message["status"] }) {
  if (status === "queued") return <Clock className="h-3 w-3 opacity-75" aria-label="Queued" />;
  if (status === "routed") return <Check className="h-3 w-3 opacity-80" aria-label="Routed" />;
  if (status === "delivered") return <CheckCheck className="h-3.5 w-3.5 opacity-85" aria-label="Delivered" />;
  if (status === "read") return <CheckCheck className="h-3.5 w-3.5" aria-label="Read" />;
  return <AlertCircle className="h-3.5 w-3.5 text-danger" aria-label="Failed" />;
}

const UnifiedInbox: React.FC = () => {
  const {
    conversations,
    activeConversationId,
    setActiveConversationId,
    messages,
    sendMessage,
    toggleReaction,
    startConversationWithHandle,
    togglePinConversation,
    toggleMuteConversation,
    deleteConversation,
    markConversationRead,
    openCallForConversation,
    typingConversations,
    notifyTyping,
    settings,
    identity,
  } = useNexus();
  const { toast } = useToast();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "unread" | "open" | "bridged">("all");
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [attachments, setAttachments] = useState<MessageAttachment[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newHandle, setNewHandle] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [inspectedMessage, setInspectedMessage] = useState<Message | null>(null);
  const [mobileShowThread, setMobileShowThread] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId]
  );

  const threadMessages = useMemo(
    () =>
      messages
        .filter((m) => m.conversationId === activeConversationId)
        .sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
    [messages, activeConversationId]
  );

  const lastMsgMap = useMemo(() => {
    const map: Record<string, Message> = {};
    for (const m of messages) {
      if (!map[m.conversationId] || m.timestamp > map[m.conversationId].timestamp) {
        map[m.conversationId] = m;
      }
    }
    return map;
  }, [messages]);

  const filteredConversations = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...conversations]
      .filter((c) => {
        if (filter === "unread" && c.unreadCount === 0) return false;
        if (filter === "open" && !OPEN_PROTOCOLS.has(c.protocol)) return false;
        if (filter === "bridged" && OPEN_PROTOCOLS.has(c.protocol)) return false;
        if (!q) return true;
        const last = lastMsgMap[c.id]?.content.toLowerCase() ?? "";
        return (
          c.title.toLowerCase().includes(q) ||
          c.participantHandle.toLowerCase().includes(q) ||
          c.protocol.toLowerCase().includes(q) ||
          last.includes(q)
        );
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.lastMessageAt.localeCompare(a.lastMessageAt);
      });
  }, [conversations, filter, query, lastMsgMap]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [threadMessages.length, activeConversationId]);

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      mediaRecorderRef.current?.stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const previewParsed = useMemo(
    () => (newHandle.trim() ? parseAddress(newHandle, identity.handle) : null),
    [newHandle, identity.handle]
  );

  const handleSelectConversation = (conv: Conversation) => {
    setActiveConversationId(conv.id);
    markConversationRead(conv.id);
    setReplyTo(null);
    setMobileShowThread(true);
  };

  const handleSend = async () => {
    if (!activeConversation) return;
    if (!draft.trim() && attachments.length === 0) return;
    const text = draft;
    const pendingAttachments = attachments;
    const pendingReply = replyTo?.id;
    setDraft("");
    setAttachments([]);
    setReplyTo(null);
    await sendMessage(activeConversation.id, text, {
      replyToId: pendingReply,
      attachments: pendingAttachments.length > 0 ? pendingAttachments : undefined,
    });
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    for (const file of files.slice(0, 3)) {
      if (file.size > 4 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: `${file.name} exceeds the 4 MB local demo limit.`,
          variant: "destructive",
        });
        continue;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setAttachments((prev) => [
          ...prev,
          {
            id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            type: file.type,
            size: file.size,
            dataUrl: typeof reader.result === "string" ? reader.result : undefined,
            kind: file.type.startsWith("image/")
              ? "image"
              : file.type.startsWith("audio/")
              ? "audio"
              : "file",
          },
        ]);
      };
      reader.readAsDataURL(file);
    }
    e.target.value = "";
  };

  const toggleRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      if (recordTimerRef.current) {
        window.clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast({
        title: "Audio recording unavailable",
        description: "Your browser does not support MediaRecorder in this context.",
        variant: "destructive",
      });
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      const startedAt = Date.now();
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        const reader = new FileReader();
        const durationSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
        reader.onload = () => {
          setAttachments((prev) => [
            ...prev,
            {
              id: `voice-${Date.now()}`,
              name: `voice-note-${durationSec}s.webm`,
              type: blob.type,
              size: blob.size,
              dataUrl: typeof reader.result === "string" ? reader.result : undefined,
              kind: "audio",
              durationSec,
            },
          ]);
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
        setRecordingSec(0);
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordingSec(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSec((s) => s + 1);
      }, 1000);
    } catch {
      toast({
        title: "Microphone permission denied",
        description: "Allow microphone access to record voice notes.",
        variant: "destructive",
      });
    }
  };

  const handleStartNewChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHandle.trim()) return;
    startConversationWithHandle(newHandle.trim(), newTitle.trim() || undefined);
    setNewHandle("");
    setNewTitle("");
    setNewChatOpen(false);
    setMobileShowThread(true);
  };

  const openRouteInspector = (msg?: Message) => {
    setInspectedMessage(msg || null);
    setInspectorOpen(true);
  };

  const inspectorHops = useMemo(() => {
    if (inspectedMessage?.routeHops) return inspectedMessage.routeHops;
    if (activeConversation) {
      return parseAddress(activeConversation.participantHandle, identity.handle).hops;
    }
    return [];
  }, [inspectedMessage, activeConversation, identity.handle]);

  const typingPeer = activeConversation ? typingConversations[activeConversation.id] : undefined;

  return (
    <div className="flex h-full w-full overflow-hidden bg-background">
      {/* Left Conversation List */}
      <aside
        className={cn(
          "flex flex-col w-full md:w-80 lg:w-[340px] shrink-0 bg-surface border-r border-border-subtle",
          mobileShowThread ? "hidden md:flex" : "flex"
        )}
        aria-label="Conversations"
      >
        <div className="p-4 border-b border-border-subtle space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-foreground">Unified Inbox</h1>
              <p className="text-xs text-muted-foreground">
                One timeline across open &amp; bridged networks
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => setNewChatOpen(true)}
              className="bg-cta hover:bg-cta-hover text-cta-foreground shadow-sm"
            >
              <Plus className="h-4 w-4 mr-1" />
              New
            </Button>
          </div>

          <div className="relative">
            <Search className="h-4 w-4 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search people, handles, protocols..."
              className="pl-8 bg-background border-input"
              aria-label="Search conversations"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={cn(
                  "px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors border",
                  filter === opt.id
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-surface-raised text-muted-foreground border-transparent hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <ScrollArea className="flex-1">
          {filteredConversations.length === 0 ? (
            <div className="p-6 text-center space-y-2">
              <p className="text-sm font-medium text-foreground">No conversations match</p>
              <p className="text-xs text-muted-foreground">
                Try clearing filters or start a new federated thread with any handle.
              </p>
              <Button variant="outline" size="sm" onClick={() => setNewChatOpen(true)}>
                Message any handle
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border-subtle">
              {filteredConversations.map((conv) => {
                const last = lastMsgMap[conv.id];
                const isActive = conv.id === activeConversationId;
                return (
                  <li key={conv.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectConversation(conv)}
                      className={cn(
                        "w-full text-left px-4 transition-colors hover:bg-surface-raised/60",
                        settings.compactDensity ? "py-2.5" : "py-3.5",
                        isActive && "bg-primary-subtle/70 hover:bg-primary-subtle"
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div className="relative mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary font-semibold text-xs border border-primary/20">
                          {conv.title
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((s) => s[0])
                            .join("")
                            .toUpperCase()}
                          <span
                            className={cn(
                              "absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-surface border border-border-subtle text-foreground"
                            )}
                            title={PROTOCOL_META[conv.protocol].label}
                          >
                            <ProtocolIcon protocol={conv.protocol} className="h-2.5 w-2.5" />
                          </span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-semibold text-foreground flex items-center gap-1">
                              {conv.pinned && <Pin className="h-3 w-3 text-primary shrink-0" />}
                              {conv.title}
                              {conv.muted && <VolumeX className="h-3 w-3 text-muted-foreground shrink-0" />}
                            </span>
                            <span className="text-[11px] text-muted-foreground shrink-0">
                              {formatRelativeTime(conv.lastMessageAt)}
                            </span>
                          </div>

                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {last ? last.content.replace(/\*\*/g, "") : conv.subtitle}
                          </p>

                          <div className="mt-1.5 flex items-center justify-between gap-2">
                            {settings.showRouteBadges ? (
                              <ProtocolBadge protocol={conv.protocol} compact />
                            ) : (
                              <span className="font-handle text-[11px] text-muted-foreground truncate">
                                {conv.participantHandle}
                              </span>
                            )}
                            {conv.unreadCount > 0 && (
                              <span
                                className={cn(
                                  "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold",
                                  conv.muted
                                    ? "bg-muted text-muted-foreground"
                                    : "bg-primary text-primary-foreground"
                                )}
                              >
                                {conv.unreadCount}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </ScrollArea>

        <div className="p-3 border-t border-border-subtle bg-surface-raised/50 text-[11px] text-muted-foreground flex items-center gap-2">
          <Radio className="h-3.5 w-3.5 text-success shrink-0" />
          <span>Tip: Open Nexus in two tabs for live cross-tab messaging.</span>
        </div>
      </aside>

      {/* Main Message Thread */}
      <section
        className={cn(
          "flex-1 flex flex-col min-w-0 bg-background",
          !mobileShowThread ? "hidden md:flex" : "flex"
        )}
        aria-label="Active conversation"
      >
        {!activeConversation ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="max-w-md space-y-3">
              <h2 className="text-xl font-semibold text-foreground">Pick a conversation</h2>
              <p className="text-sm text-muted-foreground">
                Message anyone across Matrix, Email, SIP, or bridged apps—just like paying any UPI
                handle without switching apps.
              </p>
              <Button
                onClick={() => setNewChatOpen(true)}
                className="bg-cta hover:bg-cta-hover text-cta-foreground"
              >
                <Plus className="h-4 w-4 mr-1.5" />
                Start Interop Chat
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Thread Header */}
            <header className="flex items-center justify-between gap-2 px-4 py-3 bg-surface border-b border-border-subtle">
              <div className="flex items-center gap-2.5 min-w-0">
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden shrink-0"
                  onClick={() => setMobileShowThread(false)}
                  aria-label="Back to conversations"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm sm:text-base font-semibold text-foreground truncate">
                      {activeConversation.title}
                    </h2>
                    <ProtocolBadge protocol={activeConversation.protocol} compact />
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-handle truncate">
                      {activeConversation.participantHandle}
                    </span>
                    <span className="hidden sm:inline-flex items-center gap-1 text-success font-medium">
                      <Lock className="h-3 w-3" />
                      {activeConversation.encryptionSpec}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openRouteInspector()}
                  className="hidden sm:inline-flex border-input"
                >
                  <Route className="h-4 w-4 mr-1.5" />
                  Inspect Route
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => openRouteInspector()}
                  className="sm:hidden border-input"
                  aria-label="Inspect route"
                >
                  <Route className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  onClick={() => openCallForConversation(activeConversation)}
                  className="bg-primary hover:bg-primary-hover text-primary-foreground"
                >
                  <Video className="h-4 w-4 sm:mr-1.5" />
                  <span className="hidden sm:inline">Video Call</span>
                </Button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label="Conversation options">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => togglePinConversation(activeConversation.id)}>
                      <Pin className="h-4 w-4 mr-2" />
                      {activeConversation.pinned ? "Unpin thread" : "Pin thread"}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => toggleMuteConversation(activeConversation.id)}>
                      {activeConversation.muted ? (
                        <Volume2 className="h-4 w-4 mr-2" />
                      ) : (
                        <VolumeX className="h-4 w-4 mr-2" />
                      )}
                      {activeConversation.muted ? "Unmute alerts" : "Mute alerts"}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-danger focus:text-danger"
                      onClick={() => deleteConversation(activeConversation.id)}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete conversation
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </header>

            {/* Messages Area */}
            <ScrollArea className="flex-1 px-4 py-4">
              <div className={cn("mx-auto max-w-3xl", settings.compactDensity ? "space-y-2" : "space-y-4")}>
                {threadMessages.map((msg) => {
                  const isMine = msg.senderId === "me";
                  const replyTarget = msg.replyToId
                    ? threadMessages.find((m) => m.id === msg.replyToId)
                    : undefined;

                  if (msg.isSystem) {
                    return (
                      <div key={msg.id} className="flex justify-center">
                        <div className="max-w-lg rounded-lg border border-border-subtle bg-surface px-3.5 py-2 text-xs text-muted-foreground text-center">
                          {renderRichText(msg.content)}
                          <button
                            type="button"
                            onClick={() => openRouteInspector(msg)}
                            className="ml-2 font-medium text-primary underline underline-offset-2"
                          >
                            View hops
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        "group flex flex-col gap-1 animate-fade-in",
                        isMine ? "items-end" : "items-start"
                      )}
                    >
                      {!isMine && (
                        <div className="flex items-center gap-2 px-1 text-[11px] text-muted-foreground">
                          <span className="font-semibold text-foreground">{msg.senderName}</span>
                          <span className="font-handle">{msg.senderHandle}</span>
                          {msg.viaBroadcast && (
                            <span className="inline-flex items-center gap-1 rounded bg-success-subtle px-1.5 py-0.5 text-[10px] font-semibold text-success">
                              Live Tab Sync
                            </span>
                          )}
                        </div>
                      )}

                      <div className={cn("flex items-end gap-2 max-w-[85%] sm:max-w-[75%]", isMine && "flex-row-reverse")}>
                        <div
                          className={cn(
                            "rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed border",
                            isMine
                              ? "bg-primary text-primary-foreground border-primary rounded-br-sm"
                              : "bg-surface text-foreground border-border-subtle rounded-bl-sm shadow-sm"
                          )}
                        >
                          {replyTarget && (
                            <div
                              className={cn(
                                "mb-2 rounded-md px-2.5 py-1 text-xs border-l-2",
                                isMine
                                  ? "bg-black/15 border-primary-foreground/70 text-primary-foreground/90"
                                  : "bg-surface-raised border-primary text-muted-foreground"
                              )}
                            >
                              <span className="font-semibold">{replyTarget.senderName}: </span>
                              <span className="line-clamp-1">{replyTarget.content.replace(/\*\*/g, "")}</span>
                            </div>
                          )}

                          {msg.content && (
                            <p className="whitespace-pre-wrap break-words">
                              {renderRichText(msg.content)}
                            </p>
                          )}

                          {msg.attachments && msg.attachments.length > 0 && (
                            <div className="mt-2 space-y-2">
                              {msg.attachments.map((att) => (
                                <div key={att.id} className="rounded-lg overflow-hidden">
                                  {att.kind === "image" && att.dataUrl ? (
                                    <img
                                      src={att.dataUrl}
                                      alt={att.name}
                                      className="max-h-60 w-auto rounded-lg border border-black/10"
                                    />
                                  ) : att.kind === "audio" && att.dataUrl ? (
                                    <div className="rounded-lg bg-background/20 p-2">
                                      <audio controls src={att.dataUrl} className="h-8 max-w-[240px]" />
                                    </div>
                                  ) : (
                                    <a
                                      href={att.dataUrl}
                                      download={att.name}
                                      className={cn(
                                        "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs border",
                                        isMine
                                          ? "bg-black/15 border-white/20 text-primary-foreground"
                                          : "bg-surface-raised border-border-subtle text-foreground"
                                      )}
                                    >
                                      <Download className="h-3.5 w-3.5 shrink-0" />
                                      <span className="truncate max-w-[180px]">{att.name}</span>
                                    </a>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}

                          <div
                            className={cn(
                              "mt-1.5 flex items-center gap-2 text-[11px]",
                              isMine ? "text-primary-foreground/80 justify-end" : "text-muted-foreground"
                            )}
                          >
                            <span>
                              {new Date(msg.timestamp).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            {isMine && <StatusTick status={msg.status} />}
                            {msg.routeHops && (
                              <button
                                type="button"
                                onClick={() => openRouteInspector(msg)}
                                className={cn(
                                  "underline-offset-2 hover:underline inline-flex items-center gap-0.5",
                                  isMine ? "text-primary-foreground/85" : "text-primary"
                                )}
                                aria-label="Inspect message route"
                              >
                                <Route className="h-3 w-3" />
                                {msg.routeHops.length} hops
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Quick hover actions */}
                        <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-0.5 pb-1">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="React">
                                <Smile className="h-3.5 w-3.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="min-w-0 p-1 flex gap-1">
                              {QUICK_EMOJIS.map((emoji) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => toggleReaction(msg.id, emoji)}
                                  className="px-2 py-1 text-base hover:bg-surface-raised rounded"
                                >
                                  {emoji}
                                </button>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => setReplyTo(msg)}
                            aria-label="Reply"
                          >
                            <Reply className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>

                      {msg.reactions && msg.reactions.length > 0 && (
                        <div className={cn("flex flex-wrap gap-1 px-1", isMine && "justify-end")}>
                          {msg.reactions.map((r) => (
                            <button
                              key={r.emoji}
                              type="button"
                              onClick={() => toggleReaction(msg.id, r.emoji)}
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition-colors",
                                r.reactedByMe
                                  ? "bg-primary-subtle border-primary/40 text-primary font-medium"
                                  : "bg-surface border-border-subtle text-foreground hover:bg-surface-raised"
                              )}
                            >
                              <span>{r.emoji}</span>
                              <span>{r.count}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}

                {typingPeer && (
                  <div className="text-xs text-muted-foreground italic px-1">
                    {typingPeer} is typing in another tab…
                  </div>
                )}
                <div ref={endRef} />
              </div>
            </ScrollArea>

            {/* Composer */}
            <footer className="border-t border-border-subtle bg-surface p-3 sm:p-4">
              <div className="mx-auto max-w-3xl space-y-2">
                {replyTo && (
                  <div className="flex items-center justify-between gap-2 rounded-md bg-surface-raised px-3 py-1.5 text-xs border-l-2 border-primary">
                    <div className="truncate">
                      <span className="font-semibold text-foreground">Replying to {replyTo.senderName}: </span>
                      <span className="text-muted-foreground">{replyTo.content.replace(/\*\*/g, "")}</span>
                    </div>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setReplyTo(null)}>
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}

                {attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {attachments.map((att) => (
                      <div
                        key={att.id}
                        className="inline-flex items-center gap-2 rounded-md bg-surface-raised border border-border-subtle px-2.5 py-1 text-xs"
                      >
                        <span className="truncate max-w-[160px] text-foreground">{att.name}</span>
                        <button
                          type="button"
                          onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== att.id))}
                          className="text-muted-foreground hover:text-foreground"
                          aria-label={`Remove ${att.name}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-end gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    multiple
                    onChange={handleFilePick}
                    aria-label="Attach files"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="shrink-0 border-input"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Attach file"
                  >
                    <Paperclip className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant={isRecording ? "destructive" : "outline"}
                    size="icon"
                    className={cn("shrink-0", !isRecording && "border-input")}
                    onClick={toggleRecording}
                    aria-label={isRecording ? "Stop recording" : "Record voice note"}
                    title={isRecording ? `Recording ${recordingSec}s — click to stop` : "Record voice note"}
                  >
                    {isRecording ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-4 w-4" />}
                  </Button>

                  <Textarea
                    value={draft}
                    onChange={(e) => {
                      setDraft(e.target.value);
                      if (activeConversation) notifyTyping(activeConversation.id);
                    }}
                    onKeyDown={(e) => {
                      if (settings.enterToSend && e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        void handleSend();
                      }
                    }}
                    placeholder={
                      isRecording
                        ? `Recording voice note… ${recordingSec}s`
                        : `Message ${activeConversation.title} via ${PROTOCOL_META[activeConversation.protocol].shortLabel}…`
                    }
                    rows={1}
                    className="min-h-[42px] max-h-32 resize-none bg-background border-input py-2.5"
                  />

                  <Button
                    type="button"
                    onClick={() => void handleSend()}
                    disabled={!draft.trim() && attachments.length === 0}
                    className="shrink-0 bg-cta hover:bg-cta-hover text-cta-foreground h-[42px] px-4"
                    aria-label="Send message"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </footer>
          </>
        )}
      </section>

      {/* Route Inspector Drawer */}
      <Sheet open={inspectorOpen} onOpenChange={setInspectorOpen}>
        <SheetContent className="w-full max-w-[92vw] sm:max-w-md overflow-y-auto overflow-x-hidden bg-background pr-6">
          <SheetHeader className="mb-4 pr-8">
            <SheetTitle>Interop Route Inspector</SheetTitle>
          </SheetHeader>
          {activeConversation && (
            <RouteInspector
              protocol={inspectedMessage?.protocol || activeConversation.protocol}
              hops={inspectorHops}
              title={
                inspectedMessage
                  ? `Message Route (${new Date(inspectedMessage.timestamp).toLocaleTimeString()})`
                  : `Thread Route → ${activeConversation.participantHandle}`
              }
            />
          )}
        </SheetContent>
      </Sheet>

      {/* New Interop Chat Dialog */}
      <Dialog open={newChatOpen} onOpenChange={setNewChatOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Message any handle or network</DialogTitle>
            <DialogDescription>
              Type a Matrix ID, Email, Phone number, SIP URI, or bridged handle (<code>wa:</code>,{" "}
              <code>tg:</code>, <code>discord:</code>). Nexus auto-detects the protocol and routes
              it just like UPI resolves a bank handle.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleStartNewChat} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="new-handle" className="text-sm font-medium text-foreground">
                Recipient Handle
              </label>
              <Input
                id="new-handle"
                value={newHandle}
                onChange={(e) => setNewHandle(e.target.value)}
                placeholder="@friend:matrix.org, alice@proton.me, or wa:+9198..."
                className="font-handle border-input"
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="new-title" className="text-sm font-medium text-foreground">
                Display Name (optional)
              </label>
              <Input
                id="new-title"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Kavya Sharma"
                className="border-input"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                "@alex:envs.net",
                "team@proton.me",
                "wa:+919811223344",
                "sip:studio@linphone.org",
                "tg:@open_interop",
              ].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setNewHandle(sample)}
                  className="font-handle text-[11px] px-2 py-1 rounded border border-border-subtle bg-surface-raised hover:border-primary/50 text-foreground"
                >
                  {sample}
                </button>
              ))}
            </div>

            {previewParsed && (
              <div className="rounded-lg border border-border-subtle bg-surface-raised p-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">Detected Route</span>
                  <ProtocolBadge protocol={previewParsed.protocol} compact />
                </div>
                <p className="text-muted-foreground">{previewParsed.summary}</p>
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setNewChatOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!newHandle.trim()}
                className="bg-cta hover:bg-cta-hover text-cta-foreground"
              >
                Open Thread
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default UnifiedInbox;
