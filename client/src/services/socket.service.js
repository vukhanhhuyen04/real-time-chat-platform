import { io } from "socket.io-client";

class SocketService {
  socket = null;
  listeners = new Map();

  connect(token) {
    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

    // Nếu đã có socket instance thì dùng lại
    if (this.socket) {
      this.socket.auth = { token };

      if (!this.socket.connected) {
        console.log("♻️ reconnect existing socket...");
        this.socket.connect();
      } else {
        console.log("✅ socket already connected", {
          id: this.socket.id,
          url: SOCKET_URL,
        });
      }
      return;
    }

    this.socket = io(SOCKET_URL, {
      auth: { token },
      path: "/socket.io",
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    this.socket.on("connect", () => {
      console.log("✅ SOCKET CONNECTED", {
        id: this.socket.id,
        url: SOCKET_URL,
      });

      // Mỗi lần connect/reconnect thì gắn lại tất cả listener đã đăng ký
      this.bindStoredListeners();
    });

    this.socket.on("disconnect", (reason) => {
      console.log("🔌 SOCKET DISCONNECTED", reason);
    });

    this.socket.on("connect_error", (err) => {
      console.error("❌ SOCKET CONNECT ERROR", err.message);
    });

    this.socket.onAny((event, ...args) => {
      console.log("📡 SOCKET EVENT", event, args);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  bindStoredListeners() {
    if (!this.socket) return;

    for (const [eventName, callbacks] of this.listeners.entries()) {
      callbacks.forEach((callback) => {
        this.socket.off(eventName, callback);
        this.socket.on(eventName, callback);
      });
    }
  }

  addListener(eventName, callback) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }

    this.listeners.get(eventName).add(callback);

    if (this.socket) {
      this.socket.off(eventName, callback);
      this.socket.on(eventName, callback);
    }
  }

  off(eventName, callback) {
    if (callback) {
      const eventSet = this.listeners.get(eventName);
      if (eventSet) {
        eventSet.delete(callback);
        if (eventSet.size === 0) {
          this.listeners.delete(eventName);
        }
      }

      if (this.socket) {
        this.socket.off(eventName, callback);
      }
      return;
    }

    this.listeners.delete(eventName);

    if (this.socket) {
      this.socket.off(eventName);
    }
  }

  sendMessage(receiverId, content) {
    this.socket?.emit("message:send", { receiverId, content });
  }

  markAsRead(messageIds, senderId) {
    this.socket?.emit("message:read", { messageIds, senderId });
  }

  startTyping(receiverId) {
    this.socket?.emit("typing:start", { receiverId });
  }

  stopTyping(receiverId) {
    this.socket?.emit("typing:stop", { receiverId });
  }

  onMessageReceive(callback) {
    this.addListener("message:receive", callback);
  }

  onUserOnline(callback) {
    this.addListener("user:online", callback);
  }

  onUserOffline(callback) {
    this.addListener("user:offline", callback);
  }

  offUserOnline() {
    this.off("user:online");
  }

  offUserOffline() {
    this.off("user:offline");
  }

  onOnlineUsers(callback) {
    this.addListener("users:online:list", callback);
  }

  offOnlineUsers() {
    this.off("users:online:list");
  }

  onMessageSent(callback) {
    this.addListener("message:sent", callback);
  }

  onMessageError(callback) {
    this.addListener("message:error", callback);
  }

  onMessageReadConfirmed(callback) {
    this.addListener("message:read:confirmed", callback);
  }

  onTypingShow(callback) {
    this.addListener("typing:show", callback);
  }

  onTypingHide(callback) {
    this.addListener("typing:hide", callback);
  }

  inviteCall(to, callType) {
    if (!this.socket) {
      console.error("❌ inviteCall: socket chưa sẵn sàng");
      return;
    }
    console.log("📤 emit call:invite", { to, callType });
    this.socket.emit("call:invite", { to, callType });
  }

  acceptCall(to, callId) {
    if (!this.socket) {
      console.error("❌ acceptCall: socket chưa sẵn sàng");
      return;
    }
    console.log("✅ emit call:accept", { to, callId });
    this.socket.emit("call:accept", { to, callId });
  }

  rejectCall(to, callId) {
    if (!this.socket) {
      console.error("❌ rejectCall: socket chưa sẵn sàng");
      return;
    }
    console.log("❌ emit call:reject", { to, callId });
    this.socket.emit("call:reject", { to, callId });
  }

  endCall(to, callId, reason = "ended") {
    if (!this.socket) {
      console.error("❌ endCall: socket chưa sẵn sàng");
      return;
    }

    console.log("🔚 emit call:end", { to, callId, reason });
    this.socket.emit("call:end", { to, callId, reason });
  }

  onIncomingCall(callback) {
    this.addListener("call:incoming", callback);
  }

  onCallAccepted(callback) {
    this.addListener("call:accepted", callback);
  }

  onCallRejected(callback) {
    this.addListener("call:rejected", callback);
  }

  onCallEnded(callback) {
    this.addListener("call:ended", callback);
  }

  onCallError(callback) {
    this.addListener("call:error", callback);
  }

  onCallOutgoing(callback) {
    this.addListener("call:outgoing", callback);
  }

  logCall(payload) {
    this.socket?.emit("call:log", payload);
  }

  emitFriendRequest(receiverId) {
    this.socket?.emit("friend:request", { receiverId });
  }

  onFriendRequest(callback) {
    this.addListener("friend:request", callback);
  }

  emitFriendRequestRejected(senderId) {
    this.socket?.emit("friend:rejected", { senderId });
  }

  emitFriendRequestAccepted(senderId) {
    this.socket?.emit("friend:accepted", { senderId });
  }

  onFriendRequestRejected(callback) {
    this.addListener("friend:rejected", callback);
  }

  onFriendRequestAccepted(callback) {
    this.addListener("friend:accepted", callback);
  }

  joinGroup(groupId) {
    this.socket?.emit("group:join", { groupId });
  }

  sendGroupMessage(groupId, content) {
    this.socket?.emit("group:message:send", { groupId, content });
  }

  onGroupMessageReceive(callback) {
    this.addListener("group:message:receive", callback);
  }

  onGroupMessageSent(callback) {
    this.addListener("group:message:sent", callback);
  }

  offGroupMessageReceive() {
    this.off("group:message:receive");
  }

  offGroupMessageSent() {
    this.off("group:message:sent");
  }

  markGroupMessagesAsRead(groupId, messageIds) {
    this.socket?.emit("group:message:read", { groupId, messageIds });
  }

  onGroupMessageReadConfirmed(callback) {
    this.addListener("group:message:read:confirmed", callback);
  }

  offGroupMessageReadConfirmed() {
    this.off("group:message:read:confirmed");
  }

  notifyMemberRemoved(groupId, removedUserId) {
    this.socket?.emit("group:member:removed", { groupId, removedUserId });
  }

  notifyGroupDissolved(groupId) {
    this.socket?.emit("group:dissolved", { groupId });
  }

  onGroupRemoved(callback) {
    this.addListener("group:removed", callback);
  }

  onGroupDissolved(callback) {
    this.addListener("group:dissolved", callback);
  }

  onGroupUpdated(callback) {
    this.addListener("group:updated", callback);
  }

  startGroupTyping(groupId) {
    this.socket?.emit("group:typing:start", { groupId });
  }

  stopGroupTyping(groupId) {
    this.socket?.emit("group:typing:stop", { groupId });
  }

  onGroupTypingShow(callback) {
    this.addListener("group:typing:show", callback);
  }

  onGroupTypingHide(callback) {
    this.addListener("group:typing:hide", callback);
  }

  offGroupTypingShow() {
    this.off("group:typing:show");
  }

  offGroupTypingHide() {
    this.off("group:typing:hide");
  }

  onGroupCreated(callback) {
    this.addListener("group:created", callback);
  }

  offGroupCreated() {
    this.off("group:created");
  }

  sendOffer(to, offer) {
    if (!this.socket) {
      console.error("❌ sendOffer: socket chưa sẵn sàng");
      return;
    }
    console.log("📤 emit webrtc:offer", { to, hasOffer: !!offer });
    this.socket.emit("webrtc:offer", { to, offer });
  }

  sendAnswer(to, answer) {
    if (!this.socket) {
      console.error("❌ sendAnswer: socket chưa sẵn sàng");
      return;
    }
    console.log("📤 emit webrtc:answer", { to, hasAnswer: !!answer });
    this.socket.emit("webrtc:answer", { to, answer });
  }

  sendIceCandidate(to, candidate) {
    if (!this.socket) {
      console.error("❌ sendIceCandidate: socket chưa sẵn sàng");
      return;
    }
    console.log("🧊 emit webrtc:ice-candidate", { to, hasCandidate: !!candidate });
    this.socket.emit("webrtc:ice-candidate", { to, candidate });
  }

  onWebRTCOffer(callback) {
    this.addListener("webrtc:offer", callback);
  }

  onWebRTCAnswer(callback) {
    this.addListener("webrtc:answer", callback);
  }

  onWebRTCIceCandidate(callback) {
    this.addListener("webrtc:ice-candidate", callback);
  }
}

export default new SocketService();