import React, { useState, useEffect, useRef } from "react";
import socketService from "../services/socket.service";
import { messageAPI } from "../services/api.services";
import groupService from "../services/group.service";
import UserAvatar from "./UserAvatar";
import EmojiPicker from "emoji-picker-react";
import ChatInfo from "./ChatInfo";
import GroupChatInfo from "./GroupChatInfo";

const UI = {
  pageBg: "#f2f2f2",
  panelBg: "#ffffff",
  softBg: "#eff6ff",
  softBg2: "#f0fbf3",
  border: "#dbeafe",
  borderSoft: "#e8f5e2",
  title: "#1a3d28",
  text: "#315a42",
  textSoft: "#5a9070",
  textMuted: "#8ab898",
  green: "#3dbd6b",
  greenDark: "#1a7a40",
  greenLight: "#5dc77a",
  greenLime: "#96d400",
  online: "#5dc77a",
};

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

const OnlineDot = ({ online = true }) => (
  <span
    style={{
      position: "absolute",
      bottom: 1,
      right: 1,
      width: 11,
      height: 11,
      borderRadius: "50%",
      border: "2px solid #fff",
      background: online ? UI.online : "#c8dcc0",
      display: "block",
    }}
  />
);

const HeaderIconButton = ({ title, onClick, children }) => (
  <button
    type="button"
    title={title}
    onClick={onClick}
    className="transition-all"
    style={{
      width: 38,
      height: 38,
      borderRadius: "50%",
      border: "1.5px solid transparent",
      background: "transparent",
      color: UI.textSoft,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      cursor: "pointer",
      flexShrink: 0,
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.background = "#eff6ff";
      e.currentTarget.style.color = "#2563eb";
      e.currentTarget.style.border = "1.5px solid #dbeafe";
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.background = "transparent";
      e.currentTarget.style.color = UI.textSoft;
      e.currentTarget.style.border = "1.5px solid transparent";
    }}
  >
    {children}
  </button>
);

const DateSeparator = ({ date }) => (
  <div className="flex items-center gap-3 my-5">
    <div style={{ flex: 1, height: 1, background: UI.borderSoft }} />
    <span
      style={{
        fontSize: 11,
        fontWeight: 700,
        color: UI.textMuted,
        letterSpacing: "0.3px",
      }}
    >
      {date}
    </span>
    <div style={{ flex: 1, height: 1, background: UI.borderSoft }} />
  </div>
);

const TypingIndicator = () => (
  <div className="flex justify-start mb-3">
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 5,
        padding: "10px 14px",
        borderRadius: "18px 18px 18px 6px",
        background: "#fff",
        border: `1.5px solid ${UI.border}`,
        boxShadow: "0 2px 8px rgba(61,189,107,0.05)",
      }}
    >
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="animate-bounce"
          style={{
            width: 7,
            height: 7,
            borderRadius: "50%",
            background: UI.greenLight,
            animationDelay: `${delay}ms`,
          }}
        />
      ))}
    </div>
  </div>
);

const ReadStatus = ({ status }) => {
  const isRead = status === "read";
  const color = isRead ? "#3dbd6b" : "#8ab898";
  return (
    <span style={{ fontSize: 11, color, fontWeight: 700, lineHeight: 1 }}>
      {isRead ? "✓✓" : "✓"}
    </span>
  );
};

const EmptyChatIcon = () => (
  <svg width="42" height="42" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
    />
  </svg>
);

const GroupAvatar = ({ name, size = 42 }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: "50%",
      background: "#e5e7eb",
      color: "#475569",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontWeight: 700,
      fontSize: size >= 40 ? 16 : 13,
      flexShrink: 0,
    }}
  >
    {name?.trim()?.charAt(0)?.toUpperCase() || "G"}
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────

const ChatWindow = ({
  selectedUser,
  selectedGroup,
  currentUser,
  contacts = [],
  onGroupLeft,
  onGroupDissolved,
  isMobile = false,
  isTablet = false,
  onBack,
}) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showInfo, setShowInfo] = useState(true);
  const [showMobileInfo, setShowMobileInfo] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const [groupData, setGroupData] = useState(selectedGroup);

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const inputRef = useRef(null);
  const emojiPickerRef = useRef(null);

  const isGroupChat = !!selectedGroup;
  const activeChat = selectedGroup || selectedUser;

  // ── Sync groupData khi đổi nhóm ──────────────────────────────────────────
  useEffect(() => {
    setGroupData(selectedGroup);
    setShowGroupInfo(false);
  }, [selectedGroup]);

  // ── Load lịch sử chat ────────────────────────────────────────────────────
  useEffect(() => {
    if (!activeChat) return;
    loadChatHistory();
    inputRef.current?.focus();
    setShowMobileInfo(false);
  }, [selectedUser, selectedGroup]);

  // ── Socket listeners ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!activeChat) return;

    if (!isGroupChat) {
      socketService.onMessageReceive((data) => {
        const senderId =
          typeof data.message.sender === "object"
            ? data.message.sender._id
            : data.message.sender;

        if (senderId === selectedUser._id) {
          setMessages((prev) => {
            if (prev.some((msg) => msg._id === data.message._id)) return prev;
            return [...prev, data.message];
          });
          socketService.markAsRead([data.message._id], senderId);
        }
      });

      socketService.onMessageSent((data) => {
        const receiverId =
          typeof data.message.receiver === "object"
            ? data.message.receiver._id
            : data.message.receiver;

        if (receiverId === selectedUser._id) {
          setMessages((prev) => {
            if (prev.some((msg) => msg._id === data.message._id)) return prev;
            return [...prev, { ...data.message, status: data.message.status || "sent" }];
          });
        }
      });

      socketService.onMessageReadConfirmed((data) => {
        setMessages((prev) =>
          prev.map((msg) =>
            data.messageIds.includes(msg._id) ? { ...msg, status: "read" } : msg
          )
        );
      });

      socketService.onTypingShow((data) => {
        if (data.userId === selectedUser._id) setIsTyping(true);
      });

      socketService.onTypingHide((data) => {
        if (data.userId === selectedUser._id) setIsTyping(false);
      });
    }

    socketService.onGroupMessageReceive((data) => {
      if (!selectedGroup) return;
      const groupId =
        typeof data.message.group === "object"
          ? data.message.group._id
          : data.message.group;

      if (groupId === selectedGroup._id) {
        setMessages((prev) => {
          if (prev.some((msg) => msg._id === data.message._id)) return prev;
          return [...prev, data.message];
        });
      }
    });

    socketService.onMessageError((data) => {
      console.error("Error sending message:", data.error);
    });

    return () => {
      socketService.off("message:receive");
      socketService.off("message:sent");
      socketService.off("message:error");
      socketService.off("message:read:confirmed");
      socketService.off("typing:show");
      socketService.off("typing:hide");
      socketService.offGroupMessageReceive();
      socketService.offGroupMessageSent();
    };
  }, [selectedUser, selectedGroup, isGroupChat]);

  // ── Auto scroll ──────────────────────────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // ── Đóng emoji picker khi click ngoài ────────────────────────────────────
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        emojiPickerRef.current &&
        !emojiPickerRef.current.contains(event.target)
      ) {
        setShowEmojiPicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // ── Callbacks group ──────────────────────────────────────────────────────
  const handleGroupUpdated = (updatedGroup) => {
    setGroupData(updatedGroup);
  };

  const handleGroupLeft = (groupId) => {
    onGroupLeft?.(groupId);
  };

  const handleGroupDissolved = (groupId) => {
    onGroupDissolved?.(groupId);
  };

  // ── Emoji ────────────────────────────────────────────────────────────────
  const handleEmojiClick = (emojiData) => {
    setNewMessage((prev) => prev + emojiData.emoji);
    inputRef.current?.focus();
  };

  // ── Load history ─────────────────────────────────────────────────────────
  const loadChatHistory = async () => {
    try {
      setLoading(true);
      setIsTyping(false);

      if (isGroupChat) {
        const response = await groupService.getGroupMessages(selectedGroup._id);
        setMessages(
          (response.data?.messages || []).map((msg) => ({
            ...msg,
            status: msg.status || "sent",
          }))
        );
        socketService.joinGroup(selectedGroup._id);
        return;
      }

      const response = await messageAPI.getChatHistory(selectedUser._id);
      const chatMessages = response.messages || [];
      setMessages(chatMessages);

      const unreadMessages = chatMessages
        .filter((msg) => {
          const receiverId =
            typeof msg.receiver === "object" ? msg.receiver._id : msg.receiver;
          return (
            (receiverId === currentUser.id || receiverId === currentUser._id) &&
            msg.status !== "read"
          );
        })
        .map((msg) => msg._id);

      if (unreadMessages.length > 0) {
        socketService.markAsRead(unreadMessages, selectedUser._id);
      }
    } catch (error) {
      console.error("Error loading chat history:", error);
      setMessages([]);
    } finally {
      setLoading(false);
    }
  };

  // ── Gửi tin nhắn ─────────────────────────────────────────────────────────
  const handleSendMessage = (e) => {
    e.preventDefault();
    const content = newMessage.trim();
    if (!content) return;

    try {
      if (isGroupChat) {
        socketService.sendGroupMessage(selectedGroup._id, content);
      } else {
        socketService.sendMessage(selectedUser._id, content);
        socketService.stopTyping(selectedUser._id);
      }
      setNewMessage("");
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);
    if (isGroupChat) return;
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    socketService.startTyping(selectedUser._id);
    typingTimeoutRef.current = setTimeout(() => {
      socketService.stopTyping(selectedUser._id);
    }, 1000);
  };

  const handleKeyDown = (e) => {
    if (e.nativeEvent?.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(e);
    }
  };

  // ── Group messages theo ngày ──────────────────────────────────────────────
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

  // ─────────────────────────────────────────────────────────────────────────
  // Empty state
  // ─────────────────────────────────────────────────────────────────────────
  if (!activeChat) {
    return (
      <div
        className="flex-1 flex items-center justify-center"
        style={{ background: UI.pageBg }}
      >
        <div className="text-center px-6">
          <div
            style={{
              width: 92,
              height: 92,
              borderRadius: "50%",
              margin: "0 auto 16px",
              background: "linear-gradient(135deg, #f0fbf3 0%, #f5fde8 100%)",
              border: `1.5px solid ${UI.border}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: UI.green,
            }}
          >
            <EmptyChatIcon />
          </div>
          <h3
            style={{
              fontSize: 19,
              fontWeight: 700,
              color: UI.title,
              marginBottom: 6,
            }}
          >
            Bắt đầu trò chuyện
          </h3>
          <p style={{ fontSize: 13, color: UI.textMuted }}>
            Chọn một người hoặc một nhóm từ danh sách để nhắn tin
          </p>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Mobile info panel (chat cá nhân)
  // ─────────────────────────────────────────────────────────────────────────
  if (isMobile && showMobileInfo && selectedUser && !isGroupChat) {
    return (
      <div className="flex flex-col h-full" style={{ background: "#fff" }}>
        <div
          style={{
            padding: "12px 10px",
            background: "#fff",
            borderBottom: `1.5px solid ${UI.borderSoft}`,
            display: "flex",
            alignItems: "center",
            gap: 12,
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            onClick={() => setShowMobileInfo(false)}
            style={{
              width: 36,
              height: 36,
              borderRadius: "50%",
              border: "1px solid #dbeafe",
              background: "#eff6ff",
              color: "#2563eb",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              flexShrink: 0,
            }}
            title="Quay lại"
          >
            ←
          </button>
          <h2
            style={{ fontWeight: 700, fontSize: 16, color: UI.title, margin: 0 }}
          >
            Thông tin hội thoại
          </h2>
        </div>
        <div style={{ flex: 1, overflowY: "auto", background: "#fff" }}>
          <ChatInfo selectedUser={selectedUser} UI={UI} isMobile />
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Mobile info panel (group)
  // ─────────────────────────────────────────────────────────────────────────
  if (isMobile && showGroupInfo && selectedGroup && isGroupChat) {
    return (
      <div className="flex flex-col h-full" style={{ background: "#fff" }}>
        <div
          style={{
            padding: "12px 10px",
            background: "#fff",
            borderBottom: `1.5px solid ${UI.borderSoft}`,
            display: "flex",
            alignItems: "center",
            gap: 12,
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            onClick={() => setShowGroupInfo(false)}
            style={{
              width: 36,
              height: 36,
              borderRadius: "50%",
              border: "1px solid #dbeafe",
              background: "#eff6ff",
              color: "#2563eb",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              flexShrink: 0,
            }}
            title="Quay lại"
          >
            ←
          </button>
          <h2
            style={{ fontWeight: 700, fontSize: 16, color: UI.title, margin: 0 }}
          >
            Thông tin nhóm
          </h2>
        </div>
        <div style={{ flex: 1, overflowY: "auto", background: "#fff" }}>
          <GroupChatInfo
            selectedGroup={groupData || selectedGroup}
            currentUser={currentUser}
            UI={UI}
            isMobile
            contacts={contacts}
            onGroupUpdated={handleGroupUpdated}
            onGroupLeft={handleGroupLeft}
            onGroupDissolved={handleGroupDissolved}
          />
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Main layout
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div
      className="flex-1 flex h-full overflow-hidden"
      style={{ background: UI.pageBg }}
    >
      {/* ── Cột chat chính ── */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Header */}
        <div
          style={{
            padding: isMobile ? "12px 10px" : "14px 18px",
            background: "#fff",
            borderBottom: `1.5px solid ${UI.borderSoft}`,
            display: "flex",
            alignItems: "center",
            gap: 12,
            flexShrink: 0,
          }}
        >
          {/* Nút back (mobile) */}
          {isMobile && (
            <button
              type="button"
              onClick={onBack}
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                border: "1px solid #dbeafe",
                background: "#eff6ff",
                color: "#2563eb",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                flexShrink: 0,
              }}
              title="Quay lại"
            >
              ←
            </button>
          )}

          {/* Avatar */}
          {isGroupChat ? (
            <GroupAvatar name={groupData?.name || selectedGroup?.name} size={42} />
          ) : (
            <div style={{ position: "relative" }}>
              <UserAvatar user={selectedUser} size={42} />
              <OnlineDot online />
            </div>
          )}

          {/* Tên + sub */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2
              style={{
                fontWeight: 700,
                fontSize: 15,
                color: UI.title,
                lineHeight: 1.2,
                margin: 0,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {isGroupChat
                ? groupData?.name || selectedGroup?.name
                : selectedUser?.name}
            </h2>
            <p
              style={{
                fontSize: 12,
                color: UI.green,
                fontWeight: 600,
                margin: "3px 0 0",
              }}
            >
              {isGroupChat
                ? `${groupData?.members?.length || selectedGroup?.members?.length || 0} thành viên`
                : "Đang hoạt động"}
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-1">
            {/* Gọi thoại + video — chỉ chat cá nhân */}
            {!isGroupChat && (
              <>
                <HeaderIconButton title="Gọi thoại">
                  <svg style={{ width: 18, height: 18 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                      d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                    />
                  </svg>
                </HeaderIconButton>

                <HeaderIconButton title="Gọi video">
                  <svg style={{ width: 18, height: 18 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                      d="M15 10l4.553-2.069A1 1 0 0121 8.87v6.26a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                    />
                  </svg>
                </HeaderIconButton>
              </>
            )}

            {/* Tìm kiếm — chỉ desktop + chat cá nhân */}
            {!isMobile && !isTablet && !isGroupChat && (
              <HeaderIconButton title="Tìm kiếm">
                <svg style={{ width: 18, height: 18 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                    d="M21 21l-4.35-4.35m1.85-4.65a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z"
                  />
                </svg>
              </HeaderIconButton>
            )}

            {/* Nút [i] chat cá nhân */}
            {!isGroupChat && (
              <HeaderIconButton
                title={isMobile ? "Xem thông tin" : showInfo ? "Ẩn thông tin" : "Xem thông tin"}
                onClick={() => {
                  if (isMobile) {
                    setShowMobileInfo(true);
                  } else {
                    setShowInfo(!showInfo);
                  }
                }}
              >
                <svg style={{ width: 18, height: 18 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </HeaderIconButton>
            )}

            {/* Nút [i] group chat */}
            {isGroupChat && (
              <HeaderIconButton
                title={showGroupInfo ? "Ẩn thông tin nhóm" : "Thông tin nhóm"}
                onClick={() => {
                  if (isMobile) {
                    setShowGroupInfo(true);
                  } else {
                    setShowGroupInfo((v) => !v);
                  }
                }}
              >
                <svg style={{ width: 18, height: 18 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </HeaderIconButton>
            )}
          </div>
        </div>

        {/* Messages area */}
        <div
          className="flex-1 overflow-y-auto"
          style={{
            padding: isMobile ? "12px 10px" : "16px 18px",
            background: UI.pageBg,
          }}
        >
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div style={{ textAlign: "center", color: UI.textMuted }}>
                <div
                  className="animate-spin"
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: "50%",
                    border: "2px solid #3dbd6b",
                    borderTopColor: "transparent",
                    margin: "0 auto 12px",
                  }}
                />
                <p style={{ fontSize: 13 }}>Đang tải...</p>
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center h-full"
              style={{ color: UI.textMuted }}
            >
              <div
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, #f0fbf3 0%, #f5fde8 100%)",
                  border: `1.5px solid ${UI.border}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 12,
                }}
              >
                {isGroupChat ? (
                  <GroupAvatar name={groupData?.name || selectedGroup?.name} size={52} />
                ) : (
                  <UserAvatar user={selectedUser} size={52} />
                )}
              </div>
              <p style={{ fontWeight: 700, color: UI.title, marginBottom: 4 }}>
                {isGroupChat
                  ? groupData?.name || selectedGroup?.name
                  : selectedUser?.name}
              </p>
              <p style={{ fontSize: 13 }}>Hãy gửi tin nhắn đầu tiên!</p>
            </div>
          ) : (
            <>
              {groupedMessages.map((item) => {
                if (item.type === "date") {
                  return <DateSeparator key={item.key} date={item.date} />;
                }

                const { msg } = item;
                const sender = typeof msg.sender === "object" ? msg.sender : null;
                const senderId = sender?._id || msg.sender;
                const isSent =
                  senderId === currentUser.id || senderId === currentUser._id;

                return (
                  <div
                    key={msg._id}
                    className={`flex mb-3 ${isSent ? "justify-end" : "justify-start"}`}
                  >
                    {!isSent && (
                      <div style={{ marginRight: 8, alignSelf: "flex-end", flexShrink: 0 }}>
                        <UserAvatar
                          user={isGroupChat ? sender : selectedUser}
                          size={32}
                        />
                      </div>
                    )}

                    <div
                      className={`max-w-[78%] sm:max-w-sm lg:max-w-md flex flex-col ${
                        isSent ? "items-end" : "items-start"
                      }`}
                    >
                      {!isSent && (
                        <span
                          style={{
                            fontSize: 11,
                            color: UI.textMuted,
                            marginBottom: 4,
                            marginLeft: 4,
                          }}
                        >
                          {isGroupChat
                            ? sender?.name || "Thành viên"
                            : selectedUser?.name}
                        </span>
                      )}

                      <div
                        style={{
                          padding: "10px 14px",
                          borderRadius: isSent
                            ? "18px 18px 6px 18px"
                            : "18px 18px 18px 6px",
                          background: isSent ? "#3dbd6b" : "#e5e5e5",
                          color: isSent ? "#fff" : UI.title,
                          border: "none",
                          boxShadow: isSent
                            ? "0 4px 14px rgba(61,189,107,0.18)"
                            : "0 2px 8px rgba(56,130,40,0.05)",
                        }}
                      >
                        <p
                          style={{
                            fontSize: 14,
                            lineHeight: 1.5,
                            margin: 0,
                            wordBreak: "break-word",
                          }}
                        >
                          {msg.content}
                        </p>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          marginTop: 5,
                          padding: "0 4px",
                          flexDirection: isSent ? "row-reverse" : "row",
                        }}
                      >
                        <span style={{ fontSize: 11, color: UI.textMuted }}>
                          {formatTime(msg.createdAt)}
                        </span>
                        {isSent && <ReadStatus status={msg.status || "sent"} />}
                      </div>
                    </div>
                  </div>
                );
              })}

              {!isGroupChat && isTyping && <TypingIndicator />}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input area */}
        <div
          style={{
            padding: isMobile ? "10px" : "12px 14px",
            borderTop: `1.5px solid ${UI.borderSoft}`,
            background: "#fff",
            flexShrink: 0,
          }}
        >
          <form onSubmit={handleSendMessage} className="flex items-center gap-2">
            {/* Emoji picker */}
            <div style={{ position: "relative", flexShrink: 0 }} ref={emojiPickerRef}>
              <button
                type="button"
                title="Emoji"
                onClick={() => setShowEmojiPicker((prev) => !prev)}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: "50%",
                  border: `1.5px solid ${UI.border}`,
                  background: UI.softBg,
                  color: UI.textMuted,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                <svg style={{ width: 19, height: 19 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                    d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </button>

              {showEmojiPicker && (
                <div
                  style={{
                    position: "absolute",
                    bottom: 48,
                    left: 0,
                    zIndex: 1000,
                    boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
                    borderRadius: 12,
                    overflow: "hidden",
                  }}
                >
                  <EmojiPicker onEmojiClick={handleEmojiClick} />
                </div>
              )}
            </div>

            {/* Text input */}
            <div className="flex-1 relative">
              <input
                ref={inputRef}
                type="text"
                value={newMessage}
                onChange={handleTyping}
                onKeyDown={handleKeyDown}
                placeholder="Nhập tin nhắn..."
                style={{
                  width: "100%",
                  height: 44,
                  borderRadius: 14,
                  border: `1.5px solid ${UI.border}`,
                  background: UI.softBg,
                  color: UI.title,
                  fontSize: 14,
                  outline: "none",
                  padding: "0 14px",
                  transition: "all 0.2s",
                }}
                onFocus={(e) => {
                  e.currentTarget.style.background = "#fff";
                  e.currentTarget.style.borderColor = "#9fddb0";
                }}
                onBlur={(e) => {
                  e.currentTarget.style.background = UI.softBg;
                  e.currentTarget.style.borderColor = UI.border;
                }}
              />
            </div>

            {/* Đính kèm */}
            <button
              type="button"
              title="Đính kèm"
              style={{
                width: 38,
                height: 38,
                borderRadius: "50%",
                border: `1.5px solid ${UI.border}`,
                background: UI.softBg,
                color: UI.textMuted,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <svg style={{ width: 19, height: 19 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                  d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"
                />
              </svg>
            </button>

            {/* Gửi */}
            <button
              type="submit"
              disabled={!newMessage.trim()}
              title="Gửi"
              style={{
                width: 42,
                height: 42,
                borderRadius: "50%",
                border: "none",
                background: newMessage.trim()
                  ? "linear-gradient(100deg, #1a7a40 0%, #3dbd6b 60%, #96d400 100%)"
                  : "#cfe8d5",
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: newMessage.trim() ? "pointer" : "not-allowed",
                flexShrink: 0,
                boxShadow: newMessage.trim()
                  ? "0 4px 14px rgba(61,189,107,0.22)"
                  : "none",
                transition: "all 0.2s",
              }}
            >
              <svg style={{ width: 16, height: 16 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 19l9 2-9-18-9 18 9 2zm0 0v-8"
                />
              </svg>
            </button>
          </form>
        </div>
      </div>

      {/* ── Panel info chat cá nhân (desktop) ── */}
      {showInfo && selectedUser && !isMobile && !isGroupChat && (
        <div
          style={{
            width: isTablet ? 240 : 300,
            background: "#fff",
            borderLeft: `1.5px solid ${UI.borderSoft}`,
            display: "flex",
            flexDirection: "column",
            flexShrink: 0,
            overflowY: "auto",
          }}
        >
          <ChatInfo selectedUser={selectedUser} UI={UI} />
        </div>
      )}

      {/* ── Panel info nhóm (desktop) ── */}
      {showGroupInfo && selectedGroup && !isMobile && isGroupChat && (
        <div
          style={{
            width: isTablet ? 240 : 300,
            background: "#fff",
            borderLeft: `1.5px solid ${UI.borderSoft}`,
            display: "flex",
            flexDirection: "column",
            flexShrink: 0,
            overflowY: "auto",
          }}
        >
          <GroupChatInfo
            selectedGroup={groupData || selectedGroup}
            currentUser={currentUser}
            UI={UI}
            contacts={contacts}
            onGroupUpdated={handleGroupUpdated}
            onGroupLeft={handleGroupLeft}
            onGroupDissolved={handleGroupDissolved}
          />
        </div>
      )}
    </div>
  );
};

export default ChatWindow;