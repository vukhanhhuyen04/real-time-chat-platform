import React from "react";
import UserAvatar from "./UserAvatar";

const ChatInfo = ({
  selectedUser,
  UI,
  isMobile = false,
  files = [],
  images = [],
}) => {
  const [activeTab, setActiveTab] = React.useState("files");

  if (!selectedUser) return null;

  const visibleItems = activeTab === "files" ? files : images;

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

        <div
          style={{
            display: "flex",
            gap: 12,
            marginTop: 18,
            flexWrap: "wrap",
            justifyContent: "center",
          }}
        >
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
              <svg
                style={{ width: 18, height: 18 }}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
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
          <button
            type="button"
            onClick={() => setActiveTab("files")}
            style={{
              paddingBottom: 10,
              background: "none",
              border: "none",
              borderBottom:
                activeTab === "files"
                  ? "2px solid #2563eb"
                  : "2px solid transparent",
              color: activeTab === "files" ? "#2563eb" : "#64748b",
              fontSize: 14,
              fontWeight: activeTab === "files" ? 700 : 500,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            File đính kèm
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("images")}
            style={{
              paddingBottom: 10,
              background: "none",
              border: "none",
              borderBottom:
                activeTab === "images"
                  ? "2px solid #2563eb"
                  : "2px solid transparent",
              color: activeTab === "images" ? "#2563eb" : "#64748b",
              fontSize: 14,
              fontWeight: activeTab === "images" ? 700 : 500,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            Hình ảnh
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {visibleItems.length === 0 ? (
            <div
              style={{
                fontSize: 13,
                color: UI.textMuted,
                padding: "8px 4px",
              }}
            >
              {activeTab === "files"
                ? "Chưa có file đính kèm"
                : "Chưa có hình ảnh"}
            </div>
          ) : (
            visibleItems.map((item) => {
              const isImage = (item.fileType || "").startsWith("image/");

              return (
                <a
                  key={item._id}
                  href={item.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "8px 6px",
                    borderRadius: 12,
                    cursor: "pointer",
                    transition: "background 0.15s",
                    textDecoration: "none",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "#eff6ff";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "transparent";
                  }}
                >
                  {isImage ? (
                    <img
                      src={item.fileUrl}
                      alt={item.fileName || item.content}
                      style={{
                        width: 40,
                        height: 40,
                        objectFit: "cover",
                        borderRadius: 12,
                        flexShrink: 0,
                        border: "1px solid #dbeafe",
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 12,
                        background: "#eff6ff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        color: "#2563eb",
                        fontWeight: 700,
                        fontSize: 12,
                      }}
                    >
                      📎
                    </div>
                  )}

                  <span
                    style={{
                      fontSize: 14,
                      color: UI.text,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {item.fileName || item.content}
                  </span>
                </a>
              );
            })
          )}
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