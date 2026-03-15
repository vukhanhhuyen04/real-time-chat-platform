import React, { useState, useEffect } from "react";
import axios from "axios";
import { messageAPI } from "../services/api.services";

const ConversationList = ({ currentUser, onSelectUser }) => {
  const [conversations, setConversations] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [showUserList, setShowUserList] = useState(false);

  useEffect(() => {
    loadConversations();
    loadAllUsers();
  }, []);

  const loadConversations = async () => {
    try {
      const data = await messageAPI.getConversations();
      setConversations(data?.conversations || []);
    } catch (error) {
      console.error("Load conversations error:", error);
      setConversations([]);
    }
  };

  const loadAllUsers = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get("http://localhost:3000/api/users", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const users = (response.data || []).map((u) => ({
        _id: u.id,
        name: u.name,
        email: u.email,
      }));

      setAllUsers(users);
    } catch (error) {
      console.error("Lỗi load users:", error);
    }
  };

  return (
    <div>
      <button
        onClick={() => setShowUserList(!showUserList)}
        className="w-full p-4 bg-green-500 text-white font-bold text-lg hover:bg-green-600"
      >
        {showUserList ? "✕ Ẩn" : "👥 CHỌN USER ĐỂ CHAT"}
      </button>

      {showUserList && (
        <div className="bg-yellow-100 p-4 border-b-4 border-yellow-400">
          <h3 className="font-bold text-lg mb-3">Click vào user để chat:</h3>
          {allUsers.length === 0 ? (
            <p>Đang tải...</p>
          ) : (
            allUsers.map((user) => (
              <div
                key={user._id}
                onClick={() => {
                  onSelectUser(user);
                  setShowUserList(false);
                }}
                className="bg-white p-3 mb-2 rounded cursor-pointer hover:bg-gray-100 border-2 border-gray-300"
              >
                <p className="font-bold text-lg">{user.name}</p>
                <p className="text-sm text-gray-600">{user.email}</p>
              </div>
            ))
          )}
        </div>
      )}

      {conversations.length === 0 && (
        <p className="p-4 text-gray-500">Chưa có cuộc trò chuyện</p>
      )}

      {conversations.map((conv) => (
        <div
          key={conv.user._id}
          onClick={() =>
            onSelectUser({
              _id: conv.user._id,
              name: conv.user.name,
              email: conv.user.email,
            })
          }
          className="p-4 border-b cursor-pointer hover:bg-gray-50"
        >
          <p className="font-semibold">{conv.user.name}</p>
          <p className="text-sm text-gray-500 truncate">
            {conv.lastMessage?.content}
          </p>
        </div>
      ))}
    </div>
  );
};

export default ConversationList;