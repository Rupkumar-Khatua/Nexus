import React, { useMemo, useState } from "react";
import {
  Landmark,
  Mail,
  Phone,
  Globe,
  ArrowRight,
  MessageSquare,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useNexus } from "@/context/NexusContext";
import { INTEROP_COMPARISONS, parseAddress } from "@/lib/interop";
import ProtocolBadge from "@/components/ProtocolBadge";
import RouteInspector from "@/components/RouteInspector";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const SAMPLE_ADDRESSES = [
  { label: "UPI Handle", value: "arjun.mehta@okaxis" },
  { label: "Email (SMTP)", value: "meera@proton.me" },
  { label: "Phone / E.164", value: "+919820144556" },
  { label: "Matrix ID", value: "@priya:matrix.org" },
  { label: "SIP VoIP", value: "sip:elena@berlin-voip.de" },
  { label: "XMPP / Jabber", value: "dev@conversations.im" },
  { label: "WhatsApp Bridge", value: "wa:+919820144556" },
  { label: "Telegram Bridge", value: "tg:@rohan_interop" },
];

const PILLARS = [
  {
    icon: Landmark,
    title: "UPI (Payments)",
    handle: "name@okaxis → name@ybl",
    layer: "NPCI Switch + Open Bank APIs",
    insight:
      "You don't need the same bank or payment app. Separating your VPA handle from the app UI unlocked instant nationwide interoperability.",
  },
  {
    icon: Mail,
    title: "Email (SMTP / IMAP)",
    handle: "alice@gmail.com → bob@proton.me",
    layer: "DNS MX Lookup + Server Federation",
    insight:
      "Gmail, Outlook, and Proton run completely independent servers that agree on one open mail standard so every inbox stays reachable.",
  },
  {
    icon: Phone,
    title: "Telecom (PSTN / VoIP)",
    handle: "Airtel → Jio / AT&T",
    layer: "E.164 Numbers + SIP / Carrier Interconnect",
    insight:
      "Mobile networks route calls across rival ISPs and countries using globally portable numbers and shared voice/video codecs.",
  },
  {
    icon: Globe,
    title: "Nexus Open Messaging",
    handle: "@you:server → sip: / wa: / email",
    layer: "Matrix + MLS (RFC 9420) + WebRTC",
    insight:
      "The exact same split applied to chat & video: one calm inbox, federated addresses, P2P encrypted media, and open bridges to legacy silos.",
  },
];

const InteropLabView: React.FC = () => {
  const { startConversationWithHandle, identity } = useNexus();
  const [addressInput, setAddressInput] = useState("@priya:matrix.org");

  const parsed = useMemo(
    () => parseAddress(addressInput || "@priya:matrix.org", identity.handle),
    [addressInput, identity.handle]
  );

  return (
    <div className="h-full overflow-y-auto bg-background p-4 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Hero */}
        <header className="space-y-2 max-w-3xl">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary-subtle px-3 py-1 text-xs font-medium text-primary">
            <Layers className="h-3.5 w-3.5" />
            Architecture Blueprint
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Why UPI, Email &amp; Calls Interoperate — and How Chat Can Too
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Every open network succeeds by separating <strong>identity &amp; routing</strong> from{" "}
            <strong>the app you hold</strong>. Explore the exact protocols below and test any
            address in the live route simulator.
          </p>
        </header>

        {/* 4 Pillars */}
        <section aria-label="Interoperability pillars" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {PILLARS.map((p) => (
            <article key={p.title} className="nexus-card p-5 flex flex-col gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-subtle text-primary border border-primary/20">
                <p.icon className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-foreground">{p.title}</h2>
                <p className="font-handle text-[11px] text-primary">{p.handle}</p>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed flex-1">{p.insight}</p>
              <div className="pt-2 border-t border-border-subtle text-[11px] font-medium text-foreground">
                Rail: <span className="text-muted-foreground font-normal">{p.layer}</span>
              </div>
            </article>
          ))}
        </section>

        {/* Interactive Address Resolver & Route Trace */}
        <section className="nexus-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                Live Address Resolver &amp; Route Simulator
              </h2>
              <p className="text-xs text-muted-foreground">
                Type any handle below to see how Nexus detects the protocol, discovers the server,
                encrypts the payload, and routes delivery.
              </p>
            </div>
            {parsed.protocol !== "upi-ref" && (
              <Button
                onClick={() => startConversationWithHandle(parsed.normalized)}
                className="bg-cta hover:bg-cta-hover text-cta-foreground"
              >
                <MessageSquare className="h-4 w-4 mr-1.5" />
                Open Live Chat
              </Button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder="@user:matrix.org, alice@proton.me, +9198..., sip:bob@linphone.org"
              className="font-handle border-input bg-background"
              aria-label="Test communication address"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_ADDRESSES.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setAddressInput(item.value)}
                className="rounded-md border border-border-subtle bg-surface-raised px-2.5 py-1 text-xs hover:border-primary/60 transition-colors"
              >
                <span className="font-medium text-foreground">{item.label}: </span>
                <span className="font-handle text-muted-foreground">{item.value}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 pt-2">
            <div className="lg:col-span-2 space-y-3">
              <div className="rounded-lg border border-border-subtle bg-surface-raised p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Parsed Identity
                  </span>
                  <ProtocolBadge protocol={parsed.protocol} />
                </div>
                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between gap-2 border-b border-border-subtle pb-1.5">
                    <dt className="text-muted-foreground">User / Endpoint</dt>
                    <dd className="font-handle font-medium text-foreground truncate">{parsed.userPart}</dd>
                  </div>
                  <div className="flex justify-between gap-2 border-b border-border-subtle pb-1.5">
                    <dt className="text-muted-foreground">Target Domain / Relay</dt>
                    <dd className="font-handle font-medium text-foreground truncate">{parsed.domainPart}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Standard Status</dt>
                    <dd className="font-medium text-foreground">
                      {parsed.isInteropOpen ? (
                        <span className="inline-flex items-center gap-1 text-success">
                          <ShieldCheck className="h-3.5 w-3.5" /> Open Federation
                        </span>
                      ) : (
                        <span className="text-warning">Requires Bridge Gateway</span>
                      )}
                    </dd>
                  </div>
                </dl>
                <p className="text-xs text-muted-foreground leading-relaxed">{parsed.summary}</p>
              </div>

              <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-2 text-xs">
                <h3 className="font-semibold text-foreground">
                  The 4 Building Blocks for Chat &amp; Video Interop
                </h3>
                <ul className="space-y-1.5 text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <ArrowRight className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                    <span>
                      <strong>Matrix Federation</strong> — decentralized chat rooms &amp; VoIP
                      signaling across servers.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ArrowRight className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                    <span>
                      <strong>IETF MLS (RFC 9420) &amp; MIMI</strong> — open E2EE group messaging
                      standard adopted under interoperability mandates.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ArrowRight className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                    <span>
                      <strong>WebRTC + SIP / SDP</strong> — universal audio/video across ISPs
                      using Opus &amp; VP8/VP9/AV1 codecs.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <ArrowRight className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                    <span>
                      <strong>Open Bridges (mautrix-*)</strong> — connect walled gardens today
                      until native federation arrives.
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="lg:col-span-3">
              <RouteInspector
                protocol={parsed.protocol}
                hops={parsed.hops}
                title={`Simulated Route: ${parsed.normalized}`}
              />
            </div>
          </div>
        </section>

        {/* Side-by-Side Comparison Matrix */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            Side-by-Side Protocol Comparison
          </h2>
          <div className="nexus-card overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[700px]">
              <thead>
                <tr className="bg-surface-raised border-b border-border-subtle">
                  <th className="p-3.5 font-semibold text-foreground">Layer</th>
                  <th className="p-3.5 font-semibold text-foreground">UPI (India)</th>
                  <th className="p-3.5 font-semibold text-foreground">Email (SMTP)</th>
                  <th className="p-3.5 font-semibold text-foreground">Telecom (PSTN)</th>
                  <th className="p-3.5 font-semibold text-primary bg-primary-subtle/50">
                    Nexus (Chat &amp; Video)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {INTEROP_COMPARISONS.map((row) => (
                  <tr key={row.dimension} className="hover:bg-surface-raised/35">
                    <td className="p-3.5 font-semibold text-foreground">{row.dimension}</td>
                    <td className="p-3.5 text-muted-foreground">{row.upi}</td>
                    <td className="p-3.5 text-muted-foreground">{row.email}</td>
                    <td className="p-3.5 text-muted-foreground">{row.telecom}</td>
                    <td className="p-3.5 text-foreground font-medium bg-primary-subtle/25">
                      {row.nexus}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};

export default InteropLabView;
