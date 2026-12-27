import React from "react";
import {
  Globe,
  Video,
  Phone,
  Server,
  Mail,
  MessageCircle,
  Send,
  ShieldCheck,
  Hash,
  Briefcase,
  Smartphone,
  Landmark,
  Link2,
} from "lucide-react";
import { ProtocolId } from "@/types";
import { PROTOCOL_META } from "@/lib/interop";
import { cn } from "@/lib/utils";

export function ProtocolIcon({
  protocol,
  className = "h-3.5 w-3.5",
}: {
  protocol: ProtocolId;
  className?: string;
}) {
  switch (protocol) {
    case "matrix":
      return <Globe className={className} aria-hidden="true" />;
    case "webrtc":
      return <Video className={className} aria-hidden="true" />;
    case "sip":
      return <Phone className={className} aria-hidden="true" />;
    case "xmpp":
      return <Server className={className} aria-hidden="true" />;
    case "email":
      return <Mail className={className} aria-hidden="true" />;
    case "whatsapp":
      return <MessageCircle className={className} aria-hidden="true" />;
    case "telegram":
      return <Send className={className} aria-hidden="true" />;
    case "signal":
      return <ShieldCheck className={className} aria-hidden="true" />;
    case "discord":
      return <Hash className={className} aria-hidden="true" />;
    case "slack":
      return <Briefcase className={className} aria-hidden="true" />;
    case "sms":
      return <Smartphone className={className} aria-hidden="true" />;
    case "upi-ref":
      return <Landmark className={className} aria-hidden="true" />;
    default:
      return <Link2 className={className} aria-hidden="true" />;
  }
}

interface ProtocolBadgeProps {
  protocol: ProtocolId;
  compact?: boolean;
  className?: string;
}

/**
 * ChromaMind CVD-safe badge: never relies on color alone — always renders icon + short label.
 */
const ProtocolBadge: React.FC<ProtocolBadgeProps> = ({
  protocol,
  compact = false,
  className,
}) => {
  const meta = PROTOCOL_META[protocol] || PROTOCOL_META.custom;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border font-medium whitespace-nowrap",
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs",
        meta.badgeClass,
        className
      )}
      title={meta.description}
    >
      <ProtocolIcon protocol={protocol} className={compact ? "h-3 w-3 shrink-0" : "h-3.5 w-3.5 shrink-0"} />
      <span>{meta.shortLabel}</span>
    </span>
  );
};

export default ProtocolBadge;
