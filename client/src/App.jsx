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
    <div className="flex h-screen bg-gray-100">
      <div className="w-1/3 bg-white border-r">
        <div className="p-4 border-b bg-blue-500 text-white">
          <h1 className="text-xl font-bold">Messages</h1>
          <p className="text-sm opacity-90">{currentUser.name}</p>
          <button
            onClick={handleLogout}
            className="mt-2 bg-white text-blue-500 px-3 py-1 rounded"
          >
            Đăng xuất
          </button>
        </div>

        <ConversationList
          currentUser={currentUser}
          onSelectUser={setSelectedUser}
        />
      </div>

      <div className="flex-1">
        <ChatWindow
          selectedUser={selectedUser}
          currentUser={currentUser}
        />
      </div>
    </div>
  );
}

export default App;