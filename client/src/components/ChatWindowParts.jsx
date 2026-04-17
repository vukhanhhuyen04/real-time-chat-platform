import React from "react";

export const OnlineDot = ({ online = true, UI }) => (
  <span
    style={{
      position: "absolute",
      bottom: 1,
      right: 1,
      width: 11,
      height: 11,
      borderRadius: "50%",
      border: "2px solid #fff",
      background: online ? UI.online : "#c8dcc0",
      display: "block",
    }}
  />
);

export const HeaderIconButton = ({ title, onClick, children, UI }) => (
  <button
    type="button"
    title={title}
    onClick={onClick}
    className="transition-all"
    style={{
      width: 38,
      height: 38,
      borderRadius: "50%",
      border: "1.5px solid transparent",
      background: "transparent",
      color: UI.textSoft,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      cursor: "pointer",
      flexShrink: 0,
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.background = "#eff6ff";
      e.currentTarget.style.color = "#2563eb";
      e.currentTarget.style.border = "1.5px solid #dbeafe";
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.background = "transparent";
      e.currentTarget.style.color = UI.textSoft;
      e.currentTarget.style.border = "1.5px solid transparent";
    }}
  >
    {children}
  </button>
);

export const DateSeparator = ({ date, UI }) => (
  <div className="flex items-center gap-3 my-5">
    <div style={{ flex: 1, height: 1, background: UI.borderSoft }} />
    <span
      style={{
        fontSize: 11,
        fontWeight: 700,
        color: UI.textMuted,
        letterSpacing: "0.3px",
      }}
    >
      {date}
    </span>
    <div style={{ flex: 1, height: 1, background: UI.borderSoft }} />
  </div>
);

export const TypingIndicator = ({ UI }) => (
  <div className="flex justify-start mb-3">
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 5,
        padding: "10px 14px",
        borderRadius: "18px 18px 18px 6px",
        background: "#fff",
        border: `1.5px solid ${UI.border}`,
        boxShadow: "0 2px 8px rgba(61,189,107,0.05)",
      }}
    >
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="animate-bounce"
          style={{
            width: 7,
            height: 7,
            borderRadius: "50%",
            background: UI.greenLight,
            animationDelay: `${delay}ms`,
          }}
        />
      ))}
    </div>
  </div>
);

export function ReadStatus({ status, isGroupChat, seenBy = [] }) {
  const safeSeenBy = Array.isArray(seenBy) ? seenBy : [];
  const isRead = isGroupChat ? safeSeenBy.length > 0 : status === "read";

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3 }}>
      <span style={{ fontSize: 11, color: isRead ? "#3dbd6b" : "#aaa" }}>
        {isRead ? "Đã xem" : "Đã gửi"}
      </span>

      {isGroupChat && safeSeenBy.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
          {safeSeenBy.slice(0, 3).map((user, index) => (
            <div
              key={user?._id || index}
              title={`${user?.name || "Người dùng"} đã xem`}
              style={{
                width: 18,
                height: 18,
                borderRadius: "50%",
                background: "#9FE1CB",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 9,
                fontWeight: 500,
                color: "#085041",
              }}
            >
              {user?.name?.[0]?.toUpperCase() || "?"}
            </div>
          ))}
          <span style={{ fontSize: 11, color: "#aaa" }}>
            {safeSeenBy.length} người đã xem
          </span>
        </div>
      )}
    </div>
  );
}

export const EmptyChatIcon = () => (
  <svg width="42" height="42" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
    />
  </svg>
);

export const GroupAvatar = ({ name, size = 42 }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: "50%",
      background: "#e5e7eb",
      color: "#475569",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontWeight: 700,
      fontSize: size >= 40 ? 16 : 13,
      flexShrink: 0,
    }}
  >
    {name?.trim()?.charAt(0)?.toUpperCase() || "G"}
  </div>
);