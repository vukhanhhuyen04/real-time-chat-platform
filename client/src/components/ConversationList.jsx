import React, { useState, useEffect } from "react";
import { messageAPI } from "../services/api.services";
import { getFriends } from "../services/ContactService";
import UserAvatar from "./UserAvatar";
import socketService from "../services/socket.service";
import groupService from "../services/group.service";
import Contacts from "./Contacts";

const ConversationList = ({
  currentUser,
  onSelectUser,
  onSelectGroup,
  selectedUser,
  selectedGroup,
  onlineUserIds = [],
}) => {
  const [conversations, setConversations] = useState([]);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [friends, setFriends] = useState([]);
  const [groups, setGroups] = useState([]);

  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showFriendRequestPopup, setShowFriendRequestPopup] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [creatingGroup, setCreatingGroup] = useState(false);

  useEffect(() => {
    loadConversations();
    loadFriends();
    loadGroups();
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
            unreadCount: isActiveChat ? 0 : (existing.unreadCount || 0) + 1,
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

    socketService.onGroupCreated(async ({ group }) => {
      setGroups((prev) => {
        const exists = prev.some((item) => item._id === group._id);
        if (exists) return prev;

        return [
          {
            ...group,
            unreadCount: 0,
          },
          ...prev,
        ];
      });

      await loadGroups();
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

    socketService.onGroupMessageReceive((data) => {
      const message = data.message;
      const groupId =
        typeof message.group === "object" ? message.group._id : message.group;

      setGroups((prev) => {
        const existingIndex = prev.findIndex((g) => g._id === groupId);
        if (existingIndex === -1) return prev;

        const updated = [...prev];
        const existing = updated[existingIndex];
        const isActiveGroup = selectedGroup?._id === groupId;

        updated[existingIndex] = {
          ...existing,
          lastMessage: message,
          unreadCount: isActiveGroup ? 0 : (existing.unreadCount || 0) + 1,
        };

        const moved = updated.splice(existingIndex, 1)[0];
        return [moved, ...updated];
      });
    });

    return () => {
      socketService.off("message:receive");
      socketService.off("message:sent");
      socketService.offGroupMessageReceive();
      socketService.offGroupCreated();
    };
  }, [selectedUser, selectedGroup]);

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

  const loadGroups = async () => {
    try {
      const res = await groupService.getMyGroups();
      const sorted = [...(res.data?.groups || [])].sort(
        (a, b) =>
          new Date(b.lastMessage?.createdAt || 0) -
          new Date(a.lastMessage?.createdAt || 0)
      );
      setGroups(sorted);
    } catch (error) {
      console.error("Load groups error:", error);
      setGroups([]);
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

  const getGroupInitial = (name = "") => {
    return name.trim().charAt(0).toUpperCase() || "G";
  };

  const getLastMessagePreview = (message) => {
    if (!message) return "Bắt đầu trò chuyện";

    if (message.messageType === "call") {
      return message.content || "Cuộc gọi";
    }

    if (message.messageType === "file") {
      const isImage = (message.fileType || "").startsWith("image/");
      const fileLabel = message.fileName || message.content || "Tệp đính kèm";

      return isImage ? `${fileLabel}` : `${fileLabel}`;
    }

    return message.content || "Bắt đầu trò chuyện";
  };

  const toggleMemberSelection = (userId) => {
    setSelectedMemberIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const handleCreateGroup = async () => {
    const name = groupName.trim();

    if (!name) {
      alert("Vui lòng nhập tên nhóm");
      return;
    }

    if (selectedMemberIds.length === 0) {
      alert("Vui lòng chọn ít nhất 1 thành viên");
      return;
    }

    try {
      setCreatingGroup(true);

      const res = await groupService.createGroup({
        name,
        memberIds: selectedMemberIds,
      });

      const newGroup = res.data?.group;

      setShowCreateGroup(false);
      setGroupName("");
      setSelectedMemberIds([]);

      await loadGroups();

      if (newGroup) {
        onSelectGroup?.(newGroup);
      }
    } catch (error) {
      console.error("Create group error:", error);
      alert(error?.response?.data?.message || "Tạo nhóm thất bại");
    } finally {
      setCreatingGroup(false);
    }
  };

  const hasAnyChats = groups.length > 0 || conversations.length > 0;

  return (
    <div className="relative flex flex-col h-full min-h-0 overflow-hidden bg-white">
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
              title="Gửi lời mời kết bạn"
              onClick={() => setShowFriendRequestPopup(true)}
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-slate-100 transition-colors"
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
                  d="M18 9v6m3-3h-6M8 7a4 4 0 100 8 4 4 0 000-8zm0 10c-3.314 0-6 1.343-6 3v1h12v-1c0-1.657-2.686-3-6-3z"
                />
              </svg>
            </button>

            <button
              title="Tạo nhóm"
              onClick={() => {
                setShowCreateGroup(true);
                setGroupName("");
                setSelectedMemberIds([]);
              }}
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-slate-100 transition-colors"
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
        {!hasAnyChats ? (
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
          <>
            {groups.length > 0 && (
              <div className="mb-3">
                <div className="px-2 pb-1">
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
                    Nhóm
                  </p>
                </div>

                {groups.map((group) => {
                  const isActive = selectedGroup?._id === group._id;
                  const myId = currentUser?._id || currentUser?.id;

                  const otherMembers = (group.members || []).filter((member) => {
                    const memberId = typeof member === "object" ? member._id : member;
                    return memberId !== myId;
                  });

                  const isGroupOnline = otherMembers.some((member) => {
                    const memberId = typeof member === "object" ? member._id : member;
                    return onlineUserIds.includes(memberId);
                  });

                  return (
                    <div
                      key={group._id}
                      onClick={() => {
                        onSelectGroup?.(group);
                        setGroups((prev) =>
                          prev.map((item) =>
                            item._id === group._id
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
                        <div className="w-12 h-12 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-base">
                          {getGroupInitial(group.name)}
                        </div>
                        <span
                          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
                            isGroupOnline ? "bg-emerald-400" : "bg-slate-300"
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
                            {group.name}
                          </p>

                          <span className="text-xs text-slate-400 flex-shrink-0">
                            {formatTime(group.lastMessage?.createdAt)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between mt-1 gap-2">
                          <p className="text-xs text-slate-400 truncate">
                            {group.lastMessage
                              ? getLastMessagePreview(group.lastMessage)
                              : "Bắt đầu trò chuyện nhóm"}
                          </p>

                          {group.unreadCount > 0 && (
                            <span className="ml-2 flex-shrink-0 min-w-[20px] h-5 px-1 rounded-full bg-blue-500 text-white text-[11px] flex items-center justify-center font-medium">
                              {group.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {conversations.length > 0 && (
              <div>
                <div className="px-2 pb-1">
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
                    Cá nhân
                  </p>
                </div>

                {conversations.map((conv) => {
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
                            {getLastMessagePreview(conv.lastMessage)}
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
                })}
              </div>
            )}
          </>
        )}
      </div>

        {showFriendRequestPopup && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#1f2937]/25 backdrop-blur-[2px] px-4">
          <div className="w-full max-w-[560px] rounded-[32px] bg-white border border-[#d9eadf] shadow-[0_20px_60px_rgba(40,120,60,0.18)] overflow-hidden">
            <div className="px-6 py-5 border-b border-[#e4efe7] bg-[linear-gradient(135deg,#1f7a43_0%,#39b96b_55%,#8fd63f_100%)]">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-white/85 text-sm font-medium mb-1">Cocktails Chat</p>
                  <h3 className="text-white text-[24px] leading-tight font-bold">
                    Lời mời kết bạn
                  </h3>
                  <p className="text-white/90 text-sm mt-1">
                    Tìm kiếm và gửi lời mời kết bạn
                  </p>
                </div>

                <button
                  onClick={() => setShowFriendRequestPopup(false)}
                  className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="px-6 py-5 bg-white max-h-[75vh] overflow-y-auto">
              <Contacts />
            </div>
          </div>
        </div>
      )}

      {showCreateGroup && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#1f2937]/25 backdrop-blur-[2px] px-4">
          <div className="w-full max-w-[560px] rounded-[32px] bg-white border border-[#d9eadf] shadow-[0_20px_60px_rgba(40,120,60,0.18)] overflow-hidden">
            <div className="px-6 py-5 border-b border-[#e4efe7] bg-[linear-gradient(135deg,#1f7a43_0%,#39b96b_55%,#8fd63f_100%)]">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-white/85 text-sm font-medium mb-1">Cocktails Chat</p>
                  <h3 className="text-white text-[24px] leading-tight font-bold">
                    Tạo nhóm chat
                  </h3>
                  <p className="text-white/90 text-sm mt-1">
                    Đặt tên nhóm và chọn những người bạn muốn thêm vào
                  </p>
                </div>

                <button
                  onClick={() => setShowCreateGroup(false)}
                  className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition"
                >
                  ✕
                </button>
              </div>
            </div>

            <div 
              className="px-6 py-5 bg-white"
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleCreateGroup(); } }}
            >
              <div className="mb-5">
                <label className="block text-[13px] font-semibold uppercase tracking-wide text-[#5f8f6d] mb-2">
                  Tên nhóm
                </label>
                <input
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="Ví dụ: Nhóm học full-stack"
                  className="w-full h-[54px] rounded-[18px] border border-[#cfe3d4] bg-[#f7fbf8] px-4 text-[15px] text-slate-700 outline-none focus:bg-white focus:border-[#57bf79] focus:ring-2 focus:ring-[#d7f2df] transition"
                />
              </div>

              <div className="mb-5">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-[13px] font-semibold uppercase tracking-wide text-[#5f8f6d]">
                    Thành viên
                  </label>
                  <span className="text-xs text-[#7faa89]">
                    Đã chọn: {selectedMemberIds.length}
                  </span>
                </div>

                <div className="max-h-[280px] overflow-y-auto rounded-[20px] border border-[#dfece3] bg-[#f8fbf9] p-2 space-y-2">
                  {friends.length === 0 ? (
                    <p className="py-8 text-center text-sm text-slate-400">
                      Chưa có bạn bè để thêm vào nhóm
                    </p>
                  ) : (
                    friends.map((user) => {
                      const checked = selectedMemberIds.includes(user._id);

                      return (
                        <button
                          type="button"
                          key={user._id}
                          onClick={() => toggleMemberSelection(user._id)}
                          className={`w-full flex items-center gap-3 rounded-[18px] px-3 py-3 text-left border transition ${
                            checked
                              ? "bg-[#eefaf1] border-[#bfe5c9]"
                              : "bg-white border-transparent hover:bg-[#f2f7f4]"
                          }`}
                        >
                          <UserAvatar user={user} size={42} />

                          <div className="min-w-0 flex-1">
                            <p className="text-[15px] font-semibold text-slate-800 truncate">
                              {user.name}
                            </p>
                            <p className="text-xs text-[#8ba39a] truncate">
                              {user.email}
                            </p>
                          </div>

                          <div
                            className={`w-6 h-6 rounded-full border flex items-center justify-center text-xs font-bold transition ${
                              checked
                                ? "bg-[#42bf6f] border-[#42bf6f] text-white"
                                : "border-[#cad8cf] text-transparent bg-white"
                            }`}
                          >
                            ✓
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => setShowCreateGroup(false)}
                  className="h-[46px] px-5 rounded-[16px] border border-[#d5e1d8] text-slate-600 bg-white hover:bg-slate-50 transition"
                >
                  Hủy
                </button>

                <button
                  onClick={handleCreateGroup}
                  disabled={creatingGroup}
                  className="h-[46px] px-6 rounded-[16px] text-white font-semibold bg-[linear-gradient(90deg,#187a3d_0%,#2fb565_55%,#69d14b_100%)] shadow-[0_8px_20px_rgba(64,179,99,0.25)] hover:opacity-95 disabled:opacity-50 transition"
                >
                  {creatingGroup ? "Đang tạo..." : "Tạo nhóm"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ConversationList;