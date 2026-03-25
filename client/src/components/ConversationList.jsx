import { useState, useEffect } from "react";
import axios from "axios";
import { messageAPI } from "../services/api.services";

// Gradient palette đồng bộ với AuthPage
const AVATAR_GRADIENTS = [
  "linear-gradient(135deg, #1a7a40, #3dbd6b)",
  "linear-gradient(135deg, #c8a000, #f5c800)",
  "linear-gradient(135deg, #1a6b3a, #96d400)",
  "linear-gradient(135deg, #2d9a52, #c8e000)",
  "linear-gradient(135deg, #096929, #6ec93b)",
  "linear-gradient(135deg, #3dbd6b, #c8e000)",
  "linear-gradient(135deg, #1a3d28, #5dc77a)",
  "linear-gradient(135deg, #e8c000, #6ec93b)",
];

const avatarGradient = (name = "") => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
};

const NewChatIcon = () => (
  <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
  </svg>
);

const ChatBubbleIcon = () => (
  <svg width="22" height="22" fill="none" stroke="#3dbd6b" strokeWidth="1.5" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
  </svg>
);

const Avatar = ({ name, size = 44, active = false }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: "50%",
      background: avatarGradient(name),
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: "#fff",
      fontWeight: 700,
      fontSize: size * 0.34,
      flexShrink: 0,
      border: active ? "2.5px solid #3dbd6b" : "2px solid transparent",
      boxShadow: active ? "0 0 0 2px rgba(61,189,107,0.18)" : "none",
      transition: "all 0.2s",
    }}
  >
    {name?.charAt(0).toUpperCase()}
  </div>
);

const OnlineDot = ({ online }) => (
  <span
    style={{
      position: "absolute",
      bottom: 1,
      right: 1,
      width: 11,
      height: 11,
      borderRadius: "50%",
      border: "2px solid #fff",
      background: online ? "#5dc77a" : "#c8dcc0",
      display: "block",
    }}
  />
);

const UnreadBadge = ({ count }) =>
  count > 0 ? (
    <span
      style={{
        minWidth: 18,
        height: 18,
        padding: "0 5px",
        borderRadius: 9,
        background: "linear-gradient(100deg, #1a7a40 0%, #3dbd6b 60%, #96d400 100%)",
        color: "#fff",
        fontSize: 10.5,
        fontWeight: 700,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      {count}
    </span>
  ) : null;

const SectionLabel = ({ children }) => (
  <p
    style={{
      fontSize: 10,
      fontWeight: 700,
      color: "#5a9070",
      letterSpacing: "0.7px",
      textTransform: "uppercase",
      marginBottom: 0,
    }}
  >
    {children}
  </p>
);

const ConversationList = ({
  currentUser,
  onSelectUser,
  selectedUser,
  onlineUserIds = [],
}) => {
  const [conversations, setConversations] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);

  useEffect(() => {
    loadConversations();
    loadAllUsers();
  }, []);

  const loadConversations = async () => {
    try {
      const data = await messageAPI.getConversations();
      setConversations(data?.conversations || []);
    } catch {
      setConversations([]);
    }
  };

  const loadAllUsers = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get("/api/users", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAllUsers(
        (response.data || []).map((u) => ({
          _id: u.id,
          name: u.name,
          email: u.email,
        }))
      );
    } catch {}
  };

  const filteredUsers = allUsers.filter(
    (u) =>
      u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatTime = (timestamp) => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    const now = new Date();
    const diffDays = Math.floor((now - date) / 86400000);
    if (diffDays === 0)
      return date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
    if (diffDays === 1) return "Hôm qua";
    return date.toLocaleDateString("vi-VN", { day: "2-digit", month: "short" });
  };

  const handleSelectUser = (user) => {
    onSelectUser(user);
    setShowSearch(false);
    setSearchQuery("");
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        minHeight: 0,
        overflow: "hidden",
        background: "#fff",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      {/* ── Header ── */}
      <div
        style={{
          padding: "20px 18px 14px",
          flexShrink: 0,
          borderBottom: "1.5px solid #e8f5e2",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: "#1a3d28", letterSpacing: "-0.4px" }}>
            Tin nhắn
          </h1>
          <button
            onClick={() => { setShowSearch(!showSearch); setSearchQuery(""); }}
            style={{
              width: 34, height: 34, borderRadius: "50%",
              background: "#f0fbf3", border: "1.5px solid #d4edda",
              display: "flex", alignItems: "center", justifyContent: "center",
              cursor: "pointer", color: "#3dbd6b", transition: "all 0.2s",
            }}
            title="Chat mới"
          >
            <NewChatIcon />
          </button>
        </div>

        {/* Search — không có icon kính lúp bên trong */}
        <div style={{ position: "relative" }}>
          <input
            type="text"
            placeholder="Tìm kiếm hoặc chat mới..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setShowSearch(true); }}
            onFocus={() => setShowSearch(true)}
            style={{
              width: "100%",
              padding: "9px 36px 9px 14px",
              border: "1.5px solid #d4edda",
              borderRadius: 12,
              fontSize: 13,
              color: "#1a3d28",
              background: "#f5fbf3",
              outline: "none",
              fontFamily: "inherit",
              transition: "all 0.2s",
            }}
          />
          {searchQuery && (
            <button
              onClick={() => { setSearchQuery(""); setShowSearch(false); }}
              style={{
                position: "absolute", right: 10, top: "50%",
                transform: "translateY(-50%)", background: "none",
                border: "none", cursor: "pointer", color: "#8ab898", fontSize: 14,
              }}
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* ── Search Results Dropdown ── */}
      {showSearch && searchQuery && (
        <div
          style={{
            margin: "6px 12px",
            background: "#fff",
            borderRadius: 14,
            border: "1.5px solid #d4edda",
            boxShadow: "0 8px 32px rgba(56,130,40,0.12)",
            overflow: "hidden",
            flexShrink: 0,
            zIndex: 10,
          }}
        >
          <div style={{ padding: "8px 12px", background: "#f5fbf3", borderBottom: "1px solid #e8f5e2" }}>
            <SectionLabel>Người dùng</SectionLabel>
          </div>
          <div style={{ maxHeight: 240, overflowY: "auto" }}>
            {filteredUsers.length === 0 ? (
              <p style={{ padding: "14px", textAlign: "center", fontSize: 13, color: "#8ab898" }}>
                Không tìm thấy
              </p>
            ) : (
              filteredUsers.map((user) => (
                <div
                  key={user._id}
                  onClick={() => handleSelectUser(user)}
                  style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "10px 12px", cursor: "pointer", transition: "background 0.15s",
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = "#f5fbf3"}
                  onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                >
                  <Avatar name={user.name} size={38} />
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontWeight: 600, fontSize: 13, color: "#1a3d28", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {user.name}
                    </p>
                    <p style={{ fontSize: 11, color: "#8ab898", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {user.email}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ── Favorites ── */}
      {conversations.length > 0 && (
        <div style={{ padding: "14px 18px 10px", flexShrink: 0, borderBottom: "1px solid #f0f9ec" }}>
          <SectionLabel>Yêu thích</SectionLabel>
          <div style={{ display: "flex", gap: 10, marginTop: 10, overflowX: "auto", paddingBottom: 2 }}>
            {conversations.slice(0, 5).map((conv) => {
              const isOnline = onlineUserIds.includes(conv.user._id);
              const isActive = selectedUser?._id === conv.user._id;
              return (
                <button
                  key={conv.user._id}
                  onClick={() => handleSelectUser({ _id: conv.user._id, name: conv.user.name, email: conv.user.email })}
                  style={{ flexShrink: 0, background: "none", border: "none", padding: 0, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}
                  title={conv.user.name}
                >
                  <div style={{ position: "relative" }}>
                    <Avatar name={conv.user.name} size={46} active={isActive} />
                    <OnlineDot online={isOnline} />
                  </div>
                  <span style={{ fontSize: 10, color: "#5a9070", fontWeight: 500, maxWidth: 46, textAlign: "center", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {conv.user.name?.split(" ").pop()}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── List Label ── */}
      <div style={{ padding: "12px 18px 8px", flexShrink: 0 }}>
        <SectionLabel>Danh sách chat</SectionLabel>
      </div>

      {/* ── Conversation List ── */}
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "0 10px 12px" }}>
        {conversations.length === 0 ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: 160, color: "#8ab898" }}>
            <div style={{ width: 48, height: 48, background: "#f0fbf3", borderRadius: "50%", border: "1.5px solid #d4edda", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 10 }}>
              <ChatBubbleIcon />
            </div>
            <p style={{ fontSize: 13, fontWeight: 600, color: "#5a9070", marginBottom: 3 }}>Chưa có cuộc trò chuyện</p>
            <p style={{ fontSize: 11, color: "#8ab898" }}>Tìm kiếm user để bắt đầu</p>
          </div>
        ) : (
          conversations.map((conv) => {
            const isActive = selectedUser?._id === conv.user._id;
            const isOnline = onlineUserIds.includes(conv.user._id);
            return (
              <div
                key={conv.user._id}
                onClick={() => handleSelectUser({ _id: conv.user._id, name: conv.user.name, email: conv.user.email })}
                style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "10px 10px", borderRadius: 14, cursor: "pointer",
                  transition: "all 0.18s", marginBottom: 2,
                  border: isActive ? "1.5px solid rgba(93,199,122,0.35)" : "1.5px solid transparent",
                  background: isActive
                    ? "linear-gradient(135deg, #f0fbf3 0%, #f5fde8 100%)"
                    : "transparent",
                  boxShadow: isActive ? "0 2px 8px rgba(61,189,107,0.08)" : "none",
                }}
                onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.background = "#f5fbf3"; }}
                onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.background = "transparent"; }}
              >
                <div style={{ position: "relative", flexShrink: 0 }}>
                  <Avatar name={conv.user.name} size={44} />
                  <OnlineDot online={isOnline} />
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, marginBottom: 3 }}>
                    <span style={{ fontSize: 13.5, fontWeight: 600, color: isActive ? "#1a6b3a" : "#1a3d28", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {conv.user.name}
                    </span>
                    <span style={{ fontSize: 11, color: "#8ab898", flexShrink: 0 }}>
                      {formatTime(conv.lastMessage?.createdAt)}
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                    <span style={{ fontSize: 12, color: isActive ? "#5a9070" : "#8ab898", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>
                      {conv.lastMessage?.content || "Bắt đầu trò chuyện"}
                    </span>
                    <UnreadBadge count={conv.unreadCount} />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default ConversationList;