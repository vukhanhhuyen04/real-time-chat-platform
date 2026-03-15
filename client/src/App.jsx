import { useState, useEffect } from "react";
import socketService from "./services/socket.service";
import ChatWindow from "./components/ChatWindow";
import ConversationList from "./components/ConversationList";
import { authAPI } from "./services/api.services";

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [isLogin, setIsLogin] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    if (token && savedUser) {
      const user = JSON.parse(savedUser);
      setCurrentUser(user);
      socketService.connect(token);
    }

    return () => {
      socketService.disconnect();
    };
  }, []);

  const handleAuth = async (e) => {
    e.preventDefault();

    try {
      if (isLogin) {
        const data = await authAPI.login(form.email, form.password);
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        setCurrentUser(data.user);
        socketService.connect(data.token);
      } else {
        await authAPI.register(form.name, form.email, form.password);
        alert("Đăng ký thành công, hãy đăng nhập");
        setIsLogin(true);
      }

      setForm({ name: "", email: "", password: "" });
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra");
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
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <form
          onSubmit={handleAuth}
          className="bg-white p-8 rounded-xl shadow-md w-full max-w-md"
        >
          <h2 className="text-2xl font-bold mb-6 text-center">
            {isLogin ? "Đăng nhập" : "Đăng ký"}
          </h2>

          {!isLogin && (
            <input
              type="text"
              placeholder="Tên"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full mb-4 border px-4 py-2 rounded-lg"
            />
          )}

          <input
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full mb-4 border px-4 py-2 rounded-lg"
          />

          <input
            type="password"
            placeholder="Mật khẩu"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full mb-4 border px-4 py-2 rounded-lg"
          />

          <button
            type="submit"
            className="w-full bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600"
          >
            {isLogin ? "Đăng nhập" : "Đăng ký"}
          </button>

          <p
            className="mt-4 text-center text-blue-500 cursor-pointer"
            onClick={() => setIsLogin(!isLogin)}
          >
            {isLogin ? "Chưa có tài khoản? Đăng ký" : "Đã có tài khoản? Đăng nhập"}
          </p>
        </form>
      </div>
    );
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