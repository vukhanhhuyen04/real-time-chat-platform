// src/components/CallModal.jsx
import React, { useEffect, useRef, useState } from "react";
import { useWebRTC } from "../hooks/useWebRTC";
import socketService from "../services/socket.service";

// ─── Icon SVGs ────────────────────────────────────────────────────────────────

const IconPhone = ({ stroke = "currentColor", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={stroke} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 16.92v3a2 2 0 01-2.18 2A19.79 19.79 0 013.1 4.18 2 2 0 015.09 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L9.09 9.91a16 16 0 006.99 7l1.27-1.27a2 2 0 012.11-.45c.907.34 1.85.573 2.81.7A2 2 0 0122 17.92z"/>
  </svg>
);

const IconPhoneOff = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.68 13.31a16 16 0 003.41 2.6l1.27-1.27a2 2 0 012.11-.45c.907.34 1.85.573 2.81.7A2 2 0 0122 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.42 19.42 0 01-3.45-3.45M2 2l20 20"/>
  </svg>
);

const IconMicOn = ({ stroke = "currentColor", size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"/>
    <path d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8"/>
  </svg>
);

const IconMicOff = ({ stroke = "currentColor", size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="1" y1="1" x2="23" y2="23"/>
    <path d="M9 9v3a3 3 0 005.12 2.12M15 9.34V4a3 3 0 00-5.94-.6"/>
    <path d="M17 16.95A7 7 0 015 12v-2m14 0v2a7 7 0 01-.11 1.23M12 19v4M8 23h8"/>
  </svg>
);

const IconCamOn = ({ stroke = "currentColor", size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="7" width="15" height="10" rx="2"/>
    <path d="M17 9l5-3v12l-5-3"/>
  </svg>
);

const IconCamOff = ({ stroke = "currentColor", size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 16v1a2 2 0 01-2 2H3a2 2 0 01-2-2V7a2 2 0 012-2h2m5.66 0H14a2 2 0 012 2v3.34l1 1L23 7v10"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
);

// ─── Styles (inline objects) ──────────────────────────────────────────────────

const S = {
  overlay: {
    position: "fixed",
    inset: 0,
    background: "#0b0d12",
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    zIndex: 9999,
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif",
  },
  // Top info bar
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    padding: "20px 24px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    zIndex: 10,
    background:
      "linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, transparent 100%)",
  },
  callTypeBadge: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    background: "rgba(255,255,255,0.08)",
    border: "0.5px solid rgba(255,255,255,0.14)",
    borderRadius: 20,
    padding: "5px 12px",
    fontSize: 12,
    color: "rgba(255,255,255,0.6)",
  },
  timerText: {
    fontSize: 13,
    fontWeight: 500,
    color: "rgba(255,255,255,0.45)",
    fontVariantNumeric: "tabular-nums",
    letterSpacing: "0.5px",
  },
  // Video section
  videoArea: {
    flex: 1,
    position: "relative",
    background: "#0f1117",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  remoteVideo: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },
  // Audio-only avatar
  avatarWrap: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 14,
  },
  avatarRing: {
    width: 100,
    height: 100,
    borderRadius: "50%",
    background: "#151b2e",
    border: "2px solid rgba(61,189,107,0.25)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 0 0 10px rgba(61,189,107,0.06)",
  },
  avatarLetter: {
    fontSize: 36,
    fontWeight: 500,
    color: "#3dbd6b",
  },
  callerName: {
    fontSize: 20,
    fontWeight: 500,
    color: "rgba(255,255,255,0.92)",
    margin: 0,
  },
  callStatus: {
    fontSize: 13,
    color: "rgba(255,255,255,0.38)",
    margin: 0,
    display: "flex",
    alignItems: "center",
    gap: 7,
  },
  // Local video (PiP)
  localVideo: {
    position: "absolute",
    bottom: 20,
    right: 20,
    width: 120,
    height: 88,
    borderRadius: 14,
    objectFit: "cover",
    border: "1.5px solid rgba(255,255,255,0.14)",
    background: "#1a1e2a",
  },
  // Bottom controls bar
  controlsBar: {
    padding: "20px 24px 28px",
    background: "#0b0d12",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    borderTop: "0.5px solid rgba(255,255,255,0.06)",
  },
  ctrlGroup: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 5,
  },
  ctrlLabel: {
    fontSize: 10,
    color: "rgba(255,255,255,0.35)",
    letterSpacing: "0.3px",
  },
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusDot() {
  return (
    <span
      style={{
        width: 6,
        height: 6,
        borderRadius: "50%",
        background: "#3dbd6b",
        display: "inline-block",
        animation: "ctrlBlink 1.4s ease-in-out infinite",
      }}
    />
  );
}

function ControlBtn({ active = true, isEnd = false, onClick, label, icon }) {
  const base = {
    width: isEnd ? 62 : 54,
    height: isEnd ? 62 : 54,
    borderRadius: "50%",
    border: "none",
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 0,
    outline: "none",
    transition: "transform 0.12s, background 0.15s",
  };

  const bg = isEnd
    ? "#dc2626"
    : active
    ? "rgba(255,255,255,0.1)"
    : "rgba(255,255,255,0.05)";

  const border = isEnd
    ? "none"
    : active
    ? "1px solid rgba(255,255,255,0.14)"
    : "1px solid rgba(255,255,255,0.07)";

  return (
    <div style={S.ctrlGroup}>
      <button
        onClick={onClick}
        style={{ ...base, background: bg, border }}
        onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.92)")}
        onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
        onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
        title={label}
      >
        {icon}
      </button>
      <span style={S.ctrlLabel}>{label}</span>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CallModal({ callState, currentUser, onEnd, onConnected}) {
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const {
    localStream,
    remoteStream,
    isMicOn,
    isCameraOn,
    startOutgoingCall,
    startIncomingCall,
    cleanup,
    toggleMic,
    toggleCamera,
  } = useWebRTC({ callState, onCallEnded: onEnd });

  const targetUserId = callState.user?._id || callState.user?.id;
  const isVideo = callState.callType === "video";

  // ── Call duration timer ──
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!remoteStream) return;

    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [remoteStream]); 

  useEffect(() => {
    if (!remoteStream || connectedOnceRef.current) return;

    connectedOnceRef.current = true;
    onConnected?.();
  }, [remoteStream, onConnected]);

  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  console.log("📞 CallModal render", { callState, targetUserId, isVideo });

  // ── WebRTC init (logic unchanged) ──
  const calledRef = useRef(false);
  const incomingStarted = useRef(false);
  const connectedOnceRef = useRef(false);

  useEffect(() => {
    console.log("📞 CallModal mounted", {
      status: callState.status,
      isIncoming: callState.isIncoming,
      targetUserId,
      hasOffer: !!callState.offer,
      callType: callState.callType,
    });

    if (callState.status === "connecting" && !calledRef.current) {
      calledRef.current = true;
      if (!callState.isIncoming) {
        console.log("📤 Caller bắt đầu tạo offer");
        startOutgoingCall(targetUserId, callState.callType);
      } else if (callState.offer) {
        console.log("📥 Callee đã có offer khi mount");
        incomingStarted.current = true;
        startIncomingCall(targetUserId, callState.offer, callState.callType);
      } else {
        console.log("⏳ Callee đang chờ offer...");
      }
    }
    return () => {
      console.log("📞 CallModal unmount");
      cleanup();
    };
  }, []);

  useEffect(() => {
    if (
      callState.status === "connecting" &&
      callState.isIncoming &&
      callState.offer &&
      !incomingStarted.current
    ) {
      console.log("📥 Offer đến sau khi modal mount, bắt đầu startIncomingCall");
      incomingStarted.current = true;
      startIncomingCall(targetUserId, callState.offer, callState.callType);
    }
  }, [callState.offer]);

  // ── Attach streams to video elements ──
  useEffect(() => {
    if (localVideoRef.current && localStream)
      localVideoRef.current.srcObject = localStream;
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream)
      remoteVideoRef.current.srcObject = remoteStream;
  }, [remoteStream]);

  const handleEnd = () => {
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }

    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }

    socketService.endCall(targetUserId, callState.callId);
    cleanup();
    onEnd?.();
  };

  const iconStroke = (on) =>
    on ? "rgba(255,255,255,0.88)" : "rgba(255,255,255,0.3)";

  return (
    <>
      {/* Keyframe for status dot pulse */}
      <style>{`
        @keyframes ctrlBlink {
          0%,100% { opacity:1 }
          50% { opacity:0.15 }
        }
      `}</style>

      <div style={S.overlay}>
        {/* ── Video / Audio area ── */}
        <div style={S.videoArea}>
          {/* Top bar: call type + timer */}
          <div style={S.topBar}>
            <div style={S.callTypeBadge}>
              {isVideo ? (
                <IconCamOn stroke="rgba(255,255,255,0.55)" size={13} />
              ) : (
                <IconPhone stroke="rgba(255,255,255,0.55)" size={13} />
              )}
              <span>{isVideo ? "Cuộc gọi video" : "Cuộc gọi thoại"}</span>
            </div>
            <span style={S.timerText}>{`${mm}:${ss}`}</span>
          </div>

          {/* Remote video (full) */}
          {isVideo ? (
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              style={S.remoteVideo}
            />
          ) : (
            /* Audio-only avatar */
            <div style={S.avatarWrap}>
              <div style={S.avatarRing}>
                <span style={S.avatarLetter}>
                  {callState.user?.name?.[0]?.toUpperCase() || "?"}
                </span>
              </div>
              <p style={S.callerName}>
                {callState.user?.name || "Người dùng"}
              </p>
              <p style={S.callStatus}>
                <StatusDot />
                {remoteStream ? "Đang kết nối..." : "Đang đổ chuông..."}
              </p>
            </div>
          )}

          {/* Local video PiP */}
          {isVideo && (
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              style={S.localVideo}
            />
          )}
        </div>

        {/* ── Controls bar ── */}
        <div style={S.controlsBar}>
          <ControlBtn
            active={isMicOn}
            onClick={toggleMic}
            label={isMicOn ? "Tắt mic" : "Bật mic"}
            icon={
              isMicOn ? (
                <IconMicOn stroke={iconStroke(true)} />
              ) : (
                <IconMicOff stroke={iconStroke(false)} />
              )
            }
          />

          {isVideo && (
            <ControlBtn
              active={isCameraOn}
              onClick={toggleCamera}
              label={isCameraOn ? "Tắt cam" : "Bật cam"}
              icon={
                isCameraOn ? (
                  <IconCamOn stroke={iconStroke(true)} />
                ) : (
                  <IconCamOff stroke={iconStroke(false)} />
                )
              }
            />
          )}

          <ControlBtn
            isEnd
            onClick={handleEnd}
            label="Kết thúc"
            icon={<IconPhoneOff />}
          />
        </div>
      </div>
    </>
  );
}