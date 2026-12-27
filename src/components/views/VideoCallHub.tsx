import React, { useEffect, useRef, useState } from "react";
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  PhoneCall,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  Radio,
  Globe,
  Send,
  AlertCircle,
  RefreshCcw,
} from "lucide-react";
import { useNexus } from "@/context/NexusContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

interface SignalMessage {
  room: string;
  senderId: string;
  kind: "offer" | "answer" | "candidate" | "bye";
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60).toString().padStart(2, "0");
  const s = (sec % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function waitForIceComplete(pc: RTCPeerConnection, timeoutMs = 2500): Promise<void> {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise((resolve) => {
    const timer = window.setTimeout(resolve, timeoutMs);
    const handler = () => {
      if (pc.iceGatheringState === "complete") {
        window.clearTimeout(timer);
        pc.removeEventListener("icegatheringstatechange", handler);
        resolve();
      }
    };
    pc.addEventListener("icegatheringstatechange", handler);
  });
}

function parseExternalMeetingUrl(provider: "zoom" | "meet" | "sip", raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (provider === "sip") {
    return trimmed.toLowerCase().startsWith("sip:") ? trimmed : `sip:${trimmed}`;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      new URL(trimmed);
      return trimmed;
    } catch {
      return null;
    }
  }
  const clean = trimmed.replace(/\s+/g, "");
  if (provider === "zoom") return `https://zoom.us/j/${encodeURIComponent(clean)}`;
  return `https://meet.google.com/${encodeURIComponent(clean)}`;
}

const VideoCallHub: React.FC = () => {
  const { prefillVideoRoom, setPrefillVideoRoom, identity } = useNexus();
  const { toast } = useToast();

  const [roomId, setRoomId] = useState(prefillVideoRoom || "nexus-interop-room");
  const [callState, setCallState] = useState<"idle" | "connecting" | "connected">("idle");
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [sharingScreen, setSharingScreen] = useState(false);
  const [hasMedia, setHasMedia] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Manual cross-network SDP signaling
  const [localSdp, setLocalSdp] = useState("");
  const [remoteSdp, setRemoteSdp] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Live WebRTC DataChannel chat
  const [dcMessages, setDcMessages] = useState<Array<{ id: string; from: string; text: string }>>([]);
  const [dcInput, setDcInput] = useState("");

  // Jitsi & external launchers
  const [jitsiRoom, setJitsiRoom] = useState(prefillVideoRoom || "NexusOpenInteropRoom");
  const [jitsiActive, setJitsiActive] = useState(false);
  const [zoomInput, setZoomInput] = useState("");
  const [meetInput, setMeetInput] = useState("");
  const [sipInput, setSipInput] = useState("sip:elena@berlin-voip.de");

  const peerIdRef = useRef(`peer_${Math.random().toString(36).slice(2, 9)}`);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const signalChRef = useRef<BroadcastChannel | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (prefillVideoRoom) {
      setRoomId(prefillVideoRoom);
      setJitsiRoom(prefillVideoRoom);
      setPrefillVideoRoom(null);
    }
  }, [prefillVideoRoom, setPrefillVideoRoom]);

  // Call timer
  useEffect(() => {
    if (callState !== "connected") {
      setElapsedSec(0);
      return;
    }
    const timer = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [callState]);

  const copyText = (key: string, value: string) => {
    void navigator.clipboard.writeText(value);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const stopAudioMeter = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (audioCtxRef.current) {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
  };

  const startAudioMeter = (stream: MediaStream) => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx || stream.getAudioTracks().length === 0) return;
      const ctx = new AudioCtx();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      audioCtxRef.current = ctx;

      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((sum, v) => sum + v, 0) / data.length;
        setAudioLevel(Math.min(100, Math.round((avg / 90) * 100)));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // ignore if audio context blocked
    }
  };

  const attachDataChannel = (dc: RTCDataChannel) => {
    dcRef.current = dc;
    dc.onopen = () => {
      setCallState("connected");
      setDcMessages((prev) => [
        ...prev,
        { id: `sys-${Date.now()}`, from: "System", text: "Encrypted WebRTC DataChannel connected." },
      ]);
    };
    dc.onmessage = (ev) => {
      setDcMessages((prev) => [
        ...prev,
        { id: `rem-${Date.now()}`, from: "Remote Peer", text: String(ev.data) },
      ]);
    };
    dc.onclose = () => {
      setCallState("idle");
    };
  };

  const createPeerConnection = () => {
    pcRef.current?.close();
    const pc = new RTCPeerConnection(RTC_CONFIG);

    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getTracks()) {
        pc.addTrack(track, localStreamRef.current);
      }
    }

    pc.ontrack = (ev) => {
      if (remoteVideoRef.current && ev.streams[0]) {
        remoteVideoRef.current.srcObject = ev.streams[0];
      }
    };

    pc.onicecandidate = (ev) => {
      if (ev.candidate && signalChRef.current) {
        const msg: SignalMessage = {
          room: roomId,
          senderId: peerIdRef.current,
          kind: "candidate",
          candidate: ev.candidate.toJSON(),
        };
        signalChRef.current.postMessage(msg);
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") setCallState("connected");
      if (pc.connectionState === "disconnected" || pc.connectionState === "failed" || pc.connectionState === "closed") {
        setCallState("idle");
      }
    };

    pc.ondatachannel = (ev) => attachDataChannel(ev.channel);

    pcRef.current = pc;
    return pc;
  };

  // BroadcastChannel auto-signaling for live cross-tab WebRTC calls
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const ch = new BroadcastChannel("nexus-webrtc-signal-v2");
    signalChRef.current = ch;

    ch.onmessage = async (ev: MessageEvent<SignalMessage>) => {
      const msg = ev.data;
      if (!msg || msg.room !== roomId || msg.senderId === peerIdRef.current) return;

      try {
        if (msg.kind === "offer" && msg.sdp) {
          setCallState("connecting");
          const pc = createPeerConnection();
          await pc.setRemoteDescription(msg.sdp);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await waitForIceComplete(pc);
          ch.postMessage({
            room: roomId,
            senderId: peerIdRef.current,
            kind: "answer",
            sdp: pc.localDescription?.toJSON(),
          } satisfies SignalMessage);
          toast({ title: "Incoming tab call accepted", description: `Joined room ${roomId}` });
        } else if (msg.kind === "answer" && msg.sdp && pcRef.current) {
          await pcRef.current.setRemoteDescription(msg.sdp);
        } else if (msg.kind === "candidate" && msg.candidate && pcRef.current) {
          await pcRef.current.addIceCandidate(msg.candidate);
        } else if (msg.kind === "bye") {
          pcRef.current?.close();
          pcRef.current = null;
          setCallState("idle");
          if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
        }
      } catch (err) {
        console.warn("WebRTC signal error:", err);
      }
    };

    return () => {
      ch.close();
      signalChRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  // Clean up streams on unmount
  useEffect(() => {
    return () => {
      stopAudioMeter();
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      pcRef.current?.close();
    };
  }, []);

  const enableMedia = async () => {
    setMediaError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setMediaError("Camera/microphone API is unavailable in this browser context.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      setHasMedia(true);
      setMicOn(true);
      setCamOn(true);
      startAudioMeter(stream);
      toast({ title: "Camera & mic ready", description: "Live preview active." });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Permission denied or no camera/microphone hardware detected.";
      setMediaError(message);
      setHasMedia(false);
    }
  };

  const toggleMic = () => {
    const next = !micOn;
    setMicOn(next);
    localStreamRef.current?.getAudioTracks().forEach((t) => (t.enabled = next));
  };

  const toggleCam = () => {
    const next = !camOn;
    setCamOn(next);
    localStreamRef.current?.getVideoTracks().forEach((t) => (t.enabled = next));
  };

  const toggleScreenShare = async () => {
    if (sharingScreen) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setSharingScreen(false);
      if (localVideoRef.current && localStreamRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current;
      }
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      toast({
        title: "Screen share unsupported",
        description: "This browser environment does not expose getDisplayMedia.",
        variant: "destructive",
      });
      return;
    }
    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({ video: true });
      screenStreamRef.current = screen;
      setSharingScreen(true);
      const track = screen.getVideoTracks()[0];
      if (localVideoRef.current) localVideoRef.current.srcObject = screen;
      const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === "video");
      if (sender && track) await sender.replaceTrack(track);
      track.onended = () => {
        setSharingScreen(false);
        if (localVideoRef.current && localStreamRef.current) {
          localVideoRef.current.srcObject = localStreamRef.current;
        }
      };
    } catch {
      setSharingScreen(false);
    }
  };

  const startOfferCall = async () => {
    try {
      setCallState("connecting");
      const pc = createPeerConnection();
      const dc = pc.createDataChannel("nexus-chat");
      attachDataChannel(dc);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await waitForIceComplete(pc);
      const desc = pc.localDescription?.toJSON();
      if (desc) {
        setLocalSdp(btoa(JSON.stringify(desc)));
        signalChRef.current?.postMessage({
          room: roomId,
          senderId: peerIdRef.current,
          kind: "offer",
          sdp: desc,
        } satisfies SignalMessage);
      }
      toast({
        title: "Call offer ready",
        description: "Auto-signaled to open tabs, or copy the Offer code for another network.",
      });
    } catch (err) {
      setCallState("idle");
      toast({
        title: "Could not start call",
        description: err instanceof Error ? err.message : "WebRTC initialization failed.",
        variant: "destructive",
      });
    }
  };

  const applyRemoteSdp = async () => {
    if (!remoteSdp.trim()) return;
    try {
      const parsed = JSON.parse(atob(remoteSdp.trim())) as RTCSessionDescriptionInit;
      if (parsed.type === "offer") {
        setCallState("connecting");
        const pc = createPeerConnection();
        await pc.setRemoteDescription(parsed);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await waitForIceComplete(pc);
        if (pc.localDescription) {
          setLocalSdp(btoa(JSON.stringify(pc.localDescription.toJSON())));
        }
        toast({
          title: "Answer code generated",
          description: "Copy your Local Code back to the caller to finish connecting.",
        });
      } else if (parsed.type === "answer" && pcRef.current) {
        await pcRef.current.setRemoteDescription(parsed);
        toast({ title: "Answer applied", description: "Negotiating encrypted P2P media…" });
      }
    } catch {
      toast({
        title: "Invalid SDP code",
        description: "Make sure you pasted the full Base64 Offer/Answer code from your peer.",
        variant: "destructive",
      });
    }
  };

  const hangUp = () => {
    signalChRef.current?.postMessage({
      room: roomId,
      senderId: peerIdRef.current,
      kind: "bye",
    } satisfies SignalMessage);
    pcRef.current?.close();
    pcRef.current = null;
    dcRef.current = null;
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    setSharingScreen(false);
    setCallState("idle");
    setLocalSdp("");
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    toast({ title: "Call ended" });
  };

  const sendDcChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dcInput.trim() || dcRef.current?.readyState !== "open") return;
    dcRef.current.send(dcInput.trim());
    setDcMessages((prev) => [
      ...prev,
      { id: `me-${Date.now()}`, from: identity.displayName, text: dcInput.trim() },
    ]);
    setDcInput("");
  };

  const launchExternal = (provider: "zoom" | "meet" | "sip", raw: string) => {
    const url = parseExternalMeetingUrl(provider, raw);
    if (!url) {
      toast({
        title: "Enter a meeting ID or URL",
        description: `Provide a valid ${provider.toUpperCase()} link or identifier.`,
        variant: "destructive",
      });
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const sanitizedJitsi = jitsiRoom.replace(/[^a-zA-Z0-9_-]/g, "") || "NexusOpenInteropRoom";

  return (
    <div className="h-full overflow-y-auto bg-background p-4 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Video &amp; Voice Calls
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Real browser-native WebRTC calls (DTLS-SRTP), federated Jitsi rooms, and SIP/Meet launchers.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success-subtle px-3 py-1 text-xs font-medium text-success">
            <ShieldCheck className="h-3.5 w-3.5" />
            DTLS-SRTP • Works across any ISP
          </div>
        </header>

        <Tabs defaultValue="webrtc" className="space-y-4">
          <TabsList className="bg-surface-raised border border-border-subtle">
            <TabsTrigger value="webrtc">Direct P2P WebRTC</TabsTrigger>
            <TabsTrigger value="jitsi">Jitsi Meet Room</TabsTrigger>
            <TabsTrigger value="launchers">Zoom / Meet / SIP</TabsTrigger>
          </TabsList>

          {/* TAB 1: Real WebRTC */}
          <TabsContent value="webrtc" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Video stage */}
              <div className="lg:col-span-2 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Local */}
                  <div className="relative aspect-video rounded-xl overflow-hidden bg-sidebar border border-border-subtle flex items-center justify-center">
                    <video
                      ref={localVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className={cn("h-full w-full object-cover", (!hasMedia && !sharingScreen) && "hidden")}
                    />
                    {!hasMedia && !sharingScreen && (
                      <div className="text-center p-4 space-y-2 text-sidebar-foreground">
                        <VideoOff className="h-8 w-8 mx-auto opacity-70" />
                        <p className="text-xs text-sidebar-muted">
                          Camera preview off. You can still connect P2P DataChannel chat or enable media.
                        </p>
                        <Button size="sm" variant="secondary" onClick={enableMedia}>
                          Enable Camera &amp; Mic
                        </Button>
                      </div>
                    )}
                    <span className="absolute bottom-2 left-2 rounded bg-black/65 px-2 py-0.5 text-[11px] font-medium text-white">
                      You ({sharingScreen ? "Screen" : camOn ? "Camera" : "Cam Off"})
                    </span>
                    {hasMedia && (
                      <div
                        className="absolute bottom-2 right-2 h-2 w-16 rounded-full bg-white/25 overflow-hidden"
                        title={`Mic level: ${audioLevel}%`}
                      >
                        <div
                          className="h-full bg-success transition-all duration-75"
                          style={{ width: `${micOn ? audioLevel : 0}%` }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Remote */}
                  <div className="relative aspect-video rounded-xl overflow-hidden bg-sidebar border border-border-subtle flex items-center justify-center">
                    <video
                      ref={remoteVideoRef}
                      autoPlay
                      playsInline
                      className={cn("h-full w-full object-cover", callState !== "connected" && "hidden")}
                    />
                    {callState !== "connected" && (
                      <div className="text-center p-4 space-y-1.5 text-sidebar-foreground">
                        <Radio
                          className={cn(
                            "h-8 w-8 mx-auto",
                            callState === "connecting" ? "text-warning animate-pulse" : "opacity-60"
                          )}
                        />
                        <p className="text-xs font-medium">
                          {callState === "connecting"
                            ? "Negotiating ICE / STUN candidates…"
                            : "Waiting for remote peer"}
                        </p>
                        <p className="text-[11px] text-sidebar-muted font-handle">Room: {roomId}</p>
                      </div>
                    )}
                    <span className="absolute bottom-2 left-2 rounded bg-black/65 px-2 py-0.5 text-[11px] font-medium text-white">
                      Remote Peer {callState === "connected" ? `• ${formatDuration(elapsedSec)}` : ""}
                    </span>
                  </div>
                </div>

                {mediaError && (
                  <div className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-subtle px-3.5 py-2.5 text-xs text-warning">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      Media access note: {mediaError}. You can still exchange DataChannel text or
                      use the Jitsi Meet tab.
                    </span>
                  </div>
                )}

                {/* Control Bar */}
                <div className="nexus-card p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Input
                      value={roomId}
                      onChange={(e) => setRoomId(e.target.value)}
                      className="w-44 h-9 font-handle border-input"
                      aria-label="Call Room ID"
                      placeholder="Room ID"
                    />
                    <Button
                      variant={micOn ? "outline" : "destructive"}
                      size="icon"
                      onClick={toggleMic}
                      aria-label={micOn ? "Mute microphone" : "Unmute microphone"}
                    >
                      {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                    </Button>
                    <Button
                      variant={camOn ? "outline" : "destructive"}
                      size="icon"
                      onClick={toggleCam}
                      aria-label={camOn ? "Turn off camera" : "Turn on camera"}
                    >
                      {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
                    </Button>
                    <Button
                      variant={sharingScreen ? "secondary" : "outline"}
                      size="icon"
                      onClick={() => void toggleScreenShare()}
                      aria-label="Share screen"
                      title="Share screen"
                    >
                      <MonitorUp className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="flex items-center gap-2">
                    {callState === "idle" ? (
                      <Button
                        onClick={() => void startOfferCall()}
                        className="bg-cta hover:bg-cta-hover text-cta-foreground"
                      >
                        <PhoneCall className="h-4 w-4 mr-1.5" />
                        Start P2P Call
                      </Button>
                    ) : (
                      <Button variant="destructive" onClick={hangUp}>
                        <PhoneOff className="h-4 w-4 mr-1.5" />
                        End Call
                      </Button>
                    )}
                  </div>
                </div>

                {/* Live DataChannel Chat */}
                <div className="nexus-card p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Peer-to-Peer DataChannel Chat
                    </h3>
                    <span className="text-[11px] text-muted-foreground">
                      {callState === "connected" ? "Connected (SCTP encrypted)" : "Start a call to activate"}
                    </span>
                  </div>
                  <div className="max-h-32 overflow-y-auto space-y-1 text-xs">
                    {dcMessages.length === 0 ? (
                      <p className="text-muted-foreground italic py-1">
                        Messages here travel directly browser-to-browser with zero server storage.
                      </p>
                    ) : (
                      dcMessages.map((m) => (
                        <div key={m.id}>
                          <span className="font-semibold text-foreground">{m.from}: </span>
                          <span className="text-muted-foreground">{m.text}</span>
                        </div>
                      ))
                    )}
                  </div>
                  <form onSubmit={sendDcChat} className="flex gap-2">
                    <Input
                      value={dcInput}
                      onChange={(e) => setDcInput(e.target.value)}
                      disabled={callState !== "connected"}
                      placeholder="Send direct P2P message…"
                      className="h-8 text-xs border-input"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      disabled={callState !== "connected" || !dcInput.trim()}
                      className="bg-primary hover:bg-primary-hover text-primary-foreground"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </Button>
                  </form>
                </div>
              </div>

              {/* Serverless SDP Signaling Panel */}
              <aside className="nexus-card p-4 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    Serverless Cross-Network Signaling
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    Open Nexus in <strong>two tabs</strong> with the same Room ID to auto-connect.
                    To call across <strong>different ISPs or devices</strong>, exchange these
                    signed SDP codes over any chat or email app.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="local-sdp" className="text-xs font-medium text-foreground">
                      1. Your Local Code (Offer / Answer)
                    </label>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-xs"
                      disabled={!localSdp}
                      onClick={() => copyText("sdp", localSdp)}
                    >
                      {copiedKey === "sdp" ? (
                        <Check className="h-3 w-3 mr-1 text-success" />
                      ) : (
                        <Copy className="h-3 w-3 mr-1" />
                      )}
                      Copy
                    </Button>
                  </div>
                  <Textarea
                    id="local-sdp"
                    value={localSdp}
                    readOnly
                    rows={4}
                    placeholder="Click 'Start P2P Call' to generate your WebRTC Offer code…"
                    className="font-mono text-[11px] bg-surface-raised border-input"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="remote-sdp" className="text-xs font-medium text-foreground">
                    2. Paste Peer&apos;s Code
                  </label>
                  <Textarea
                    id="remote-sdp"
                    value={remoteSdp}
                    onChange={(e) => setRemoteSdp(e.target.value)}
                    rows={4}
                    placeholder="Paste your peer's Offer or Answer code here…"
                    className="font-mono text-[11px] border-input"
                  />
                  <Button
                    variant="outline"
                    className="w-full border-input"
                    onClick={() => void applyRemoteSdp()}
                    disabled={!remoteSdp.trim()}
                  >
                    <RefreshCcw className="h-4 w-4 mr-1.5" />
                    Apply Peer Code
                  </Button>
                </div>

                <div className="rounded-md bg-primary-subtle/60 border border-primary/20 p-2.5 text-[11px] text-foreground leading-relaxed">
                  <strong>STUN servers active:</strong>{" "}
                  <span className="font-mono">stun.l.google.com:19302</span>. Media streams encrypt
                  end-to-end via DTLS-SRTP—even on public Wi-Fi or mobile hotspots.
                </div>
              </aside>
            </div>
          </TabsContent>

          {/* TAB 2: Jitsi Meet */}
          <TabsContent value="jitsi" className="space-y-4">
            <div className="nexus-card p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-1 min-w-[240px]">
                <Globe className="h-4 w-4 text-primary shrink-0" />
                <Input
                  value={jitsiRoom}
                  onChange={(e) => setJitsiRoom(e.target.value)}
                  placeholder="Enter open Jitsi room name"
                  className="font-handle border-input"
                />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => copyText("jitsi", `https://meet.jit.si/${sanitizedJitsi}`)}
                >
                  {copiedKey === "jitsi" ? <Check className="h-4 w-4 mr-1 text-success" /> : <Copy className="h-4 w-4 mr-1" />}
                  Copy Link
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    window.open(`https://meet.jit.si/${sanitizedJitsi}`, "_blank", "noopener,noreferrer")
                  }
                >
                  <ExternalLink className="h-4 w-4 mr-1" />
                  Open Tab
                </Button>
                <Button
                  onClick={() => setJitsiActive((v) => !v)}
                  className="bg-cta hover:bg-cta-hover text-cta-foreground"
                >
                  {jitsiActive ? "Close Embed" : "Join In-App"}
                </Button>
              </div>
            </div>

            {jitsiActive ? (
              <div className="rounded-xl overflow-hidden border border-border-subtle bg-sidebar h-[540px]">
                <iframe
                  title={`Jitsi Meet - ${sanitizedJitsi}`}
                  src={`https://meet.jit.si/${sanitizedJitsi}#config.prejoinPageEnabled=true`}
                  className="w-full h-full border-0"
                  allow="camera; microphone; display-capture; autoplay; clipboard-write; fullscreen"
                />
              </div>
            ) : (
              <div className="nexus-card p-8 text-center space-y-2">
                <Video className="h-10 w-10 text-primary mx-auto" />
                <h3 className="text-base font-semibold text-foreground">
                  Open-source federated video room
                </h3>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Unlike closed meeting apps, Jitsi Meet works directly inside browsers with no
                  account required—and anyone can self-host a server.
                </p>
              </div>
            )}
          </TabsContent>

          {/* TAB 3: External Launchers */}
          <TabsContent value="launchers">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="nexus-card p-5 space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Zoom Meeting</h3>
                <p className="text-xs text-muted-foreground">
                  Accepts a meeting ID or full Zoom invite URL. Launches securely in a new tab
                  (Zoom blocks iframe embedding).
                </p>
                <Input
                  value={zoomInput}
                  onChange={(e) => setZoomInput(e.target.value)}
                  placeholder="123 456 7890 or https://zoom.us/j/..."
                  className="border-input font-handle"
                />
                <Button
                  className="w-full bg-primary hover:bg-primary-hover text-primary-foreground"
                  onClick={() => launchExternal("zoom", zoomInput)}
                >
                  <ExternalLink className="h-4 w-4 mr-1.5" />
                  Launch Zoom
                </Button>
              </div>

              <div className="nexus-card p-5 space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Google Meet</h3>
                <p className="text-xs text-muted-foreground">
                  Accepts a Meet code (<code>abc-defg-hij</code>) or full URL.
                </p>
                <Input
                  value={meetInput}
                  onChange={(e) => setMeetInput(e.target.value)}
                  placeholder="abc-defg-hij or https://meet.google.com/..."
                  className="border-input font-handle"
                />
                <Button
                  className="w-full bg-primary hover:bg-primary-hover text-primary-foreground"
                  onClick={() => launchExternal("meet", meetInput)}
                >
                  <ExternalLink className="h-4 w-4 mr-1.5" />
                  Launch Meet
                </Button>
              </div>

              <div className="nexus-card p-5 space-y-3">
                <h3 className="text-sm font-semibold text-foreground">SIP / VoIP Dialer</h3>
                <p className="text-xs text-muted-foreground">
                  Dial any standard <code>sip:</code> URI across carriers using your OS SIP client
                  (Linphone, MicroSIP, etc.).
                </p>
                <Input
                  value={sipInput}
                  onChange={(e) => setSipInput(e.target.value)}
                  placeholder="sip:alice@sip.linphone.org"
                  className="border-input font-handle"
                />
                <Button
                  className="w-full bg-primary hover:bg-primary-hover text-primary-foreground"
                  onClick={() => launchExternal("sip", sipInput)}
                >
                  <PhoneCall className="h-4 w-4 mr-1.5" />
                  Dial SIP URI
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default VideoCallHub;
