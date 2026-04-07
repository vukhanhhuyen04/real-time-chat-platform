import React, { useState, useEffect } from "react";
import { messageAPI } from "../services/api.services";
import { getFriends } from "../services/ContactService";
import UserAvatar from "./UserAvatar";
import socketService from "../services/socket.service";

const ConversationList = ({
  currentUser,
  onSelectUser,
  selectedUser,
  onlineUserIds = [],
  // onSwitchToContacts,
}) => {
  const [conversations, setConversations] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [friends, setFriends] = useState([]);

  useEffect(() => {
    loadConversations();
    loadFriends();
  }, []);

  useEffect(() => {
    socketService.onMessageReceive((data) => {
      const message = data.message;
      const sender =
        typeof message.sender === "object" ? message.sender : null;
      const senderId = sender?._id || message.sender;

      setConversations((prev) => {
        const existingIndex = prev.findIndex((c) => c.user._id === senderId);

        if (existingIndex !== -1) {
          const updated = [...prev];
          const existing = updated[existingIndex];

          const isActiveChat = selectedUser?._id === senderId;

          updated[existingIndex] = {
            ...existing,
            lastMessage: message,
            unreadCount: isActiveChat
              ? 0
              : (existing.unreadCount || 0) + 1,
          };

          const moved = updated.splice(existingIndex, 1)[0];
          return [moved, ...updated];
        }

        if (!sender) return prev;

        return [
          {
            user: {
              _id: sender._id,
              name: sender.name,
              email: sender.email,
            },
            lastMessage: message,
            unreadCount: selectedUser?._id === senderId ? 0 : 1,
          },
          ...prev,
        ];
      });
    });

    socketService.onMessageSent((data) => {
      const message = data.message;
      const receiver =
        typeof message.receiver === "object" ? message.receiver : null;
      const receiverId = receiver?._id || message.receiver;

      setConversations((prev) => {
        const existingIndex = prev.findIndex((c) => c.user._id === receiverId);

        if (existingIndex !== -1) {
          const updated = [...prev];
          const existing = updated[existingIndex];

          updated[existingIndex] = {
            ...existing,
            lastMessage: message,
          };

          const moved = updated.splice(existingIndex, 1)[0];
          return [moved, ...updated];
        }

        if (!receiver) return prev;

        return [
          {
            user: {
              _id: receiver._id,
              name: receiver.name,
              email: receiver.email,
            },
            lastMessage: message,
            unreadCount: 0,
          },
          ...prev,
        ];
      });
    });

    return () => {
      socketService.off("message:receive");
      socketService.off("message:sent");
    };
  }, [selectedUser]);

  const loadConversations = async () => {
    try {
      const data = await messageAPI.getConversations();
      const sorted = [...(data?.conversations || [])].sort(
        (a, b) =>
          new Date(b.lastMessage?.createdAt || 0) -
          new Date(a.lastMessage?.createdAt || 0)
      );
      setConversations(sorted);
    } catch (error) {
      console.error("Load conversations error:", error);
      setConversations([]);
    }
  };

  const loadFriends = async () => {
    try {
      const response = await getFriends();

      const users = (response.data || []).map((u) => ({
        _id: u._id,
        name: u.name,
        email: u.email,
      }));

      setFriends(users);
    } catch (error) {
      console.error("Lỗi load friends:", error);
      setFriends([]);
    }
  };

  const filteredUsers = friends.filter(
    (u) =>
      u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatTime = (timestamp) => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    const now = new Date();
    const diffDays = Math.floor((now - date) / 86400000);

    if (diffDays === 0) {
      return date.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });
    }

    if (diffDays === 1) return "Hôm qua";

    return date.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "short",
    });
  };

  return (
    <div className="flex flex-col h-full min-h-0 overflow-hidden bg-white">
      <div className="px-4 pt-5 pb-3 flex-shrink-0">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-[28px] leading-none font-bold text-slate-800">
            Tin nhắn
          </h1>

          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                setShowSearch(!showSearch);
                setSearchQuery("");
              }}
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-slate-100 transition-colors"
              title="Tìm kiếm / Chat mới"
            >
              <svg
                className="w-5 h-5 text-slate-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </button>

            <button
              title="Tạo nhóm (coming soon)"
              disabled
              className="w-9 h-9 rounded-full flex items-center justify-center opacity-40 cursor-not-allowed"
            >
              <svg
                className="w-5 h-5 text-slate-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </button>
          </div>
        </div>

        <div className="relative">
          <svg
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>

          <input
            type="text"
            placeholder="Tìm kiếm hoặc chat mới..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowSearch(true);
            }}
            onFocus={() => setShowSearch(true)}
            className="w-full pl-10 pr-10 py-3 bg-slate-100 rounded-2xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:bg-white transition-all"
          />

          {searchQuery && (
            <button
              onClick={() => {
                setSearchQuery("");
                setShowSearch(false);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {showSearch && searchQuery && (
        <div className="mx-3 mb-2 bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden z-10 flex-shrink-0">
          <div className="px-3 py-2 bg-slate-50 border-b border-slate-100">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
              Người dùng
            </p>
          </div>

          <div className="max-h-64 overflow-y-auto">
            {filteredUsers.length === 0 ? (
              <p className="p-4 text-sm text-slate-400 text-center">
                Không tìm thấy
              </p>
            ) : (
              filteredUsers.map((user) => (
                <div
                  key={user._id}
                  onClick={() => {
                    onSelectUser(user);
                    setShowSearch(false);
                    setSearchQuery("");
                  }}
                  className="flex items-center gap-3 px-3 py-3 hover:bg-blue-50 cursor-pointer transition-colors"
                >
                  <UserAvatar user={user} size={40} />

                  <div className="min-w-0">
                    <p className="font-medium text-slate-800 text-sm truncate">
                      {user.name}
                    </p>
                    <p className="text-xs text-slate-400 truncate">
                      {user.email}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <div className="px-4 mb-2 flex-shrink-0">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
          Danh sách chat
        </p>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-2 pb-3">
        {conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-slate-400">
            <svg
              className="w-12 h-12 mb-2 text-slate-200"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              />
            </svg>
            <p className="text-sm">Chưa có cuộc trò chuyện</p>
            <p className="text-xs text-slate-300 mt-1">
              Tìm kiếm user để bắt đầu
            </p>
          </div>
        ) : (
          conversations.map((conv) => {
            const isActive = selectedUser?._id === conv.user._id;
            const isOnline = onlineUserIds.includes(conv.user._id);

            return (
              <div
                key={conv.user._id}
                onClick={() => {
                  onSelectUser({
                    _id: conv.user._id,
                    name: conv.user.name,
                    email: conv.user.email,
                  });

                  setConversations((prev) =>
                    prev.map((item) =>
                      item.user._id === conv.user._id
                        ? { ...item, unreadCount: 0 }
                        : item
                    )
                  );
                }}
                className={`flex items-center gap-3 px-3 py-3 rounded-2xl cursor-pointer transition-all mb-1 border ${
                  isActive
                    ? "bg-blue-50 border-blue-100"
                    : "border-transparent hover:bg-slate-50"
                }`}
              >
                <div className="relative flex-shrink-0">
                  <UserAvatar user={conv.user} size={48} />

                  <span
                    className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
                      isOnline ? "bg-emerald-400" : "bg-slate-300"
                    }`}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`font-semibold text-sm truncate ${
                        isActive ? "text-blue-700" : "text-slate-800"
                      }`}
                    >
                      {conv.user.name}
                    </p>

                    <span className="text-xs text-slate-400 flex-shrink-0">
                      {formatTime(conv.lastMessage?.createdAt)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between mt-1 gap-2">
                    <p className="text-xs text-slate-400 truncate">
                      {conv.lastMessage?.content || "Bắt đầu trò chuyện"}
                    </p>

                    {conv.unreadCount > 0 && (
                      <span className="ml-2 flex-shrink-0 min-w-[20px] h-5 px-1 rounded-full bg-blue-500 text-white text-[11px] flex items-center justify-center font-medium">
                        {conv.unreadCount}
                      </span>
                    )}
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