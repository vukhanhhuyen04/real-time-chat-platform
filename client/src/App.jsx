import { useState, useEffect } from "react";
import socketService from "./services/socket.service";
import ChatWindow from "./components/ChatWindow";
import ConversationList from "./components/ConversationList";
import AuthPage from "./components/Authpage";
import { authAPI } from "./services/api.services";
import Contacts from "./components/Contacts";

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const [activeTab, setActiveTab] = useState("chat");

  useEffect(() => {
    const token = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    if (token && savedUser) {
      try {
        const user = JSON.parse(savedUser);
        setCurrentUser(user);
        socketService.connect(token);
      } catch (error) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      }
    }

    return () => {
      socketService.disconnect();
    };
  }, []);

  const handleAuthSuccess = async (type, payload) => {
    if (type === "login") {
      const data = await authAPI.login(payload.email, payload.password);
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setCurrentUser(data.user);
      socketService.connect(data.token);
      return;
    }

    if (type === "register") {
      await authAPI.register(payload.name, payload.email, payload.password);
      return;
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    socketService.disconnect();
    setCurrentUser(null);
    setSelectedUser(null);
  };

  if (!currentUser) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div style={{ display: "flex", height: "100vh", background: "#f0f7ee" }}>
      {/* ── Sidebar ── */}
      <div
        style={{
          width: 320,
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          background: "#fff",
          borderRight: "1.5px solid #e8f5e2",
          boxShadow: "2px 0 12px rgba(56,130,40,0.06)",
        }}
      >
        {/* User info + logout — đồng bộ AuthPage */}
        <div
          style={{
            padding: "14px 18px",
            borderBottom: "1.5px solid #e8f5e2",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "#fff",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {/* Avatar */}
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                background: "linear-gradient(135deg, #1a7a40, #3dbd6b)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                fontWeight: 700,
                fontSize: 14,
                flexShrink: 0,
              }}
            >
              {currentUser.name?.charAt(0).toUpperCase()}
            </div>
            <div>
              <p style={{ fontSize: 13, fontWeight: 600, color: "#1a3d28", margin: 0 }}>
                {currentUser.name}
              </p>
              <p style={{ fontSize: 11, color: "#8ab898", margin: 0 }}>
                {currentUser.email}
              </p>
            </div>
          </div>

          {/* Logout button */}
          <button
            onClick={handleLogout}
            title="Đăng xuất"
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              background: "#f0fbf3",
              border: "1.5px solid #d4edda",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              color: "#5a9070",
              transition: "all 0.2s",
              flexShrink: 0,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "#fee2e2";
              e.currentTarget.style.borderColor = "#fca5a5";
              e.currentTarget.style.color = "#dc2626";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "#f0fbf3";
              e.currentTarget.style.borderColor = "#d4edda";
              e.currentTarget.style.color = "#5a9070";
            }}
          >
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>

        <div
          style={{
            display: "flex",
            borderBottom: "1.5px solid #e8f5e2",
            background: "#fff",
            flexShrink: 0,
          }}
        >
          <button
            onClick={() => setActiveTab("chat")}
            style={{
              flex: 1,
              padding: "12px 0",
              border: "none",
              borderBottom: activeTab === "chat" ? "2.5px solid #1a7a40" : "2.5px solid transparent",
              background: "transparent",
              color: activeTab === "chat" ? "#1a7a40" : "#8ab898",
              cursor: "pointer",
              fontWeight: 600,
              fontSize: 14,
              transition: "all 0.2s",
            }}
          >
            Chat
          </button>

          <button
            onClick={() => setActiveTab("contacts")}
            style={{
              flex: 1,
              padding: "12px 0",
              border: "none",
              borderBottom: activeTab === "contacts" ? "2.5px solid #1a7a40" : "2.5px solid transparent",
              background: "transparent",
              color: activeTab === "contacts" ? "#1a7a40" : "#8ab898",
              cursor: "pointer",
              fontWeight: 600,
              fontSize: 14,
              transition: "all 0.2s",
            }}
          >
            Danh bạ
          </button>
        </div>

        {/* ConversationList chiếm phần còn lại */}
        <div style={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
          {activeTab === "chat" ? (
            <ConversationList
              currentUser={currentUser}
              onSelectUser={setSelectedUser}
              selectedUser={selectedUser}
              onlineUserIds={onlineUserIds}
              onSwitchToContacts={() => setActiveTab("contacts")}
            />
          ) : (
            // <Contacts onSwitchToContacts={() => setActiveTab("contacts")} />
            <Contacts/>
          )}
        </div>
      </div>

      {/* ── Chat area ── */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <ChatWindow
          selectedUser={selectedUser}
          currentUser={currentUser}
        />
      </div>
    </div>
  );
}

export default App;