export type ProtocolId =
  | "matrix"
  | "webrtc"
  | "sip"
  | "xmpp"
  | "email"
  | "whatsapp"
  | "telegram"
  | "signal"
  | "discord"
  | "slack"
  | "sms"
  | "upi-ref"
  | "custom";

export type PlatformStrategy =
  | "native-p2p"
  | "matrix-api"
  | "matrix-bridge"
  | "jitsi-embed"
  | "external-launch";

export interface Platform {
  id: string;
  name: string;
  protocol: ProtocolId;
  url: string;
  description: string;
  type: "chat" | "video" | "mixed";
  strategy: PlatformStrategy;
  bridgeSpec?: string;
  connected?: boolean;
  /** Optional custom label for user-added endpoints */
  notes?: string;
}

export interface ContactHandle {
  protocol: ProtocolId;
  address: string;
  verified?: boolean;
}

export interface Contact {
  id: string;
  name: string;
  avatarInitials: string;
  role?: string;
  region?: string;
  status: "online" | "away" | "offline";
  handles: ContactHandle[];
  primaryProtocol: ProtocolId;
  encryptionVerified: boolean;
  fingerprint?: string;
  blocked?: boolean;
  notes?: string;
}

export interface RouteHop {
  step: number;
  label: string;
  detail: string;
  protocol: string;
  latencyMs: number;
  encrypted: boolean;
  kind: "origin" | "discovery" | "encrypt" | "gateway" | "relay" | "destination";
}

export interface MessageAttachment {
  id: string;
  name: string;
  type: string;
  size: number;
  dataUrl?: string;
  kind: "image" | "audio" | "file";
  durationSec?: number;
}

export interface MessageReaction {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string; // "me" or contact id or handle
  senderName: string;
  senderHandle: string;
  protocol: ProtocolId;
  content: string;
  timestamp: string; // ISO string
  status: "queued" | "routed" | "delivered" | "read" | "failed";
  encrypted: boolean;
  encryptionSpec: string;
  routeHops?: RouteHop[];
  replyToId?: string;
  attachments?: MessageAttachment[];
  reactions?: MessageReaction[];
  isSystem?: boolean;
  viaBroadcast?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  subtitle: string;
  contactId?: string;
  participantHandle: string;
  protocol: ProtocolId;
  isGroup: boolean;
  pinned: boolean;
  muted: boolean;
  unreadCount: number;
  lastMessageAt: string;
  encryptionSpec: string;
  bridgeLabel?: string;
  matrixRoomId?: string;
}

export interface UnknownSenderAlert {
  id: string;
  senderName: string;
  handle: string;
  protocol: ProtocolId;
  originNetwork: string;
  messagePreview: string;
  timestamp: string;
  riskLevel: "low" | "medium" | "high";
  riskReasons: string[];
  status: "pending" | "allowed" | "blocked";
}

export interface NotificationItem {
  id: string;
  type: "message" | "call" | "bridge" | "security";
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
  conversationId?: string;
  protocol?: ProtocolId;
}

export interface MatrixConnection {
  homeserverUrl: string;
  userId: string;
  accessToken: string;
  connected: boolean;
  lastSyncAt?: string;
  roomCount?: number;
}

export interface UserIdentity {
  displayName: string;
  handle: string; // e.g. @rupkumar:nexus.local
  emailHandle: string;
  sipHandle: string;
  phoneHandle: string;
  statusMessage: string;
  deviceId: string;
  fingerprint: string;
}

export interface AppSettings {
  theme: "light" | "dark" | "system";
  calmMode: boolean; // ChromaMind sensory-friendly reduced saturation
  compactDensity: boolean;
  hideIpWithRelay: boolean;
  blockUnknownAuto: boolean;
  stripMetadata: boolean;
  soundEnabled: boolean;
  enterToSend: boolean;
  showRouteBadges: boolean;
}

export type ActiveView =
  | "inbox"
  | "video"
  | "interop"
  | "bridges"
  | "contacts"
  | "privacy"
  | "notifications"
  | "settings";

export interface WorkspaceBackup {
  version: number;
  exportedAt: string;
  identity: UserIdentity;
  settings: AppSettings;
  platforms: Platform[];
  contacts: Contact[];
  conversations: Conversation[];
  messages: Message[];
  alerts: UnknownSenderAlert[];
  notifications: NotificationItem[];
}
