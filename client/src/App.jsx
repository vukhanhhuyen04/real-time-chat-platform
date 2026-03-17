import { useState, useEffect } from "react";
import socketService from "./services/socket.service";
import ChatWindow from "./components/ChatWindow";
import ConversationList from "./components/ConversationList";
import AuthPage from "./components/Authpage";
import { authAPI } from "./services/api.services";

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");
    if (token && savedUser) {
      const user = JSON.parse(savedUser);
      setCurrentUser(user);
      socketService.connect(token);
    }
    return () => socketService.disconnect();
  }, []);

  const handleAuthSuccess = async (type, formData) => {
  if (type === "login") {
    const data = await authAPI.login(formData.email, formData.password);
    
    // Thử tất cả các trường hợp có thể
    const token = data.token || data.accessToken || data.data?.token;
    const user = data.user || data.data?.user || data.userData;
    
    console.log("data:", data);
    console.log("token:", token);
    console.log("user:", user);

    if (!token || !user) {
      alert("Lỗi: không lấy được token hoặc user. Xem console.");
      return;
    }

    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
    setCurrentUser(user);
    socketService.connect(token);
  }
};

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    socketService.disconnect();
    setCurrentUser(null);
    setSelectedUser(null);
  };

  // Chưa đăng nhập → hiển thị AuthPage
  if (!currentUser) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      {/* ── Icon sidebar ── */}
      <div
        className="w-16 flex flex-col items-center py-4 gap-1 flex-shrink-0"
        style={{ background: "#1558c0" }}
      >
        {/* Logo */}
        <div className="w-9 h-9 bg-white rounded-xl flex items-center justify-center mb-4">
          <svg
            style={{ width: 20, height: 20, color: "#1558c0" }}
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
          </svg>
        </div>

        {[
          {
            label: "Home",
            icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6",
          },
          {
            label: "Chat",
            active: true,
            icon: "M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z",
          },
          {
            label: "Email",
            icon: "M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
          },
          {
            label: "Tasks",
            icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
          },
          {
            label: "Favorites",
            icon: "M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z",
          },
        ].map((item) => (
          <button
            key={item.label}
            title={item.label}
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
              item.active
                ? "bg-white bg-opacity-20"
                : "hover:bg-white hover:bg-opacity-10"
            }`}
          >
            <svg
              style={{ width: 20, height: 20 }}
              className={item.active ? "text-white" : "text-blue-200"}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.8}
                d={item.icon}
              />
            </svg>
          </button>
        ))}

        {/* Bottom: settings + avatar/logout */}
        <div className="mt-auto flex flex-col items-center gap-3">
          <button
            title="Cài đặt"
            className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-white hover:bg-opacity-10 transition-all"
          >
            <svg
              style={{ width: 20, height: 20 }}
              className="text-blue-200"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.8}
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.8}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          </button>

          {/* Avatar — click để đăng xuất */}
          <button
            onClick={handleLogout}
            title={`Đăng xuất (${currentUser.name})`}
            className="w-9 h-9 rounded-full border-2 border-blue-300 flex items-center justify-center bg-blue-400 text-white text-sm font-bold hover:border-white transition-all"
          >
            {currentUser.name?.charAt(0).toUpperCase()}
          </button>
        </div>
      </div>

      {/* ── Conversation list sidebar ── */}
      <div className="w-72 bg-white border-r border-gray-100 flex flex-col flex-shrink-0">
        <ConversationList
          currentUser={currentUser}
          onSelectUser={setSelectedUser}
          selectedUser={selectedUser}
        />
      </div>

      {/* ── Main chat area ── */}
      <div className="flex-1 flex flex-col min-w-0">
        <ChatWindow selectedUser={selectedUser} currentUser={currentUser} />
      </div>
    </div>
  );
}

export default App;