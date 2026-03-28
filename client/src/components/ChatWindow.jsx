import React, { useState, useEffect, useRef, useMemo } from "react";
import socketService from "../services/socket.service";
import { messageAPI } from "../services/api.services";

const avatarColor = (name = "") => {
  const colors = [
    "#1a73e8", "#e53935", "#43a047", "#fb8c00",
    "#8e24aa", "#00897b", "#d81b60", "#3949ab",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

const TypingIndicator = () => (
  <div className="flex justify-start mb-3">
    <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm flex items-center gap-1.5">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </div>
  </div>
);

const ReadStatus = ({ status }) => {
  if (status === "read") return <span className="text-sky-500 text-xs">✓✓</span>;
  if (status === "delivered") return <span className="text-slate-400 text-xs">✓✓</span>;
  return <span className="text-slate-400 text-xs">✓</span>;
};

const DateSeparator = ({ date }) => (
  <div className="flex items-center gap-3 my-5">
    <div className="flex-1 h-px bg-slate-200" />
    <span className="text-[11px] text-slate-400 font-medium px-2">{date}</span>
    <div className="flex-1 h-px bg-slate-200" />
  </div>
);

const formatTime = (timestamp) => {
  const date = new Date(timestamp);
  return date.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatDateSeparator = (timestamp) => {
  const date = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Hôm nay";
  if (date.toDateString() === yesterday.toDateString()) return "Hôm qua";

  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

const statusLabel = (isOnline) => {
  return isOnline ? "Đang hoạt động" : "Ngoại tuyến";
};

const ChatWindow = ({ selectedUser, currentUser, onlineUserIds = [] }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showInfo, setShowInfo] = useState(true);

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const inputRef = useRef(null);

  const isUserOnline = useMemo(() => {
    if (!selectedUser?._id) return false;
    return onlineUserIds.includes(selectedUser._id);
  }, [onlineUserIds, selectedUser]);

  useEffect(() => {
    if (!selectedUser) return;
    loadChatHistory();
    inputRef.current?.focus();
  }, [selectedUser]);

  useEffect(() => {
    if (!selectedUser) return;

    socketService.onMessageReceive((data) => {
      if (data.message.sender._id === selectedUser._id) {
        setMessages((prev) => [...prev, data.message]);
        socketService.markAsRead([data.message._id], data.message.sender._id);
      }
    });

    socketService.onMessageSent((data) => {
      setMessages((prev) => [...prev, data.message]);
    });

    socketService.onMessageError((data) => {
      console.error("Error sending message:", data.error);
    });

    socketService.onMessageReadConfirmed((data) => {
      setMessages((prev) =>
        prev.map((msg) =>
          data.messageIds.includes(msg._id)
            ? { ...msg, status: "read" }
            : msg
        )
      );
    });

    socketService.onTypingShow((data) => {
      if (data.userId === selectedUser._id) setIsTyping(true);
    });

    socketService.onTypingHide((data) => {
      if (data.userId === selectedUser._id) setIsTyping(false);
    });

    return () => {
      socketService.off("message:receive");
      socketService.off("message:sent");
      socketService.off("message:error");
      socketService.off("message:read:confirmed");
      socketService.off("typing:show");
      socketService.off("typing:hide");
    };
  }, [selectedUser]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const loadChatHistory = async () => {
    try {
      setLoading(true);
      const response = await messageAPI.getChatHistory(selectedUser._id);
      setMessages(response.messages);

      const unreadMessages = response.messages
        .filter((msg) => {
          const receiverId =
            typeof msg.receiver === "object"
              ? msg.receiver._id
              : msg.receiver;

          return (
            (receiverId === currentUser.id ||
              receiverId === currentUser._id) &&
            msg.status !== "read"
          );
        })
        .map((msg) => msg._id);

      if (unreadMessages.length > 0) {
        socketService.markAsRead(unreadMessages, selectedUser._id);
      }
    } catch (error) {
      console.error("Error loading chat history:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    try {
      socketService.sendMessage(selectedUser._id, newMessage.trim());
      setNewMessage("");
      socketService.stopTyping(selectedUser._id);
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    socketService.startTyping(selectedUser._id);

    typingTimeoutRef.current = setTimeout(() => {
      socketService.stopTyping(selectedUser._id);
    }, 1000);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(e);
    }
  };

  const groupedMessages = messages.reduce((acc, msg, index) => {
    const dateKey = new Date(msg.createdAt).toDateString();

    if (
      index === 0 ||
      new Date(messages[index - 1]?.createdAt).toDateString() !== dateKey
    ) {
      acc.push({
        type: "date",
        date: formatDateSeparator(msg.createdAt),
        key: `date-${dateKey}`,
      });
    }

    acc.push({ type: "message", msg });
    return acc;
  }, []);

  if (!selectedUser) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-50 min-h-0">
        <div className="text-center">
          <div className="w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-5 bg-gradient-to-br from-blue-100 to-sky-50">
            <svg
              className="w-12 h-12 text-blue-500"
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
          </div>
          <h3 className="text-lg font-semibold text-slate-700 mb-1">
            Bắt đầu trò chuyện
          </h3>
          <p className="text-sm text-slate-400">
            Chọn một người từ danh sách để nhắn tin
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex h-full min-h-0 overflow-hidden bg-white rounded-r-3xl">
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-slate-50">
        {/* Header */}
        <div className="px-5 py-4 bg-white border-b border-slate-200 flex items-center gap-3 flex-shrink-0 shadow-sm">
          <div className="relative">
            <div
              className="w-11 h-11 rounded-full flex items-center justify-center text-white font-semibold text-sm shadow-sm"
              style={{ background: avatarColor(selectedUser.name) }}
            >
              {selectedUser.name?.charAt(0).toUpperCase()}
            </div>
            <span
              className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
                isUserOnline ? "bg-emerald-400" : "bg-slate-300"
              }`}
            />
          </div>

          <div className="flex-1 min-w-0">
            <h2 className="font-semibold text-slate-800 text-sm leading-tight truncate">
              {selectedUser.name}
            </h2>
            <p
              className={`text-xs font-medium ${
                isUserOnline ? "text-emerald-500" : "text-slate-400"
              }`}
            >
              {statusLabel(isUserOnline)}
            </p>
          </div>

          <div className="flex items-center gap-1">
            {[
              {
                title: "Gọi thoại",
                icon: "M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z",
              },
              {
                title: "Gọi video",
                icon: "M15 10l4.553-2.069A1 1 0 0121 8.87v6.26a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z",
              },
              {
                title: "Tìm kiếm",
                icon: "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z",
              },
            ].map((btn) => (
              <button
                key={btn.title}
                title={btn.title}
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-slate-100 transition-colors text-slate-500"
              >
                <svg
                  style={{ width: 18, height: 18 }}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d={btn.icon}
                  />
                </svg>
              </button>
            ))}

            <button
              title={showInfo ? "Ẩn thông tin" : "Xem thông tin"}
              onClick={() => setShowInfo(!showInfo)}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                showInfo
                  ? "bg-blue-50 text-blue-600"
                  : "hover:bg-slate-100 text-slate-500"
              }`}
            >
              <svg
                style={{ width: 18, height: 18 }}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Message list */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center text-slate-400">
                <div className="animate-spin rounded-full h-10 w-10 border-2 border-blue-500 border-t-transparent mx-auto mb-3" />
                <p className="text-sm">Đang tải...</p>
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mb-3"
                style={{ background: avatarColor(selectedUser.name) + "22" }}
              >
                <span
                  className="text-2xl font-bold"
                  style={{ color: avatarColor(selectedUser.name) }}
                >
                  {selectedUser.name?.charAt(0).toUpperCase()}
                </span>
              </div>
              <p className="font-medium text-slate-600">{selectedUser.name}</p>
              <p className="text-sm mt-1">Hãy gửi tin nhắn đầu tiên</p>
            </div>
          ) : (
            <>
              {groupedMessages.map((item) => {
                if (item.type === "date") {
                  return <DateSeparator key={item.key} date={item.date} />;
                }

                const { msg } = item;
                const senderId =
                  typeof msg.sender === "object" ? msg.sender._id : msg.sender;
                const isSent =
                  senderId === currentUser.id || senderId === currentUser._id;

                return (
                  <div
                    key={msg._id}
                    className={`flex mb-3 ${
                      isSent ? "justify-end" : "justify-start"
                    }`}
                  >
                    {!isSent && (
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-semibold mr-2 flex-shrink-0 self-end"
                        style={{ background: avatarColor(selectedUser.name) }}
                      >
                        {selectedUser.name?.charAt(0).toUpperCase()}
                      </div>
                    )}

                    <div
                      className={`group max-w-[78%] lg:max-w-[60%] flex flex-col ${
                        isSent ? "items-end" : "items-start"
                      }`}
                    >
                      {!isSent && (
                        <span className="text-[11px] text-slate-400 mb-1 ml-1">
                          {selectedUser.name}
                        </span>
                      )}

                      <div
                        className={`px-4 py-2.5 shadow-sm ${
                          isSent
                            ? "text-white rounded-2xl rounded-br-sm"
                            : "bg-white text-slate-800 rounded-2xl rounded-bl-sm border border-slate-200"
                        }`}
                        style={
                          isSent
                            ? {
                                background:
                                  "linear-gradient(135deg, #1a73e8, #1558c0)",
                              }
                            : {}
                        }
                      >
                        <p className="text-sm break-words leading-relaxed">
                          {msg.content}
                        </p>
                      </div>

                      <div
                        className={`flex items-center gap-1 mt-1 px-1 ${
                          isSent ? "flex-row-reverse" : ""
                        }`}
                      >
                        <span className="text-[11px] text-slate-400">
                          {formatTime(msg.createdAt)}
                        </span>
                        {isSent && <ReadStatus status={msg.status} />}
                      </div>
                    </div>
                  </div>
                );
              })}

              {isTyping && <TypingIndicator />}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input */}
        <div className="px-4 py-3 bg-white border-t border-slate-200 flex-shrink-0">
          <form onSubmit={handleSendMessage} className="flex items-center gap-2">
            <button
              type="button"
              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors text-slate-400 flex-shrink-0"
            >
              <svg
                style={{ width: 20, height: 20 }}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </button>

            <div className="flex-1 relative">
              <input
                ref={inputRef}
                type="text"
                value={newMessage}
                onChange={handleTyping}
                onKeyDown={handleKeyDown}
                placeholder="Nhập tin nhắn..."
                className="w-full bg-slate-100 rounded-2xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:bg-white transition-all"
              />
            </div>

            <button
              type="button"
              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors text-slate-400 flex-shrink-0"
            >
              <svg
                style={{ width: 20, height: 20 }}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"
                />
              </svg>
            </button>

            <button
              type="submit"
              disabled={!newMessage.trim()}
              className="w-10 h-10 flex items-center justify-center rounded-full text-white transition-all flex-shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
              style={
                newMessage.trim()
                  ? { background: "linear-gradient(135deg, #1a73e8, #1558c0)" }
                  : { background: "#c7d7f5" }
              }
            >
              <svg
                style={{ width: 16, height: 16 }}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                />
              </svg>
            </button>
          </form>
        </div>
      </div>

      {/* Right panel */}
      {showInfo && (
        <div className="w-80 bg-white border-l border-slate-200 flex flex-col flex-shrink-0 overflow-hidden">
          <div className="px-6 pt-8 pb-5 border-b border-slate-200 flex-shrink-0">
            <div className="flex flex-col items-center text-center">
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center text-white text-2xl font-bold mb-3 shadow-sm"
                style={{ background: avatarColor(selectedUser.name) }}
              >
                {selectedUser.name?.charAt(0).toUpperCase()}
              </div>

              <h3 className="font-bold text-slate-800 text-xl">
                {selectedUser.name}
              </h3>
              <p className="text-sm text-slate-400 mt-1 break-all">
                {selectedUser.email}
              </p>

              <div className="flex items-center gap-2 mt-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    isUserOnline ? "bg-emerald-400" : "bg-slate-300"
                  }`}
                />
                <span
                  className={`text-sm font-medium ${
                    isUserOnline ? "text-emerald-500" : "text-slate-400"
                  }`}
                >
                  {statusLabel(isUserOnline)}
                </span>
              </div>

              <div className="flex gap-3 mt-5">
                {[
                  {
                    icon: "M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z",
                    label: "Gọi thoại",
                  },
                  {
                    icon: "M15 10l4.553-2.069A1 1 0 0121 8.87v6.26a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z",
                    label: "Video",
                  },
                  {
                    icon: "M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
                    label: "Email",
                  },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    title={btn.label}
                    className="w-11 h-11 rounded-full flex items-center justify-center text-slate-500 hover:bg-blue-50 hover:text-blue-600 transition-colors border border-slate-200"
                  >
                    <svg
                      style={{ width: 18, height: 18 }}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.8}
                        d={btn.icon}
                      />
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-5 pb-6">
            <div className="flex gap-4 border-b border-slate-200 mb-4">
              {["File đính kèm", "Hình ảnh"].map((tab, i) => (
                <button
                  key={tab}
                  className={`pb-2 text-sm font-medium border-b-2 transition-colors ${
                    i === 0
                      ? "border-blue-500 text-blue-600"
                      : "border-transparent text-slate-400 hover:text-slate-600"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {[
                {
                  name: "Tài liệu dự án.pdf",
                  icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
                  color: "#e53935",
                },
                {
                  name: "Báo cáo tháng 3.docx",
                  icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
                  color: "#1a73e8",
                },
                {
                  name: "Demo video.mp4",
                  icon: "M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
                  color: "#43a047",
                },
              ].map((file) => (
                <div
                  key={file.name}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors group"
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: file.color + "18" }}
                  >
                    <svg
                      style={{ width: 18, height: 18, color: file.color }}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.8}
                        d={file.icon}
                      />
                    </svg>
                  </div>
                  <span className="text-sm text-slate-600 truncate group-hover:text-blue-600 transition-colors">
                    {file.name}
                  </span>
                </div>
              ))}
            </div>

            <button className="w-full mt-5 py-2.5 rounded-xl border border-blue-200 text-blue-600 text-sm font-medium hover:bg-blue-50 transition-colors">
              Xem tất cả
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatWindow;