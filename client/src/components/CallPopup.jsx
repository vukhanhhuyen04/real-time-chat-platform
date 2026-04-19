import React from "react";

// ─── Shared icon components ───────────────────────────────────────────────────

const IconPhone = ({ stroke = "currentColor", size = 14 }) => (
  <svg
    width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke={stroke} strokeWidth="2.5"
    strokeLinecap="round" strokeLinejoin="round"
  >
    <path d="M22 16.92v3a2 2 0 01-2.18 2A19.79 19.79 0 013.1 4.18 2 2 0 015.09 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L9.09 9.91a16 16 0 006.99 7l1.27-1.27a2 2 0 012.11-.45c.907.34 1.85.573 2.81.7A2 2 0 0122 17.92z"/>
  </svg>
);

const IconPhoneOff = ({ stroke = "currentColor", size = 14 }) => (
  <svg
    width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke={stroke} strokeWidth="2.5"
    strokeLinecap="round" strokeLinejoin="round"
  >
    <path d="M10.68 13.31a16 16 0 003.41 2.6l1.27-1.27a2 2 0 012.11-.45c.907.34 1.85.573 2.81.7A2 2 0 0122 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.42 19.42 0 01-3.45-3.45M2 2l20 20"/>
  </svg>
);

const IconVideo = ({ stroke = "currentColor", size = 14 }) => (
  <svg
    width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke={stroke} strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round"
  >
    <rect x="2" y="7" width="15" height="10" rx="2"/>
    <path d="M17 9l5-3v12l-5-3"/>
  </svg>
);

// ─── Shared sub-components ────────────────────────────────────────────────────

/** Nền mờ bán trong suốt phủ toàn màn hình */
function Backdrop() {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(10, 12, 18, 0.62)",
        backdropFilter: "blur(4px)",
        WebkitBackdropFilter: "blur(4px)",
        zIndex: 9998,
      }}
    />
  );
}

/** Avatar chữ cái đầu của người gọi */
function CallerAvatar({ name }) {
  const initial = (name?.[0] || "?").toUpperCase();
  return (
    <div
      style={{
        position: "relative",
        width: 72,
        height: 72,
        flexShrink: 0,
      }}
    >
      {/* Outer pulse ring */}
      <div
        style={{
          position: "absolute",
          inset: -8,
          borderRadius: "50%",
          border: "1.5px solid rgba(61,189,107,0.2)",
          animation: "cpPulse 2s ease-in-out infinite",
        }}
      />
      {/* Avatar circle */}
      <div
        style={{
          width: "100%",
          height: "100%",
          borderRadius: "50%",
          background: "#151e30",
          border: "2.5px solid rgba(61,189,107,0.32)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 26,
          fontWeight: 500,
          color: "#3dbd6b",
        }}
      >
        {initial}
      </div>
    </div>
  );
}

/** Badge nhỏ loại cuộc gọi */
function CallTypeBadge({ callType }) {
  const isVideo = callType === "video";
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        padding: "3px 10px",
        borderRadius: 20,
        fontSize: 11,
        fontWeight: 500,
        letterSpacing: "0.2px",
        background: isVideo
          ? "rgba(55,138,221,0.12)"
          : "rgba(61,189,107,0.12)",
        color: isVideo ? "#1d6fa8" : "#1a7a40",
        border: `0.5px solid ${isVideo ? "rgba(55,138,221,0.28)" : "rgba(61,189,107,0.28)"}`,
      }}
    >
      {isVideo
        ? <IconVideo stroke={isVideo ? "#1d6fa8" : "#1a7a40"} />
        : <IconPhone stroke="#1a7a40" />}
      {isVideo ? "Cuộc gọi video" : "Cuộc gọi thoại"}
    </span>
  );
}

/** Trạng thái nhấp nhẩy */
function StatusLine({ text }) {
  return (
    <p
      style={{
        margin: 0,
        fontSize: 12,
        color: "rgba(255,255,255,0.38)",
        display: "flex",
        alignItems: "center",
        gap: 6,
      }}
    >
      <span
        style={{
          width: 5,
          height: 5,
          borderRadius: "50%",
          background: "#3dbd6b",
          display: "inline-block",
          flexShrink: 0,
          animation: "cpBlink 1.4s ease-in-out infinite",
        }}
      />
      {text}
    </p>
  );
}

// ─── Shared card wrapper ──────────────────────────────────────────────────────

const cardStyle = {
  position: "fixed",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: 304,
  background: "#ffffff",
  borderRadius: 24,
  overflow: "hidden",
  border: "0.5px solid rgba(0,0,0,0.07)",
  zIndex: 9999,
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif",
};

const headerStyle = {
  background: "#0f1117",
  padding: "28px 24px 22px",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 12,
};

const bodyStyle = {
  padding: "20px 20px 24px",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 14,
};

// ─── Action buttons ───────────────────────────────────────────────────────────

function BtnReject({ onClick, label = "Từ chối" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        flex: 1,
        height: 46,
        borderRadius: 14,
        border: "0.5px solid #fecaca",
        background: "#fef2f2",
        color: "#dc2626",
        fontSize: 14,
        fontWeight: 500,
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 7,
        transition: "filter 0.12s",
        fontFamily: "inherit",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.filter = "brightness(0.96)")}
      onMouseLeave={(e) => (e.currentTarget.style.filter = "")}
      onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.95)")}
      onMouseUp={(e) => (e.currentTarget.style.transform = "")}
    >
      <IconPhoneOff stroke="#dc2626" />
      {label}
    </button>
  );
}

function BtnAccept({ onClick, label = "Chấp nhận" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        flex: 1,
        height: 46,
        borderRadius: 14,
        border: "none",
        background: "#3dbd6b",
        color: "#fff",
        fontSize: 14,
        fontWeight: 500,
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 7,
        transition: "filter 0.12s",
        fontFamily: "inherit",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.filter = "brightness(0.92)")}
      onMouseLeave={(e) => (e.currentTarget.style.filter = "")}
      onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.95)")}
      onMouseUp={(e) => (e.currentTarget.style.transform = "")}
    >
      <IconPhone stroke="#fff" />
      {label}
    </button>
  );
}

function HintText({ children }) {
  return (
    <p
      style={{
        margin: 0,
        fontSize: 12,
        color: "#9ca3af",
        textAlign: "center",
      }}
    >
      {children}
    </p>
  );
}

// ─── Keyframes (injected once) ────────────────────────────────────────────────

const KEYFRAMES = `
  @keyframes cpBlink {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0.12; }
  }
  @keyframes cpPulse {
    0%, 100% { opacity: 0.25; transform: scale(1); }
    50%       { opacity: 0.6;  transform: scale(1.06); }
  }
`;

function InjectKeyframes() {
  return <style>{KEYFRAMES}</style>;
}

// ─── CallingPopup — trạng thái gọi đi, đang đổ chuông ───────────────────────

export function CallingPopup({ callState, onCancel }) {
  return (
    <>
      <InjectKeyframes />
      <Backdrop />
      <div style={cardStyle}>
        {/* Header tối */}
        <div style={headerStyle}>
          <CallerAvatar name={callState.user?.name} />
          <p
            style={{
              margin: 0,
              fontSize: 17,
              fontWeight: 500,
              color: "rgba(255,255,255,0.95)",
              letterSpacing: "-0.2px",
            }}
          >
            {callState.user?.name || "Người dùng"}
          </p>
          <CallTypeBadge callType={callState.callType} />
          <StatusLine text="Đang đổ chuông..." />
        </div>

        {/* Body trắng */}
        <div style={bodyStyle}>
          <BtnReject onClick={onCancel} label="Hủy cuộc gọi" />
          <HintText>Đang chờ người nhận bắt máy</HintText>
        </div>
      </div>
    </>
  );
}

// ─── RingingPopup — trạng thái nhận cuộc gọi đến ─────────────────────────────

export function RingingPopup({ callState, onAccept, onReject }) {
  return (
    <>
      <InjectKeyframes />
      <Backdrop />
      <div style={cardStyle}>
        {/* Header tối */}
        <div style={headerStyle}>
          <CallerAvatar name={callState.user?.name} />
          <p
            style={{
              margin: 0,
              fontSize: 17,
              fontWeight: 500,
              color: "rgba(255,255,255,0.95)",
              letterSpacing: "-0.2px",
            }}
          >
            {callState.user?.name || "Người dùng"}
          </p>
          <CallTypeBadge callType={callState.callType} />
          <StatusLine text="Đang gọi đến..." />
        </div>

        {/* Body trắng */}
        <div style={bodyStyle}>
          <div style={{ display: "flex", gap: 12, width: "100%" }}>
            <BtnReject onClick={onReject} label="Từ chối" />
            <BtnAccept onClick={onAccept} label="Chấp nhận" />
          </div>
          <HintText>Trả lời hoặc từ chối cuộc gọi</HintText>
        </div>
      </div>
    </>
  );
}