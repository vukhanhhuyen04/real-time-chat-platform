import React from "react";
import UserAvatar from "./UserAvatar";

const ChatInfo = ({ selectedUser, UI, isMobile = false }) => {
  if (!selectedUser) return null;

  const files = [
    {
      name: "Tài liệu dự án.pdf",
      icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
      color: "#e06868",
      bg: "#fff1f1",
    },
    {
      name: "Báo cáo tháng 3.docx",
      icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
      color: UI.greenDark,
      bg: "#eef9ef",
    },
    {
      name: "Demo video.mp4",
      icon: "M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
      color: UI.green,
      bg: "#effbf2",
    },
  ];

  const actions = [
    {
      title: "Gọi thoại",
      icon: "M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z",
    },
    {
      title: "Gọi video",
      icon: "M15 10l4.553-2.069A1 1 0 0121 8.87v6.26a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z",
    },
    {
      title: "Email",
      icon: "M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
    },
  ];

  return (
    <div style={{ background: "#fff", minHeight: "100%" }}>
      <div
        style={{
          padding: isMobile ? "22px 18px 16px" : "26px 22px 18px",
          borderBottom: `1px solid ${UI.borderSoft}`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <div style={{ position: "relative", marginBottom: 12 }}>
          <UserAvatar user={selectedUser} size={86} />
        </div>

        <h3
          style={{
            fontWeight: 700,
            fontSize: 16,
            color: UI.title,
            margin: 0,
            textAlign: "center",
          }}
        >
          {selectedUser.name}
        </h3>

        <p
          style={{
            fontSize: 13,
            color: UI.textMuted,
            margin: "6px 0 0",
            textAlign: "center",
            wordBreak: "break-word",
          }}
        >
          {selectedUser.email}
        </p>

        <div style={{ display: "flex", gap: 12, marginTop: 18, flexWrap: "wrap", justifyContent: "center" }}>
          {actions.map((btn) => (
            <button
              key={btn.title}
              title={btn.title}
              style={{
                width: 42,
                height: 42,
                borderRadius: "50%",
                border: `1.5px solid ${UI.border}`,
                background: UI.softBg,
                color: UI.textSoft,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <svg style={{ width: 18, height: 18 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d={btn.icon}
                />
              </svg>
            </button>
          ))}
        </div>
      </div>

      <div style={{ padding: isMobile ? "14px 16px 20px" : "16px 18px 20px" }}>
        <div
          style={{
            display: "flex",
            gap: 18,
            borderBottom: `1px solid ${UI.borderSoft}`,
            marginBottom: 14,
            overflowX: "auto",
          }}
        >
          {["File đính kèm", "Hình ảnh"].map((tab, i) => (
            <button
              key={tab}
              style={{
                paddingBottom: 10,
                background: "none",
                border: "none",
                borderBottom: i === 0 ? "2px solid #1a7a40" : "2px solid transparent",
                color: i === 0 ? "#1a7a40" : "#8ab898",
                fontSize: 14,
                fontWeight: i === 0 ? 700 : 500,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {files.map((file) => (
            <div
              key={file.name}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "8px 6px",
                borderRadius: 12,
                cursor: "pointer",
                transition: "background 0.15s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "#eff6ff";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: file.bg,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <svg style={{ width: 18, height: 18, color: file.color }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d={file.icon}
                  />
                </svg>
              </div>
              <span
                style={{
                  fontSize: 14,
                  color: UI.text,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {file.name}
              </span>
            </div>
          ))}
        </div>

        <button
          style={{
            width: "100%",
            marginTop: 16,
            height: 44,
            borderRadius: 14,
            border: "1.5px solid #dbeafe",
            background: "#eff6ff",
            color: "#2563eb",
            fontSize: 14,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Xem tất cả
        </button>
      </div>
    </div>
  );
};

export default ChatInfo;