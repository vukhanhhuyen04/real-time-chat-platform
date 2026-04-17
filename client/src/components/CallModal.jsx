// src/components/CallModal.jsx
import React, { useEffect, useRef } from "react";
import { useWebRTC } from "../hooks/useWebRTC";
import socketService from "../services/socket.service";

export default function CallModal({ callState, currentUser, onEnd }) {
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

  // Khi modal mount: bắt đầu luồng WebRTC
    const calledRef = useRef(false);
    const incomingStarted = useRef(false);

    // Khi modal mount
    useEffect(() => {
    if (callState.status === "connecting" && !calledRef.current) {
        calledRef.current = true;
        if (!callState.isIncoming) {
        // Caller: tạo offer
        startOutgoingCall(targetUserId, callState.callType);
        } else if (callState.offer) {
        // Callee: đã có offer sẵn khi mount
        incomingStarted.current = true;
        startIncomingCall(targetUserId, callState.offer, callState.callType);
        }
    }
    return () => { cleanup(); };
    }, []);

    // Callee: offer đến SAU khi modal mount
    useEffect(() => {
    if (
        callState.status === "connecting" &&
        callState.isIncoming &&
        callState.offer &&
        !incomingStarted.current
    ) {
        incomingStarted.current = true;
        startIncomingCall(targetUserId, callState.offer, callState.callType);
    }
    }, [callState.offer]);

  // Gắn stream vào video elements
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  const handleEnd = () => {
    socketService.endCall(targetUserId, callState.callId);
    cleanup();
    onEnd();
  };

  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "#1a1a2e",
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      zIndex: 9999,
    }}>
      {/* Video area */}
      <div style={{ position: "relative", width: "100%", flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {/* Remote video (lớn) */}
        {isVideo ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <div style={{ textAlign: "center", color: "#fff" }}>
            <div style={{
              width: 100, height: 100, borderRadius: "50%",
              background: "#3dbd6b", display: "flex",
              alignItems: "center", justifyContent: "center",
              fontSize: 36, fontWeight: 700, margin: "0 auto 16px"
            }}>
              {callState.user?.name?.[0]?.toUpperCase() || "?"}
            </div>
            <p style={{ fontSize: 20, fontWeight: 700 }}>
              {callState.user?.name || "Người dùng"}
            </p>
            <p style={{ color: "#aaa", marginTop: 8 }}>
              {remoteStream ? "Đang kết nối..." : "Đang đổ chuông..."}
            </p>
          </div>
        )}

        {/* Local video (nhỏ, góc phải) */}
        {isVideo && (
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            style={{
              position: "absolute", bottom: 16, right: 16,
              width: 120, height: 90,
              borderRadius: 12,
              objectFit: "cover",
              border: "2px solid rgba(255,255,255,0.3)",
            }}
          />
        )}
      </div>

      {/* Controls */}
      <div style={{
        display: "flex", gap: 20, padding: "24px",
        background: "rgba(0,0,0,0.4)",
        borderRadius: "20px 20px 0 0",
        width: "100%", justifyContent: "center",
      }}>
        <ControlBtn
          active={isMicOn}
          onClick={toggleMic}
          label={isMicOn ? "Tắt mic" : "Bật mic"}
          icon={isMicOn ? "🎙️" : "🔇"}
        />

        {isVideo && (
          <ControlBtn
            active={isCameraOn}
            onClick={toggleCamera}
            label={isCameraOn ? "Tắt cam" : "Bật cam"}
            icon={isCameraOn ? "📷" : "🚫"}
          />
        )}

        <ControlBtn
          color="#ef4444"
          onClick={handleEnd}
          label="Kết thúc"
          icon="📵"
        />
      </div>
    </div>
  );
}

function ControlBtn({ active = true, color, onClick, label, icon }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: 60, height: 60, borderRadius: "50%",
        border: "none",
        background: color || (active ? "rgba(255,255,255,0.2)" : "#555"),
        color: "#fff", fontSize: 22,
        cursor: "pointer",
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        gap: 2,
      }}
      title={label}
    >
      {icon}
      <span style={{ fontSize: 9 }}>{label}</span>
    </button>
  );
}