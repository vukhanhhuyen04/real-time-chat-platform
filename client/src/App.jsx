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
    <div
      className="h-screen w-full overflow-hidden"
      style={{
        background: "linear-gradient(135deg, #f6fcf5 0%, #eef9ed 100%)",
      }}
    >
      <div className="h-full w-full p-3 md:p-4">
        <div
          className="h-full w-full rounded-[24px] overflow-hidden flex"
          style={{
            background: "#ffffff",
            border: "1px solid #d4edda",
            boxShadow: "0 14px 40px rgba(26, 61, 40, 0.08)",
          }}
        >
          <div
            className="w-[360px] max-w-[38%] min-w-[320px] flex flex-col"
            style={{
              background: "#ffffff",
              borderRight: "1.5px solid #e8f5e2",
            }}
          >
            <div
              className="px-5 py-4"
              style={{
                borderBottom: "1.5px solid #e8f5e2",
                background: "linear-gradient(135deg, #f0fbf3 0%, #f5fde8 100%)",
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
                      style={{
                        background:
                          "linear-gradient(100deg, #1a7a40 0%, #3dbd6b 60%, #96d400 100%)",
                        boxShadow: "0 6px 18px rgba(61, 189, 107, 0.22)",
                      }}
                    >
                      <svg width="19" height="19" fill="none" viewBox="0 0 24 24">
                        <path
                          d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"
                          fill="#fff"
                        />
                      </svg>
                    </div>

                    <div className="min-w-0">
                      <h1
                        className="text-[18px] font-bold truncate"
                        style={{ color: "#1a3d28" }}
                      >
                        ChatApp
                      </h1>
                      <p
                        className="text-[13px] truncate"
                        style={{ color: "#5a9070" }}
                      >
                        Xin chào, {currentUser.name}
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  className="px-3.5 h-10 rounded-xl text-sm font-semibold transition-all"
                  style={{
                    border: "1.5px solid #bfe8c8",
                    background:
                      "linear-gradient(135deg, #ffffff 0%, #f5fbf3 100%)",
                    color: "#1a7a40",
                  }}
                >
                  Đăng xuất
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0">
              <ConversationList
                currentUser={currentUser}
                selectedUser={selectedUser}
                onSelectUser={setSelectedUser}
              />
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <ChatWindow
              selectedUser={selectedUser}
              currentUser={currentUser}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;