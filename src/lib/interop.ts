import { ProtocolId, RouteHop } from "@/types";

export interface ProtocolMeta {
  id: ProtocolId;
  label: string;
  shortLabel: string;
  description: string;
  addressExample: string;
  discovery: string;
  transport: string;
  encryption: string;
  supportsVideo: boolean;
  badgeClass: string;
  dotColor: string;
  analogy: string;
}

/**
 * Static Tailwind class maps (never interpolated dynamically) — ChromaMind compliant:
 * every badge uses >=4.5:1 text contrast and is always paired with an icon + short text label.
 */
export const PROTOCOL_META: Record<ProtocolId, ProtocolMeta> = {
  matrix: {
    id: "matrix",
    label: "Matrix Federation",
    shortLabel: "Matrix",
    description: "Open federated real-time messaging & VoIP across independent homeservers.",
    addressExample: "@priya:matrix.org",
    discovery: "HTTPS .well-known & DNS SRV",
    transport: "Server-to-Server Federation JSON API",
    encryption: "Olm / Megolm E2EE (MLS evolving)",
    supportsVideo: true,
    badgeClass: "bg-primary-subtle text-primary border-primary/30",
    dotColor: "bg-primary",
    analogy: "Email (SMTP) upgraded for real-time chat & video",
  },
  webrtc: {
    id: "webrtc",
    label: "WebRTC Direct",
    shortLabel: "WebRTC",
    description: "Browser-native peer-to-peer encrypted video, audio, and DataChannel messaging.",
    addressExample: "webrtc://room-4821",
    discovery: "SDP Offer/Answer + ICE Candidates",
    transport: "SRTP / SCTP over UDP (STUN/TURN NAT traversal)",
    encryption: "DTLS-SRTP End-to-End",
    supportsVideo: true,
    badgeClass: "bg-success-subtle text-success border-success/30",
    dotColor: "bg-success",
    analogy: "Direct phone line established across any two ISPs",
  },
  sip: {
    id: "sip",
    label: "SIP / VoIP",
    shortLabel: "SIP",
    description: "Carrier-independent voice & video signaling standard behind global VoIP.",
    addressExample: "sip:arjun@sip.linphone.org",
    discovery: "DNS NAPTR / SRV + ENUM",
    transport: "SIP (RFC 3261) + RTP Media",
    encryption: "SIPS / TLS + SRTP / ZRTP",
    supportsVideo: true,
    badgeClass: "bg-success-subtle text-success border-success/30",
    dotColor: "bg-success",
    analogy: "How Airtel calls Jio or AT&T seamlessly",
  },
  xmpp: {
    id: "xmpp",
    label: "XMPP / Jabber",
    shortLabel: "XMPP",
    description: "Decentralized XML-based open instant messaging federation since 1999.",
    addressExample: "dev@conversations.im",
    discovery: "DNS SRV (_xmpp-server._tcp)",
    transport: "Server-to-Server TLS XML Streams",
    encryption: "OMEMO E2EE",
    supportsVideo: true,
    badgeClass: "bg-info-subtle text-info border-info/30",
    dotColor: "bg-info",
    analogy: "Classic federated chat servers with global addressing",
  },
  email: {
    id: "email",
    label: "Email / Delta Chat",
    shortLabel: "Email",
    description: "Universal email federation turned into instant threaded chat.",
    addressExample: "meera@proton.me",
    discovery: "DNS MX Record Lookup",
    transport: "SMTP Relay + IMAP Push",
    encryption: "OpenPGP / Autocrypt + TLS",
    supportsVideo: false,
    badgeClass: "bg-surface-raised text-foreground border-border/50",
    dotColor: "bg-foreground",
    analogy: "Gmail emailing Proton or Outlook since the 1980s",
  },
  whatsapp: {
    id: "whatsapp",
    label: "WhatsApp (Bridge)",
    shortLabel: "WA Bridge",
    description: "Bridged into Matrix/Nexus via open mautrix-whatsapp puppet gateway.",
    addressExample: "wa:+919876543210",
    discovery: "Bridge Puppet Mapping (E.164)",
    transport: "Matrix ↔ mautrix-whatsapp Bridge",
    encryption: "Signal Protocol ↔ Re-encrypted Matrix E2EE",
    supportsVideo: false,
    badgeClass: "bg-success-subtle text-success border-success/30",
    dotColor: "bg-success",
    analogy: "Payment gateway connecting a closed wallet to UPI",
  },
  telegram: {
    id: "telegram",
    label: "Telegram (Bridge)",
    shortLabel: "TG Bridge",
    description: "Bridged via mautrix-telegram gateway (MTProto to Matrix federation).",
    addressExample: "tg:@rohan_dev",
    discovery: "Username / MTProto Peer ID",
    transport: "Matrix ↔ mautrix-telegram Bridge",
    encryption: "MTProto TLS ↔ Matrix Bridge",
    supportsVideo: false,
    badgeClass: "bg-info-subtle text-info border-info/30",
    dotColor: "bg-info",
    analogy: "Adapter translating Telegram rooms into open channels",
  },
  signal: {
    id: "signal",
    label: "Signal (Bridge)",
    shortLabel: "Signal",
    description: "Self-hosted Signal bridge or official Signal app handoff.",
    addressExample: "signal:+14155550199",
    discovery: "Private Contact Discovery (SGX)",
    transport: "Signal Service / Self-Hosted Bridge",
    encryption: "Signal Protocol (Double Ratchet)",
    supportsVideo: false,
    badgeClass: "bg-info-subtle text-info border-info/30",
    dotColor: "bg-info",
    analogy: "High-security private relay bridged locally",
  },
  discord: {
    id: "discord",
    label: "Discord (Bridge)",
    shortLabel: "Discord",
    description: "Community servers mirrored to Matrix rooms via mautrix-discord.",
    addressExample: "discord:@kiran#0421",
    discovery: "Guild / Channel Webhook Bridge",
    transport: "Discord Gateway WS ↔ Matrix",
    encryption: "TLS in transit (bridge-terminated)",
    supportsVideo: false,
    badgeClass: "bg-primary-subtle text-primary border-primary/30",
    dotColor: "bg-primary",
    analogy: "Community chat mirrored into your single inbox",
  },
  slack: {
    id: "slack",
    label: "Slack (Bridge)",
    shortLabel: "Slack",
    description: "Workspace channels connected via mautrix-slack / Enterprise bridge.",
    addressExample: "slack:#eng-interop",
    discovery: "Workspace OAuth / App Token",
    transport: "Slack Events API ↔ Matrix",
    encryption: "TLS in transit (workspace-managed)",
    supportsVideo: false,
    badgeClass: "bg-warning-subtle text-warning border-warning/30",
    dotColor: "bg-warning",
    analogy: "Company workspace synced into open threads",
  },
  sms: {
    id: "sms",
    label: "SMS / RCS / PSTN",
    shortLabel: "SMS/RCS",
    description: "Carrier-grade messaging routed across mobile networks via E.164 numbers.",
    addressExample: "+919876543210",
    discovery: "E.164 Numbering Plan & HLR/ENUM",
    transport: "Carrier Interconnect (SS7 / RCS UP)",
    encryption: "Carrier TLS / MLS (RCS 3.0)",
    supportsVideo: false,
    badgeClass: "bg-warning-subtle text-warning border-warning/30",
    dotColor: "bg-warning",
    analogy: "Texting any phone worldwide regardless of SIM operator",
  },
  "upi-ref": {
    id: "upi-ref",
    label: "UPI (Reference Model)",
    shortLabel: "UPI Model",
    description: "Not a chat protocol—the gold-standard payment interoperability blueprint.",
    addressExample: "rupkumar@okaxis",
    discovery: "VPA Handle Lookup (NPCI Switch)",
    transport: "Open Interbank APIs (IMPS/UPI)",
    encryption: "HSM Signed + TLS Mutual Auth",
    supportsVideo: false,
    badgeClass: "bg-warning-subtle text-warning border-warning/30",
    dotColor: "bg-warning",
    analogy: "Pay from PhonePe to Google Pay instantly using one handle",
  },
  custom: {
    id: "custom",
    label: "Custom Endpoint",
    shortLabel: "Custom",
    description: "Any custom web meeting room, Jitsi instance, or webhook bridge URL.",
    addressExample: "https://meet.jit.si/nexus-demo",
    discovery: "Direct URL / Custom Scheme",
    transport: "HTTPS / WebSockets",
    encryption: "TLS 1.3 (endpoint-dependent)",
    supportsVideo: true,
    badgeClass: "bg-surface-raised text-foreground border-border/50",
    dotColor: "bg-foreground",
    analogy: "Open doorway for any self-hosted tool",
  },
};

export interface ParsedAddress {
  raw: string;
  normalized: string;
  protocol: ProtocolId;
  userPart: string;
  domainPart: string;
  isInteropOpen: boolean;
  summary: string;
  hops: RouteHop[];
}

const KNOWN_UPI_HANDLES = new Set([
  "okaxis", "okhdfcbank", "okicici", "oksbi", "ybl", "ibl", "axl",
  "paytm", "upi", "apl", "fbl", "kotak", "pnb", "boi", "hdfcbank", "icici",
]);

/**
 * Parses any communication handle into its protocol family and generates
 * the real-world hop-by-hop routing path across federated or bridged networks.
 */
export function parseAddress(rawInput: string, senderHandle = "@you:nexus.local"): ParsedAddress {
  const raw = rawInput.trim();
  const lower = raw.toLowerCase();

  let protocol: ProtocolId = "matrix";
  let userPart = raw;
  let domainPart = "nexus.local";
  let isInteropOpen = true;
  let summary = "";

  if (lower.startsWith("sip:") || lower.startsWith("sips:")) {
    protocol = "sip";
    const stripped = raw.replace(/^sips?:/i, "");
    const [u, d] = stripped.split("@");
    userPart = u || stripped;
    domainPart = d || "sip.example.org";
    summary = "Resolves via DNS NAPTR/SRV and connects voice/video across any VoIP carrier.";
  } else if (lower.startsWith("webrtc:") || lower.startsWith("nexus-call:")) {
    protocol = "webrtc";
    userPart = raw.replace(/^(webrtc|nexus-call):(\/\/)?/i, "") || "room";
    domainPart = "stun.l.google.com:19302";
    summary = "Peer-to-peer media negotiated with SDP Offer/Answer and DTLS-SRTP encryption.";
  } else if (lower.startsWith("wa:") || lower.startsWith("whatsapp:")) {
    protocol = "whatsapp";
    userPart = raw.replace(/^(wa|whatsapp):/i, "");
    domainPart = "mautrix-whatsapp.bridge";
    isInteropOpen = false;
    summary = "Walled-garden app bridged into your open Matrix inbox via a puppet gateway.";
  } else if (lower.startsWith("tg:") || lower.startsWith("telegram:")) {
    protocol = "telegram";
    userPart = raw.replace(/^(tg|telegram):/i, "");
    domainPart = "mautrix-telegram.bridge";
    isInteropOpen = false;
    summary = "Relayed between Telegram MTProto and your federated inbox via an open bridge.";
  } else if (lower.startsWith("signal:")) {
    protocol = "signal";
    userPart = raw.replace(/^signal:/i, "");
    domainPart = "mautrix-signal.bridge";
    isInteropOpen = false;
    summary = "Mapped to a local Signal device bridge with zero cloud exposure.";
  } else if (lower.startsWith("discord:")) {
    protocol = "discord";
    userPart = raw.replace(/^discord:/i, "");
    domainPart = "mautrix-discord.bridge";
    isInteropOpen = false;
    summary = "Mirrored across Discord Gateway WebSocket and federated Matrix rooms.";
  } else if (lower.startsWith("slack:")) {
    protocol = "slack";
    userPart = raw.replace(/^slack:/i, "");
    domainPart = "mautrix-slack.bridge";
    isInteropOpen = false;
    summary = "Synced through Slack Events API bridge into your unified timeline.";
  } else if (lower.startsWith("xmpp:") || lower.startsWith("jabber:")) {
    protocol = "xmpp";
    const stripped = raw.replace(/^(xmpp|jabber):/i, "");
    const [u, d] = stripped.split("@");
    userPart = u || stripped;
    domainPart = d || "conversations.im";
    summary = "Direct XMPP server-to-server TLS federation discovered via DNS SRV.";
  } else if (/^@[^:\s]+:[^\s]+$/.test(raw)) {
    protocol = "matrix";
    const [u, d] = raw.slice(1).split(":");
    userPart = u;
    domainPart = d;
    summary = "Native federated Matrix address — works from Element, Nexus, Cinny, or any client.";
  } else if (/^\+?\d[\d\s()-]{6,}$/.test(raw)) {
    protocol = "sms";
    userPart = raw.replace(/[\s()-]/g, "");
    domainPart = "carrier.e164.arpa";
    summary = "Carrier-independent E.164 phone routing — works across Jio, Airtel, AT&T, etc.";
  } else if (/^[^\s@]+@[^\s@]+$/.test(raw)) {
    const [u, d] = raw.split("@");
    userPart = u;
    domainPart = d;
    const dl = d.toLowerCase();
    if (KNOWN_UPI_HANDLES.has(dl)) {
      protocol = "upi-ref";
      summary = "UPI VPA reference — shows how any app resolves one bank handle via an open switch.";
    } else if (dl.includes("xmpp") || dl.includes("jabber") || dl.includes("conversations.im") || dl.includes("disroot")) {
      protocol = "xmpp";
      summary = "Federated XMPP/Jabber JID routed server-to-server with OMEMO encryption.";
    } else {
      protocol = "email";
      summary = "Federated SMTP/IMAP address — Gmail, Outlook, and Proton interoperate via DNS MX.";
    }
  } else {
    protocol = "custom";
    userPart = raw || "endpoint";
    domainPart = raw.startsWith("http") ? safeHostname(raw) : "nexus.local";
    summary = "Custom endpoint or meeting room launched directly without vendor lock-in.";
  }

  return {
    raw,
    normalized: raw,
    protocol,
    userPart,
    domainPart,
    isInteropOpen,
    summary,
    hops: buildRouteHops(protocol, senderHandle, raw || "recipient", domainPart),
  };
}

function safeHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "custom-host";
  }
}

export function buildRouteHops(
  protocol: ProtocolId,
  senderHandle: string,
  recipientHandle: string,
  domain: string
): RouteHop[] {
  const meta = PROTOCOL_META[protocol];
  const base: RouteHop[] = [
    {
      step: 1,
      label: "Sender Client",
      detail: `${senderHandle} composes message/call inside Nexus`,
      protocol: "Local UI",
      latencyMs: 2,
      encrypted: true,
      kind: "origin",
    },
  ];

  if (protocol === "matrix") {
    return [
      ...base,
      {
        step: 2,
        label: "Homeserver Discovery",
        detail: `Fetch https://${domain}/.well-known/matrix/server & DNS SRV`,
        protocol: "DNS / HTTPS",
        latencyMs: 28,
        encrypted: true,
        kind: "discovery",
      },
      {
        step: 3,
        label: "End-to-End Encrypt",
        detail: "Payload sealed with recipient device keys (Olm/Megolm)",
        protocol: "Megolm E2EE",
        latencyMs: 6,
        encrypted: true,
        kind: "encrypt",
      },
      {
        step: 4,
        label: "Federation Push",
        detail: `Signed JSON event sent to ${domain}/_matrix/federation/v1/send`,
        protocol: "Matrix S2S",
        latencyMs: 64,
        encrypted: true,
        kind: "relay",
      },
      {
        step: 5,
        label: "Recipient Delivered",
        detail: `${recipientHandle} decrypts locally on their chosen app`,
        protocol: "Matrix Client",
        latencyMs: 14,
        encrypted: true,
        kind: "destination",
      },
    ];
  }

  if (protocol === "webrtc" || protocol === "sip") {
    return [
      ...base,
      {
        step: 2,
        label: "Signaling & Discovery",
        detail:
          protocol === "sip"
            ? `DNS NAPTR/SRV resolves SIP registrar at ${domain}`
            : "SDP Offer/Answer exchanged with ICE network candidates",
        protocol: protocol === "sip" ? "SIP/TLS" : "SDP Signaling",
        latencyMs: 36,
        encrypted: true,
        kind: "discovery",
      },
      {
        step: 3,
        label: "NAT Traversal",
        detail: "STUN discovers public IP:port (TURN relay fallback if symmetric NAT)",
        protocol: "ICE / STUN / TURN",
        latencyMs: 42,
        encrypted: true,
        kind: "relay",
      },
      {
        step: 4,
        label: "Direct Media Tunnel",
        detail: "DTLS handshake establishes SRTP keys for Opus audio & VP8/VP9 video",
        protocol: "DTLS-SRTP",
        latencyMs: 18,
        encrypted: true,
        kind: "encrypt",
      },
      {
        step: 5,
        label: "Peer Connected",
        detail: `${recipientHandle} receives low-latency P2P audio/video across ISPs`,
        protocol: meta.shortLabel,
        latencyMs: 11,
        encrypted: true,
        kind: "destination",
      },
    ];
  }

  if (protocol === "email") {
    return [
      ...base,
      {
        step: 2,
        label: "DNS MX Lookup",
        detail: `Query MX records for ${domain} to locate recipient mail server`,
        protocol: "DNS MX",
        latencyMs: 24,
        encrypted: false,
        kind: "discovery",
      },
      {
        step: 3,
        label: "Autocrypt / PGP Seal",
        detail: "Optional OpenPGP payload encryption (Delta Chat standard)",
        protocol: "OpenPGP",
        latencyMs: 9,
        encrypted: true,
        kind: "encrypt",
      },
      {
        step: 4,
        label: "SMTP Server Relay",
        detail: `Sender MTA forwards over STARTTLS to ${domain}:25`,
        protocol: "SMTP + TLS",
        latencyMs: 110,
        encrypted: true,
        kind: "relay",
      },
      {
        step: 5,
        label: "Mailbox Sync",
        detail: `${recipientHandle} reads instantly in Gmail, Proton, Outlook, or Delta Chat`,
        protocol: "IMAP IDLE",
        latencyMs: 22,
        encrypted: true,
        kind: "destination",
      },
    ];
  }

  if (protocol === "upi-ref") {
    return [
      ...base,
      {
        step: 2,
        label: "NPCI Central Switch",
        detail: `Resolve VPA ${recipientHandle} to linked bank IFSC + account`,
        protocol: "UPI API",
        latencyMs: 45,
        encrypted: true,
        kind: "discovery",
      },
      {
        step: 3,
        label: "Cryptographic MPIN",
        detail: "Hardware-bound signed authorization (never shared with payee app)",
        protocol: "HSM / PKI",
        latencyMs: 18,
        encrypted: true,
        kind: "encrypt",
      },
      {
        step: 4,
        label: "Interbank Settlement",
        detail: `Remitter bank debits → Switch routes → ${domain} bank credits`,
        protocol: "IMPS Rail",
        latencyMs: 190,
        encrypted: true,
        kind: "gateway",
      },
      {
        step: 5,
        label: "Instant Receipt",
        detail: "Both apps confirm independently — zero vendor lock-in",
        protocol: "UPI Callback",
        latencyMs: 16,
        encrypted: true,
        kind: "destination",
      },
    ];
  }

  if (protocol === "sms") {
    return [
      ...base,
      {
        step: 2,
        label: "E.164 Carrier Lookup",
        detail: "ENUM / HLR identifies the recipient's current mobile operator",
        protocol: "SS7 / ENUM",
        latencyMs: 38,
        encrypted: false,
        kind: "discovery",
      },
      {
        step: 3,
        label: "Carrier Interconnect",
        detail: "Origin ISP/telco hands off via regulated interconnect hub",
        protocol: "SMSC / RCS UP",
        latencyMs: 92,
        encrypted: true,
        kind: "gateway",
      },
      {
        step: 4,
        label: "Radio Delivery",
        detail: `${recipientHandle} receives on any SIM, phone, or carrier worldwide`,
        protocol: "5G / LTE",
        latencyMs: 45,
        encrypted: true,
        kind: "destination",
      },
    ];
  }

  // Bridged platforms (WhatsApp, Telegram, Signal, Discord, Slack) or XMPP/Custom
  return [
    ...base,
    {
      step: 2,
      label: protocol === "xmpp" ? "DNS SRV Discovery" : "Bridge Lookup",
      detail:
        protocol === "xmpp"
          ? `Lookup _xmpp-server._tcp.${domain}`
          : `Map ${recipientHandle} to puppet identity on ${domain}`,
      protocol: protocol === "xmpp" ? "DNS SRV" : "Bridge API",
      latencyMs: 26,
      encrypted: true,
      kind: "discovery",
    },
    {
      step: 3,
      label: protocol === "xmpp" ? "OMEMO Encrypt" : "Protocol Translation",
      detail:
        protocol === "xmpp"
          ? "Sealed with OMEMO double-ratchet keys"
          : `Translate open event into native ${meta.shortLabel} format`,
      protocol: protocol === "xmpp" ? "OMEMO" : "Puppet Gateway",
      latencyMs: 14,
      encrypted: protocol !== "discord" && protocol !== "slack",
      kind: protocol === "xmpp" ? "encrypt" : "gateway",
    },
    {
      step: 4,
      label: `${meta.shortLabel} Relay`,
      detail: `Transport delivered via ${meta.transport}`,
      protocol: meta.shortLabel,
      latencyMs: 74,
      encrypted: true,
      kind: "relay",
    },
    {
      step: 5,
      label: "Recipient App",
      detail: `${recipientHandle} replies normally from their native app`,
      protocol: meta.shortLabel,
      latencyMs: 19,
      encrypted: true,
      kind: "destination",
    },
  ];
}

export interface InteropComparisonRow {
  dimension: string;
  upi: string;
  email: string;
  telecom: string;
  nexus: string;
}

export const INTEROP_COMPARISONS: InteropComparisonRow[] = [
  {
    dimension: "Universal Address",
    upi: "name@bankhandle (VPA)",
    email: "alice@domain.com",
    telecom: "+91 98765 43210 (E.164)",
    nexus: "@you:homeserver.org / sip:you@domain",
  },
  {
    dimension: "Discovery Layer",
    upi: "NPCI Central Directory",
    email: "DNS MX Records",
    telecom: "HLR / ENUM Carrier Tables",
    nexus: ".well-known + DNS SRV + STUN/ICE",
  },
  {
    dimension: "Routing Model",
    upi: "Open central switch (NPCI)",
    email: "Federated server-to-server (SMTP)",
    telecom: "Carrier interconnect gateways (SIP/SS7)",
    nexus: "Federated (Matrix/XMPP) + P2P (WebRTC) + Bridges",
  },
  {
    dimension: "Media / Payload",
    upi: "ISO-8583 / Open JSON APIs",
    email: "MIME text & attachments",
    telecom: "AMR / Opus audio + VoLTE video",
    nexus: "JSON events + MLS/Megolm + Opus/VP9",
  },
  {
    dimension: "Who Controls Data?",
    upi: "Your bank (switch routes only)",
    email: "Your chosen mail provider",
    telecom: "Your chosen carrier (MNP portable)",
    nexus: "You / your chosen homeserver",
  },
  {
    dimension: "Why Chat Lags Behind",
    upi: "Mandated by regulator (RBI/NPCI)",
    email: "Born open before big platforms",
    telecom: "Licensed public spectrum mandate",
    nexus: "Closed silos resisted — now opening via Matrix, MLS/MIMI & DMA",
  },
];

/**
 * Generates a real SHA-256 verification fingerprint via Web Crypto API.
 */
export async function computeFingerprint(seed: string): Promise<string> {
  const fallback = () => {
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return Math.abs(hash).toString(16).padStart(8, "0").toUpperCase();
  };

  try {
    if (!globalThis.crypto?.subtle) {
      const f = fallback();
      return `${f} ${f} ${f} ${f}`;
    }
    const buf = new TextEncoder().encode(seed);
    const digest = await globalThis.crypto.subtle.digest("SHA-256", buf);
    const hex = Array.from(new Uint8Array(digest))
      .slice(0, 12)
      .map((b) => b.toString(16).padStart(2, "0").toUpperCase())
      .join("");
    return hex.match(/.{1,4}/g)?.join(" ") || hex;
  } catch {
    return fallback();
  }
}

/**
 * Local heuristic scanner for unknown incoming handles & message content.
 * Runs 100% client-side with zero telemetry.
 */
export function assessSenderRisk(handle: string, preview: string): {
  riskLevel: "low" | "medium" | "high";
  reasons: string[];
} {
  const reasons: string[] = [];
  const lowerMsg = preview.toLowerCase();
  const lowerHandle = handle.toLowerCase();

  const urgentWords = ["urgent", "verify now", "account suspended", "otp", "wire", "gift card", "click here", "kyc expire"];
  const matchedUrgent = urgentWords.filter((w) => lowerMsg.includes(w));
  if (matchedUrgent.length > 0) {
    reasons.push(`Contains urgency/credential keywords: ${matchedUrgent.join(", ")}`);
  }

  if (/https?:\/\/[^\s]+/i.test(preview)) {
    reasons.push("Includes an external clickable link from an unverified sender");
  }

  if (/\d{5,}/.test(lowerHandle) && lowerHandle.includes("support")) {
    reasons.push("Handle mimics support with numeric suffix");
  }

  if (!handle.includes(":") && !handle.includes("@") && !handle.startsWith("+")) {
    reasons.push("Unrecognized address format (cannot verify origin server)");
  }

  if (reasons.length >= 2) return { riskLevel: "high", reasons };
  if (reasons.length === 1) return { riskLevel: "medium", reasons };
  return {
    riskLevel: "low",
    reasons: ["No suspicious link or urgency patterns detected locally."],
  };
}

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
