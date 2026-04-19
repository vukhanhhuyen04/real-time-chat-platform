import { useState, useEffect, useRef } from "react";
import socketService from "./services/socket.service";
import ChatWindow from "./components/ChatWindow";
import ConversationList from "./components/ConversationList";
import AuthPage from "./components/Authpage";
import { authAPI } from "./services/api.services";
import Contacts from "./components/Contacts";
import UserAvatar from "./components/UserAvatar";
import api from "./services/api.services";
import FriendsList from "./components/FriendList";

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const [activeTab, setActiveTab] = useState("chat");
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [contacts, setContacts] = useState([]); // ← danh sách bạn bè
  const [groupRefreshKey, setGroupRefreshKey] = useState(0);
  const [forcedIncomingCall, setForcedIncomingCall] = useState(null);

  const IDLE_TIMEOUT = 10 * 60 * 1000;
  const idleTimeoutRef = useRef(null);

  // ── Khởi tạo: lấy token + connect socket ──────────────────────────────────
  useEffect(() => {
    const savedUser =
      localStorage.getItem("user") || sessionStorage.getItem("user");

    if (savedUser) {
      try {
        const user = JSON.parse(savedUser);
        setCurrentUser(user);
      } catch (error) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");
      }
    }
  }, []);

  useEffect(() => {
    const token =
      localStorage.getItem("token") || sessionStorage.getItem("token");

    if (currentUser && token) {
      socketService.connect(token);
    }

    return () => {
      socketService.disconnect();
    };
  }, [currentUser]);

  //hiển thị người dùng onl/off
  useEffect(() => {
    if (!currentUser) return;

    socketService.onOnlineUsers(({ userIds = [] }) => {
      setOnlineUserIds(userIds);
    });

    socketService.onUserOnline(({ userId }) => {
      setOnlineUserIds((prev) => {
        if (prev.includes(userId)) return prev;
        return [...prev, userId];
      });
    });

    socketService.onUserOffline(({ userId }) => {
      setOnlineUserIds((prev) => prev.filter((id) => id !== userId));
    });

    return () => {
      socketService.offOnlineUsers();
      socketService.offUserOnline();
      socketService.offUserOffline();
    };
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;

    const handleGlobalIncomingCall = ({ from, callType, callId, caller }) => {
      const incomingUser = caller || {
        _id: from,
        name: "Người dùng",
      };

      setActiveTab("chat");
      setSelectedGroup(null);
      setSelectedUser(incomingUser);

      setForcedIncomingCall({
        from,
        callType,
        callId,
        caller: incomingUser,
      });
    };

    socketService.onIncomingCall(handleGlobalIncomingCall);

    return () => {
      socketService.off("call:incoming", handleGlobalIncomingCall);
    };
  }, [currentUser]);
  // ── Lắng nghe resize ────────────────────────────────────────────────────────
  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // ── Idle logout ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!currentUser) return;

    const activityEvents = [
      "mousemove",
      "mousedown",
      "keydown",
      "scroll",
      "touchstart",
      "click",
    ];

    const handleUserActivity = () => {
      resetIdleTimer();
    };

    activityEvents.forEach((event) => {
      window.addEventListener(event, handleUserActivity);
    });

    resetIdleTimer();

    return () => {
      activityEvents.forEach((event) => {
        window.removeEventListener(event, handleUserActivity);
      });

      if (idleTimeoutRef.current) {
        clearTimeout(idleTimeoutRef.current);
      }
    };
  }, [currentUser]);

  // ── Load danh sách bạn bè khi đăng nhập ────────────────────────────────────
  useEffect(() => {
    if (!currentUser) return;
    loadContacts();
  }, [currentUser]);

  // ── Lắng nghe socket: group bị giải tán / bị xoá khỏi nhóm ────────────────
  useEffect(() => {
    if (!currentUser) return;

    // Bị xoá khỏi nhóm hoặc tự rời
    socketService.onGroupRemoved(({ groupId }) => {
      handleGroupLeft(groupId);
    });

    // Nhóm bị giải tán
    socketService.onGroupDissolved(({ groupId }) => {
      handleGroupDissolved(groupId);
    });

    return () => {
      socketService.off("group:removed");
      socketService.off("group:dissolved");
    };
  }, [currentUser, selectedGroup]);

  const isMobile = windowWidth <= 768;
  const isTablet = windowWidth > 768 && windowWidth <= 1024;

  // ── Load contacts ───────────────────────────────────────────────────────────
  const loadContacts = async () => {
    try {
      const res = await api.get("/contacts/friends");

      const users = (res.data || []).map((u) => ({
        _id: u._id,
        name: u.name,
        email: u.email,
      }));

      setContacts(users);
    } catch (err) {
      console.error("Load contacts error:", err);
      setContacts([]);
    }
  };

  // ── Auth ────────────────────────────────────────────────────────────────────
  const handleAuthSuccess = async (type, payload) => {
    if (type === "login") {
      const data = await authAPI.login(payload.email, payload.password);

      localStorage.removeItem("token");
      localStorage.removeItem("user");
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");

      const storage = payload.remember ? localStorage : sessionStorage;
      storage.setItem("token", data.token);
      storage.setItem("user", JSON.stringify(data.user));

      setCurrentUser(data.user);
      return;
    }

    if (type === "register") {
      await authAPI.register(payload.name, payload.email, payload.password);
      return;
    }
  };

  // ── Logout ──────────────────────────────────────────────────────────────────
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    socketService.disconnect();
    setCurrentUser(null);
    setSelectedUser(null);
    setSelectedGroup(null);
    setContacts([]);
  };

  const handleIdleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    socketService.disconnect();
    setCurrentUser(null);
    setSelectedUser(null);
    alert("Bạn đã bị đăng xuất do không hoạt động trong một khoảng thời gian.");
  };

  const resetIdleTimer = () => {
    if (!currentUser) return;

    if (idleTimeoutRef.current) {
      clearTimeout(idleTimeoutRef.current);
    }

    idleTimeoutRef.current = setTimeout(() => {
      handleIdleLogout();
    }, IDLE_TIMEOUT);
  };

  // ── Group callbacks ─────────────────────────────────────────────────────────
  // Khi rời nhóm hoặc bị xoá: bỏ chọn nhóm đó
  const handleGroupLeft = (groupId) => {
    if (selectedGroup?._id === groupId) {
      setSelectedGroup(null);
    }
    setGroupRefreshKey((prev) => prev + 1);
  };

  // Khi nhóm bị giải tán: bỏ chọn nhóm đó
  const handleGroupDissolved = (groupId) => {
    if (selectedGroup?._id === groupId) {
      setSelectedGroup(null);
    }
    setGroupRefreshKey((prev) => prev + 1);
  };

  // ── Render ──────────────────────────────────────────────────────────────────
  if (!currentUser) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        background: "#f0f7ee",
        flexDirection: isMobile ? "column" : "row",
      }}
    >
      {/* ── Sidebar trái ── */}
      {(!isMobile || (!selectedUser && !selectedGroup)) && (
        <div
          style={{
            width: isMobile ? "100%" : isTablet ? 260 : 320,
            flexShrink: 0,
            display: "flex",
            flexDirection: "column",
            background: "#fff",
            borderRight: isMobile ? "none" : "1.5px solid #e8f5e2",
            borderBottom: isMobile ? "1.5px solid #e8f5e2" : "none",
            boxShadow: isMobile ? "none" : "2px 0 12px rgba(56,130,40,0.06)",
            height: isMobile ? "100%" : "100vh",
          }}
        >
          {/* Header user */}
          <div
            style={{
              padding: isMobile ? "12px 14px" : "14px 18px",
              borderBottom: "1.5px solid #e8f5e2",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              background: "#fff",
              flexShrink: 0,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
              <UserAvatar user={currentUser} size={36} />
              <div style={{ minWidth: 0 }}>
                <p
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#1a3d28",
                    margin: 0,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {currentUser.name}
                </p>
                <p
                  style={{
                    fontSize: 11,
                    color: "#8ab898",
                    margin: 0,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {currentUser.email}
                </p>
              </div>
            </div>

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
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
            </button>
          </div>

          {/* Tabs Chat / Danh bạ */}
          <div
            style={{
              display: "flex",
              borderBottom: "1.5px solid #e8f5e2",
              background: "#fff",
              flexShrink: 0,
            }}
          >
            {["chat", "contacts"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  flex: 1,
                  padding: "12px 0",
                  border: "none",
                  borderBottom: activeTab === tab
                    ? "2.5px solid #2563eb"
                    : "2.5px solid transparent",
                  background: "transparent",
                  color: activeTab === tab ? "#2563eb" : "#64748b",
                  cursor: "pointer",
                  fontWeight: 600,
                  fontSize: 14,
                  transition: "all 0.2s",
                }}
              >
                {tab === "chat" ? "Chat" : "Danh bạ"}
              </button>
            ))}
          </div>

          {/* Nội dung tab */}
          <div style={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
            {activeTab === "chat" ? (
              <ConversationList
                key={groupRefreshKey}
                currentUser={currentUser}
                onSelectUser={(user) => {
                  setSelectedUser(user);
                  setSelectedGroup(null);
                }}
                onSelectGroup={(group) => {
                  setSelectedGroup(group);
                  setSelectedUser(null);
                }}
                selectedUser={selectedUser}
                selectedGroup={selectedGroup}
                onlineUserIds={onlineUserIds}
                onSwitchToContacts={() => setActiveTab("contacts")}
              />
            ) : (
              <FriendsList />
            )}
          </div>
        </div>
      )}

      {/* ── Cột chat chính ── */}
      {(!isMobile || selectedUser || selectedGroup) && (
        <div style={{ flex: 1, minWidth: 0, height: "100%" }}>
          <ChatWindow
            selectedUser={selectedUser}
            selectedGroup={selectedGroup}
            currentUser={currentUser}
            contacts={contacts}
            onlineUserIds={onlineUserIds}
            onGroupLeft={handleGroupLeft}
            onGroupDissolved={handleGroupDissolved}
            isMobile={isMobile}
            isTablet={isTablet}
            forcedIncomingCall={forcedIncomingCall}
            onConsumeForcedIncomingCall={() => setForcedIncomingCall(null)}
            onBack={() => {
              setSelectedUser(null);
              setSelectedGroup(null);
            }}
          />
        </div>
      )}
    </div>
  );
}

export default App;