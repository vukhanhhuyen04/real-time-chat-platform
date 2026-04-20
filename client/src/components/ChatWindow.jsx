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
import CallModal from "../components/CallModal";
import { CallingPopup, RingingPopup } from "../components/CallPopup";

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

//tính giờ để tạo gọi nhỡ
const formatCallDurationText = (seconds = 0) => {
  const total = Math.max(0, Number(seconds) || 0);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;

  if (h > 0) return `${h} giờ ${m} phút ${s} giây`;
  if (m > 0) return `${m} phút ${s} giây`;
  return `${s} giây`;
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
  forcedIncomingCall = null,
  onConsumeForcedIncomingCall,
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
  const [callState, setCallState] = useState({
    open: false,
    status: "idle", // idle | calling | ringing | connecting | in-call
    isIncoming: false,
    callType: null, // audio | video
    callId: null,
    user: null,
    offer: null,
  });     

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const inputRef = useRef(null);
  const emojiPickerRef = useRef(null);
  const fileInputRef = useRef(null);
  const callStateRef = useRef(callState);
  const ringTimeoutRef = useRef(null);
  const connectedAtRef = useRef(null);
  const loggedCallIdsRef = useRef(new Set());
  const historyRequestRef = useRef(0);

  const isGroupChat = !!selectedGroup;
  const activeChat = selectedGroup || selectedUser;
  const getUserId = (user) => user?._id || user?.id || null;

  const clearRingTimeout = () => {
    if (ringTimeoutRef.current) {
      clearTimeout(ringTimeoutRef.current);
      ringTimeoutRef.current = null;
    }
  };

  const logOutgoingCallResult = ({
    result,
    durationSeconds = 0,
    startedAt = null,
    endedAt = new Date().toISOString(),
    callIdOverride = null,
    callTypeOverride = null,
    targetUserOverride = null,
  }) => {
    const state = callStateRef.current;

    const callerId = getUserId(currentUser);
    const calleeId = getUserId(targetUserOverride || state.user);
    const callId = callIdOverride || state.callId;
    const callType = callTypeOverride || state.callType;

    if (!callerId || !calleeId || !callId || !callType) return;
    if (loggedCallIdsRef.current.has(callId)) return;

    loggedCallIdsRef.current.add(callId);

    socketService.logCall({
      callerId,
      calleeId,
      callId,
      callType,
      result,
      durationSeconds,
      startedAt,
      endedAt,
    });
  };

  useEffect(() => {
    if (!selectedUser || isGroupChat) return;

    console.log("👤 SELECTED USER ID", getUserId(selectedUser), selectedUser);
    console.log("🙋 CURRENT USER ID", getUserId(currentUser), currentUser);
  }, [selectedUser, currentUser, isGroupChat]);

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
    const requestId = ++historyRequestRef.current;

    try {
      setLoading(true);
      setIsTyping(false);

      if (isGroupChat) {
        const groupId = selectedGroup?._id;
        if (!groupId) {
          setMessages([]);
          return;
        }

        const response = await groupService.getGroupMessages(groupId);

        if (historyRequestRef.current !== requestId) return;

        const groupMessages = (response.data?.messages || []).map((msg) => ({
          ...msg,
          status: msg.status || "sent",
        }));

        setMessages(groupMessages);
        socketService.joinGroup(groupId);

        const myId = getUserId(currentUser);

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
          socketService.markGroupMessagesAsRead(groupId, unreadIds);
        }

        return;
      }

      const userId = selectedUser?._id;
      if (!userId) {
        setMessages([]);
        return;
      }

      const response = await messageAPI.getChatHistory(userId);

      if (historyRequestRef.current !== requestId) return;

      const chatMessages = response.messages || [];
      console.log("LOAD CHAT HISTORY", {
        selectedUserId: selectedUser?._id,
        count: chatMessages.length,
        ids: chatMessages.map((m) => m._id),
      });
      setMessages(chatMessages);

      const unreadMessages = chatMessages
        .filter((msg) => {
          const receiverId =
            typeof msg.receiver === "object" ? msg.receiver._id : msg.receiver;

          return receiverId === getUserId(currentUser) && msg.status !== "read";
        })
        .map((msg) => msg._id);

      if (unreadMessages.length > 0) {
        socketService.markAsRead(unreadMessages, userId);
      }
    } catch (error) {
      if (historyRequestRef.current !== requestId) return;
      console.error("Error loading chat history:", error);
      setMessages([]);
    } finally {
      if (historyRequestRef.current === requestId) {
        setLoading(false);
      }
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

  //tính năng call
  const resetCallState = () => {
    clearRingTimeout();
    connectedAtRef.current = null;

    setCallState({
      open: false,
      status: "idle",
      isIncoming: false,
      callType: null,
      callId: null,
      user: null,
      offer: null,
    });
  };

  const handleStartCall = (callType) => {

    //////////////////////// Hiện tại chỉ hỗ trợ gọi 1-1, nếu là group thì show alert
    console.log("CALL CLICKED", { isGroupChat, selectedGroup, selectedUser });
    if (isGroupChat) {
      alert("Hệ thống đang phát triển phần này.");
      return;
    }

    const targetUserId = getUserId(selectedUser);
    console.log("📤 START CALL", {
      callType,
      targetUserId,
      selectedUser,
      currentUser,
    });

    if (!targetUserId) return;

    clearRingTimeout();
    connectedAtRef.current = null;

    setCallState({
      open: true,
      status: "calling",
      callType,
      isIncoming: false,
      user: selectedUser,
      callId: null,
      offer: null,
    });

    socketService.inviteCall(targetUserId, callType);
  };

  const handleAcceptCall = () => {
    const targetUserId = getUserId(callState.user);
    if (!targetUserId) return;

    console.log("✅ ACCEPT CALL", {
      targetUserId,
      callId: callState.callId,
    });

    socketService.acceptCall(targetUserId, callState.callId);

    setCallState((prev) => ({
      ...prev,
      open: true,
      status: "connecting",
    }));
  };

  const handleRejectCall = () => {
    const targetUserId = getUserId(callState.user);
    if (!targetUserId) return;

    console.log("❌ REJECT CALL", {
      targetUserId,
      callId: callState.callId,
    });

    socketService.rejectCall(targetUserId, callState.callId);
    resetCallState();
  };

  const handleCancelCall = () => {
    const state = callStateRef.current;
    const targetUserId = getUserId(state.user);
    if (!targetUserId) return;

    console.log("🔚 CANCEL CALL", {
      targetUserId,
      callId: state.callId,
      status: state.status,
      connectedAt: connectedAtRef.current,
    });

    const wasConnected =
      state.status === "in-call" ||
      state.status === "connecting" ||
      !!connectedAtRef.current;

    if (wasConnected) {
      const startedAtMs = connectedAtRef.current || Date.now();
      const durationSeconds = Math.max(
        0,
        Math.floor((Date.now() - startedAtMs) / 1000)
      );

      logOutgoingCallResult({
        result: "completed",
        durationSeconds,
        startedAt: new Date(startedAtMs).toISOString(),
        callIdOverride: state.callId,
        callTypeOverride: state.callType,
        targetUserOverride: state.user,
      });

      socketService.endCall(targetUserId, state.callId, "completed");
    } else {
      logOutgoingCallResult({
        result: "cancelled",
        durationSeconds: 0,
        callIdOverride: state.callId,
        callTypeOverride: state.callType,
        targetUserOverride: state.user,
      });

      socketService.endCall(targetUserId, state.callId, "cancelled");
    }

    resetCallState();
  };

  const handleCallConnected = () => {
    if (!connectedAtRef.current) {
      connectedAtRef.current = Date.now();
    }

    setCallState((prev) => ({
      ...prev,
      status: "in-call",
    }));
  };

  useEffect(() => {
    const handleCallOutgoing = ({ to, callType, callId }) => {
      setCallState((prev) => {
        const currentTargetId = getUserId(prev.user);

        if (prev.status !== "calling") return prev;
        if (!currentTargetId || currentTargetId !== to) return prev;

        return {
          ...prev,
          callType: callType || prev.callType,
          callId: callId || prev.callId,
        };
      });
    };

    socketService.onCallOutgoing(handleCallOutgoing);

    return () => {
      socketService.off("call:outgoing", handleCallOutgoing);
    };
  }, []);

  useEffect(() => {
    callStateRef.current = callState;
  }, [callState]);

  useEffect(() => {
    if (callState.status !== "calling" || callState.isIncoming) return;

    clearRingTimeout();

    ringTimeoutRef.current = setTimeout(() => {
      const state = callStateRef.current;
      const targetUserId = getUserId(state.user);

      if (!targetUserId) return;

      socketService.endCall(targetUserId, state.callId, "missed");

      logOutgoingCallResult({
        result: "missed",
        durationSeconds: 0,
        callIdOverride: state.callId,
        callTypeOverride: state.callType,
        targetUserOverride: state.user,
      });

      resetCallState();
    }, 60000);

    return () => clearRingTimeout();
  }, [callState.status, callState.isIncoming]);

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
//////////////////// Debug call state changes
/////////////////////////////////////////////
//////////////////////////////////////////////////////////////
  useEffect(() => {
    console.log("📊 CALL STATE CHANGED", callState);
  }, [callState]);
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

        const myId = getUserId(currentUser);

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

      const memberInfo =
        (groupData?.members || selectedGroup?.members || []).find((m) => {
          const memberId =
            typeof m === "object" ? m._id || m.id : m;
          return memberId === data.readBy;
        }) ||
        (contacts || []).find((c) => {
          const contactId = c?._id || c?.id;
          return contactId === data.readBy;
        }) ||
        messages
          .flatMap((msg) => {
            const sender =
              typeof msg.sender === "object" ? msg.sender : null;
            return sender ? [sender] : [];
          })
          .find((sender) => {
            const senderId = sender?._id || sender?.id;
            return senderId === data.readBy;
          }) || {
          _id: data.readBy,
          name: data.readerName || "",
          email: "",
        };

      setMessages((prev) =>
        prev.map((msg) => {
          if (!data.messageIds.includes(msg._id)) return msg;

          const currentSeenBy = Array.isArray(msg.seenBy) ? msg.seenBy : [];
          const alreadySeen = currentSeenBy.some((u) => {
            const userId = typeof u === "object" ? u._id || u.id : u;
            return userId === data.readBy;
          });

          if (alreadySeen) return msg;

          if (!memberInfo.name && !memberInfo.email) return msg;

          return {
            ...msg,
            seenBy: [...currentSeenBy, memberInfo],
          };
        })
      );
    });

    //hiển thị typing dành cho group
    socketService.onGroupTypingShow((data) => {
      if (!selectedGroup || data.groupId !== selectedGroup._id) return;

      if (data.userId !== getUserId(currentUser)) {
        const typingMember = (groupData?.members || selectedGroup?.members || []).find((member) => {
          const memberId =
            typeof member === "object" ? member._id || member.id : member;
          return memberId === data.userId;
        });

        if (typingMember && typeof typingMember === "object") {
          setGroupTypingUser(typingMember);
        } else {
          setGroupTypingUser({
            _id: data.userId,
            name: data.name || "Thành viên",
          });
        }
      }
    });

    socketService.onGroupTypingHide((data) => {
      if (!selectedGroup || data.groupId !== selectedGroup._id) return;

      if (data.userId !== getUserId(currentUser)) {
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
  }, [selectedUser, selectedGroup, isGroupChat, groupData, contacts, currentUser]);


  //Tính năng call
  useEffect(() => {
    const handleCallAccepted = ({ from, callId }) => {
      console.log("✅ RECEIVED call:accepted", { from, callId });

      clearRingTimeout();

      setCallState((prev) => {
        const expectedUserId = getUserId(prev.user);

        if (!expectedUserId) {
          console.log("⚠️ Không có expectedUserId trong callState.user");
          return prev;
        }

        if (expectedUserId !== from) {
          console.log("⚠️ Bỏ qua call:accepted không đúng người", {
            expectedUserId,
            from,
          });
          return prev;
        }

        return {
          ...prev,
          open: true,
          status: "connecting",
          callId: callId || prev.callId,
        };
      });
    };

    const handleCallRejected = ({ from, callId }) => {
      console.log("❌ RECEIVED call:rejected", { from, callId });

      clearRingTimeout();

      setCallState((prev) => {
        if (!prev.isIncoming) {
          logOutgoingCallResult({
            result: "rejected",
            durationSeconds: 0,
            callIdOverride: callId || prev.callId,
            callTypeOverride: prev.callType,
            targetUserOverride: prev.user,
          });
        }

        connectedAtRef.current = null;

        return {
          open: false,
          status: "idle",
          isIncoming: false,
          callType: null,
          callId: null,
          user: null,
          offer: null,
        };
      });
    };

    const handleCallEnded = ({ from, callId, reason }) => {
      console.log("🔚 RECEIVED call:ended", { from, callId, reason });

      clearRingTimeout();

      setCallState((prev) => {
        const isIncomingMissed =
          prev.isIncoming &&
          prev.status === "ringing" &&
          reason === "missed";

        if (!prev.isIncoming && connectedAtRef.current) {
          const durationSeconds = Math.max(
            0,
            Math.floor((Date.now() - connectedAtRef.current) / 1000)
          );

          logOutgoingCallResult({
            result: "completed",
            durationSeconds,
            startedAt: new Date(connectedAtRef.current).toISOString(),
            callIdOverride: callId || prev.callId,
            callTypeOverride: prev.callType,
            targetUserOverride: prev.user,
          });
        }

        connectedAtRef.current = null;

        return {
          open: false,
          status: "idle",
          isIncoming: false,
          callType: null,
          callId: null,
          user: null,
          offer: null,
        };
      });

      if (reason === "missed") {
        setTimeout(() => {
          loadChatHistory();
        }, 150);
      }
    };

    const handleCallError = ({ message }) => {
      ///////////////////////////// Debug call errors
      console.log("CALL ERROR ALERT", message);
      console.log("⚠️ RECEIVED call:error", { message });
      resetCallState();
      alert(message || "Không thể thực hiện cuộc gọi.");
    };

    socketService.onCallAccepted(handleCallAccepted);
    socketService.onCallRejected(handleCallRejected);
    socketService.onCallEnded(handleCallEnded);
    socketService.onCallError(handleCallError);

    return () => {
      socketService.off("call:accepted", handleCallAccepted);
      socketService.off("call:rejected", handleCallRejected);
      socketService.off("call:ended", handleCallEnded);
      socketService.off("call:error", handleCallError);
    };
  }, []);

  useEffect(() => {
    if (!forcedIncomingCall) return;

    setCallState({
      open: true,
      status: "ringing",
      callType: forcedIncomingCall.callType,
      isIncoming: true,
      user: forcedIncomingCall.caller || { _id: forcedIncomingCall.from },
      callId: forcedIncomingCall.callId || null,
      offer: null,
    });

    onConsumeForcedIncomingCall?.();
  }, [forcedIncomingCall, onConsumeForcedIncomingCall]);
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

  // Thêm useEffect này vào ChatWindow (bên cạnh các useEffect khác)
  useEffect(() => {
    const onOffer = ({ from, offer }) => {
      console.log("📨 RECEIVED webrtc:offer", { from, offer });

      setCallState((prev) => {
        const currentCallUserId = getUserId(prev.user);
        if (!prev.isIncoming) return prev;
        if (!currentCallUserId) return prev;
        if (currentCallUserId !== from) return prev;

        return {
          ...prev,
          offer,
        };
      });
    };

    socketService.onWebRTCOffer(onOffer);
    return () => socketService.off("webrtc:offer", onOffer);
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
          onStartAudioCall={() => handleStartCall("audio")}
          onStartVideoCall={() => handleStartCall("video")}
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

      {callState.status === "calling" && (
        <CallingPopup callState={callState} onCancel={handleCancelCall} />
      )}

      {callState.status === "ringing" && (
        <RingingPopup
          callState={callState}
          onAccept={handleAcceptCall}
          onReject={handleRejectCall}
        />
      )}

      {(callState.status === "connecting" || callState.status === "in-call") && (
        <CallModal
          callState={callState}
          currentUser={currentUser}
          onEnd={handleCancelCall}
          onConnected={handleCallConnected}
        />
      )}
    </div>
  );
};

export default ChatWindow;