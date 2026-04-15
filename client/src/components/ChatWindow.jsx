import React, { useState, useEffect, useRef } from "react";
import socketService from "../services/socket.service";
import { messageAPI } from "../services/api.services";
import groupService from "../services/group.service";
import ChatInfo from "./ChatInfo";
import GroupChatInfo from "./GroupChatInfo";
import ChatHeader from "./ChatHeader";
import ChatMessages from "./ChatMessages";
import ChatComposer from "./ChatComposer";
import { EmptyChatIcon } from "./ChatWindowParts";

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

const ChatWindow = ({
  selectedUser,
  selectedGroup,
  currentUser,
  contacts = [],
  onlineUserIds = [],
  onGroupLeft,
  onGroupDissolved,
  isMobile = false,
  isTablet = false,
  onBack,
}) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [groupTypingUser, setGroupTypingUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showInfo, setShowInfo] = useState(true);
  const [showMobileInfo, setShowMobileInfo] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const [groupData, setGroupData] = useState(selectedGroup);
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedFilePreview, setSelectedFilePreview] = useState("");             

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const inputRef = useRef(null);
  const emojiPickerRef = useRef(null);
  const fileInputRef = useRef(null);

  const isGroupChat = !!selectedGroup;
  const activeChat = selectedGroup || selectedUser;

  const handleGroupUpdated = (updatedGroup) => {
    setGroupData(updatedGroup);
  };

  const handleGroupLeft = (groupId) => {
    onGroupLeft?.(groupId);
  };

  const handleGroupDissolved = (groupId) => {
    onGroupDissolved?.(groupId);
  };

  const handleEmojiClick = (emojiData) => {
    setNewMessage((prev) => prev + emojiData.emoji);
    inputRef.current?.focus();
  };

  const loadChatHistory = async () => {
    try {
      setLoading(true);
      setIsTyping(false);

      if (isGroupChat) {
        const response = await groupService.getGroupMessages(selectedGroup._id);
        const groupMessages = (response.data?.messages || []).map((msg) => ({
          ...msg,
          status: msg.status || "sent",
        }));

        setMessages(groupMessages);
        socketService.joinGroup(selectedGroup._id);

        const myId = currentUser?._id || currentUser?.id;

        const unreadIds = groupMessages
          .filter((msg) => {
            const senderId =
              typeof msg.sender === "object" ? msg.sender._id : msg.sender;

            const seenIds = (msg.seenBy || []).map((user) =>
              typeof user === "object" ? user._id : user
            );

            return senderId !== myId && !seenIds.includes(myId);
          })
          .map((msg) => msg._id);

        if (unreadIds.length > 0) {
          socketService.markGroupMessagesAsRead(selectedGroup._id, unreadIds);
        }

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

  const handleSendMessage = async (e) => {
    e.preventDefault();

    // Ưu tiên gửi file nếu đang có file chờ gửi
    if (selectedFile) {
      try {
        let response;

        if (isGroupChat) {
          response = await groupService.sendGroupFileMessage(selectedGroup._id, selectedFile);
        } else {
          response = await messageAPI.sendFileMessage(selectedUser._id, selectedFile);
        }

        const newFileMessage =
          response?.data?.message ||
          response?.data?.data ||
          response?.data ||
          response;

        if (!newFileMessage?._id) {
          console.error("Response gửi file không đúng format:", response);
          return;
        }

        setMessages((prev) => {
          if (prev.some((msg) => msg._id === newFileMessage._id)) return prev;
          return [
            ...prev,
            { ...newFileMessage, status: newFileMessage.status || "sent" },
          ];
        });

        setSelectedFile(null);
        if (selectedFilePreview) {
          URL.revokeObjectURL(selectedFilePreview);
        }
        setSelectedFilePreview("");
        return;
      } catch (error) {
        console.error("Lỗi gửi file:", error);
        return;
      }
    }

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

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    if (isGroupChat) {
      socketService.startGroupTyping(selectedGroup._id);
      typingTimeoutRef.current = setTimeout(() => {
        socketService.stopGroupTyping(selectedGroup._id);
      }, 1000);
      return;
    }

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

  const handleChooseFile = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (selectedFilePreview) {
      URL.revokeObjectURL(selectedFilePreview);
    }

    setSelectedFile(file);

    if (file.type.startsWith("image/")) {
      const previewUrl = URL.createObjectURL(file);
      setSelectedFilePreview(previewUrl);
    } else {
      setSelectedFilePreview("");
    }

    e.target.value = "";
  };

  const handleRemoveSelectedFile = () => {
    setSelectedFile(null);
    if (selectedFilePreview) {
      URL.revokeObjectURL(selectedFilePreview);
    }
    setSelectedFilePreview("");
  };

  useEffect(() => {
    return () => {
      if (selectedFilePreview) {
        URL.revokeObjectURL(selectedFilePreview);
      }
    };
  }, [selectedFilePreview]);

  useEffect(() => {
    setGroupData(selectedGroup);
    setShowGroupInfo(false);
  }, [selectedGroup]);

  useEffect(() => {
    if (!activeChat) return;

    setNewMessage("");
    setIsTyping(false);
    setGroupTypingUser(null);
    setShowEmojiPicker(false);

    if (selectedFilePreview) {
      URL.revokeObjectURL(selectedFilePreview);
    }
    setSelectedFile(null);
    setSelectedFilePreview("");

    loadChatHistory();
    inputRef.current?.focus();
    setShowMobileInfo(false);
  }, [selectedUser, selectedGroup]);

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

        const myId = currentUser?._id || currentUser?.id;

        const senderId =
          typeof data.message.sender === "object"
            ? data.message.sender._id
            : data.message.sender;

        const seenIds = (data.message.seenBy || []).map((user) =>
          typeof user === "object" ? user._id : user
        );

        if (senderId !== myId && !seenIds.includes(myId)) {
          socketService.markGroupMessagesAsRead(selectedGroup._id, [data.message._id]);
        }
      }
    });

    socketService.onGroupMessageSent((data) => {
      if (!selectedGroup) return;

      const groupId =
        typeof data.message.group === "object"
          ? data.message.group._id
          : data.message.group;

      if (groupId === selectedGroup._id) {
        setMessages((prev) => {
          if (prev.some((msg) => msg._id === data.message._id)) return prev;
          return [...prev, { ...data.message, status: data.message.status || "sent" }];
        });
      }
    });

    socketService.onGroupMessageReadConfirmed((data) => {
      if (!selectedGroup || data.groupId !== selectedGroup._id) return;

      // Tìm thông tin user từ groupData members
      const memberInfo = groupData?.members?.find(
        (m) => (m._id || m) === data.readBy
      ) || { _id: data.readBy, name: "" };

      setMessages((prev) =>
        prev.map((msg) => {
          if (!data.messageIds.includes(msg._id)) return msg;
          const currentSeenBy = Array.isArray(msg.seenBy) ? msg.seenBy : [];
          const alreadySeen = currentSeenBy.some((u) => (u?._id || u) === data.readBy);
          if (alreadySeen) return msg;
          return { ...msg, seenBy: [...currentSeenBy, memberInfo] };
        })
      );
    });
    //hiển thị typing dành cho group
    socketService.onGroupTypingShow((data) => {
      if (!selectedGroup || data.groupId !== selectedGroup._id) return;

      if (
        data.userId !== currentUser.id &&
        data.userId !== currentUser._id
      ) {
        setGroupTypingUser({
          userId: data.userId,
          name: data.name || "Thành viên",
        });
      }
    });

    socketService.onGroupTypingHide((data) => {
      if (!selectedGroup || data.groupId !== selectedGroup._id) return;

      if (
        data.userId !== currentUser.id &&
        data.userId !== currentUser._id
      ) {
        setGroupTypingUser(null);
      }
    });

    // THÊM: lắng nghe khi nhóm có thay đổi thành viên
    socketService.onGroupUpdated(async ({ groupId }) => {
      if (!selectedGroup || groupId !== selectedGroup._id) return;
      try {
        const res = await groupService.getGroupDetail(selectedGroup._id);
        setGroupData(res.data?.group || res.data);
      } catch (err) {
        console.error("Lỗi cập nhật nhóm:", err);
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
      socketService.offGroupTypingShow();
      socketService.offGroupTypingHide();
      socketService.offGroupMessageReceive();
      socketService.offGroupMessageSent();
      socketService.offGroupMessageReadConfirmed();
      socketService.off("group:updated");
    };
  }, [selectedUser, selectedGroup, isGroupChat]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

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

  const attachmentMessages = messages.filter(
    (msg) => msg.messageType === "file" && msg.fileUrl
  );

  const imageMessages = attachmentMessages.filter((msg) =>
    (msg.fileType || "").startsWith("image/")
  );

  const documentMessages = attachmentMessages.filter(
    (msg) => !(msg.fileType || "").startsWith("image/")
  );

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
          <ChatInfo
            selectedUser={selectedUser}
            UI={UI}
            isMobile
            files={documentMessages}
            images={imageMessages}
          />
        </div>
      </div>
    );
  }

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
            files={documentMessages}
            images={imageMessages}
            contacts={contacts}
            onGroupUpdated={handleGroupUpdated}
            onGroupLeft={handleGroupLeft}
            onGroupDissolved={handleGroupDissolved}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex-1 flex h-full overflow-hidden"
      style={{ background: UI.pageBg }}
    >
      <div className="flex-1 flex flex-col overflow-hidden">
        <ChatHeader
          selectedUser={selectedUser}
          selectedGroup={selectedGroup}
          groupData={groupData}
          currentUser={currentUser}
          onlineUserIds={onlineUserIds}
          isGroupChat={isGroupChat}
          isMobile={isMobile}
          isTablet={isTablet}
          showInfo={showInfo}
          showGroupInfo={showGroupInfo}
          setShowInfo={setShowInfo}
          setShowGroupInfo={setShowGroupInfo}
          setShowMobileInfo={setShowMobileInfo}
          onBack={onBack}
          UI={UI}
        />

        <ChatMessages
          loading={loading}
          messages={messages}
          groupedMessages={groupedMessages}
          isGroupChat={isGroupChat}
          selectedUser={selectedUser}
          selectedGroup={selectedGroup}
          groupData={groupData}
          currentUser={currentUser}
          isTyping={isTyping}
          groupTypingUser={groupTypingUser}
          messagesEndRef={messagesEndRef}
          formatTime={formatTime}
          UI={UI}
        />

        <ChatComposer
          newMessage={newMessage}
          handleTyping={handleTyping}
          handleKeyDown={handleKeyDown}
          handleSendMessage={handleSendMessage}
          handleChooseFile={handleChooseFile}
          handleFileChange={handleFileChange}
          showEmojiPicker={showEmojiPicker}
          setShowEmojiPicker={setShowEmojiPicker}
          handleEmojiClick={handleEmojiClick}
          emojiPickerRef={emojiPickerRef}
          inputRef={inputRef}
          fileInputRef={fileInputRef}
          selectedFile={selectedFile}
          selectedFilePreview={selectedFilePreview}
          handleRemoveSelectedFile={handleRemoveSelectedFile}
          UI={UI}
        />
      </div>

      {showInfo && selectedUser && !isMobile && !isGroupChat && (
        <div
          style={{
            width: isTablet ? 240 : 300,
            background: "#fff",
            borderLeft: `1.5px solid ${UI.borderSoft}`,
            display: "flex",
            flexDirection: "column",
            flexShrink: 0,
            overflow: "hidden",
          }}
        >
          <ChatInfo
            selectedUser={selectedUser}
            UI={UI}
            files={documentMessages}
            images={imageMessages}
          />
        </div>
      )}

      {showGroupInfo && selectedGroup && !isMobile && isGroupChat && (
        <div
          style={{
            width: isTablet ? 240 : 300,
            background: "#fff",
            borderLeft: `1.5px solid ${UI.borderSoft}`,
            display: "flex",
            flexDirection: "column",
            flexShrink: 0,
            overflow: "hidden",
          }}
        >
          <GroupChatInfo
            selectedGroup={groupData || selectedGroup}
            currentUser={currentUser}
            UI={UI}
            files={documentMessages}
            images={imageMessages}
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