import { io } from "socket.io-client";

class SocketService {
  socket = null;

  connect(token) {
    if (this.socket?.connected) return;

    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

    this.socket = io(SOCKET_URL, {
      auth: { token },
      path: "/socket.io",
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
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
    this.socket?.on("message:receive", callback);
  }

  onUserOnline(callback) {
    this.socket?.on("user:online", callback);
  }

  onUserOffline(callback) {
    this.socket?.on("user:offline", callback);
  }

  offUserOnline() {
    this.socket?.off("user:online");
  }

  offUserOffline() {
    this.socket?.off("user:offline");
  }

  onOnlineUsers(callback) {
    this.socket?.on("users:online:list", callback);
  }

  offOnlineUsers() {
    this.socket?.off("users:online:list");
  }

  onMessageSent(callback) {
    this.socket?.on("message:sent", callback);
  }

  onMessageError(callback) {
    this.socket?.on("message:error", callback);
  }

  onMessageReadConfirmed(callback) {
    this.socket?.on("message:read:confirmed", callback);
  }

  onTypingShow(callback) {
    this.socket?.on("typing:show", callback);
  }

  onTypingHide(callback) {
    this.socket?.on("typing:hide", callback);
  }

    off(eventName, callback) {
      if (!this.socket) return;
      if (callback) {
        this.socket.off(eventName, callback);
      } else {
        this.socket.off(eventName);
      }
    }



  //thêm hàm off(...) chổ này
    inviteCall(to, callType) {
      this.socket?.emit("call:invite", { to, callType });
    }

    acceptCall(to, callId) {
      this.socket?.emit("call:accept", { to, callId });
    }

    rejectCall(to, callId) {
      this.socket?.emit("call:reject", { to, callId });
    }

    endCall(to, callId) {
      this.socket?.emit("call:end", { to, callId });
    }

    onIncomingCall(callback) {
      this.socket?.off("call:incoming");
      this.socket?.on("call:incoming", callback);
    }

    onCallAccepted(callback) {
      this.socket?.off("call:accepted");
      this.socket?.on("call:accepted", callback);
    }

    onCallRejected(callback) {
      this.socket?.off("call:rejected");
      this.socket?.on("call:rejected", callback);
    }

    onCallEnded(callback) {
      this.socket?.off("call:ended");
      this.socket?.on("call:ended", callback);
    }

    onCallError(callback) {
      this.socket?.off("call:error");
      this.socket?.on("call:error", callback);
    }

  emitFriendRequest(receiverId) {
    this.socket?.emit("friend:request", { receiverId });
  }

  onFriendRequest(callback) {
    this.socket?.on("friend:request", callback);
  }

  emitFriendRequestRejected(senderId) {
    this.socket?.emit("friend:rejected", { senderId });
  }

  emitFriendRequestAccepted(senderId) {
    this.socket?.emit("friend:accepted", { senderId });
  }

  onFriendRequestRejected(callback) {
    this.socket?.on("friend:rejected", callback);
  }

  onFriendRequestAccepted(callback) {
    this.socket?.on("friend:accepted", callback);
  }

  // ===== GROUP CHAT =====
  joinGroup(groupId) {
    this.socket?.emit("group:join", { groupId });
  }

  sendGroupMessage(groupId, content) {
    this.socket?.emit("group:message:send", { groupId, content });
  }

  onGroupMessageReceive(callback) {
    this.socket?.on("group:message:receive", callback);
  }

  onGroupMessageSent(callback) {
    this.socket?.on("group:message:sent", callback);
  }

  offGroupMessageReceive() {
    this.socket?.off("group:message:receive");
  }

  offGroupMessageSent() {
    this.socket?.off("group:message:sent");
  }

  markGroupMessagesAsRead(groupId, messageIds) {
    this.socket?.emit("group:message:read", { groupId, messageIds });
  }

  onGroupMessageReadConfirmed(callback) {
    this.socket?.on("group:message:read:confirmed", callback);
  }

  offGroupMessageReadConfirmed() {
    this.socket?.off("group:message:read:confirmed");
  }

  notifyMemberRemoved(groupId, removedUserId) {
    this.socket?.emit("group:member:removed", { groupId, removedUserId });
  }

  notifyGroupDissolved(groupId) {
    this.socket?.emit("group:dissolved", { groupId });
  }

  onGroupRemoved(callback) {
    this.socket?.on("group:removed", callback);
  }

  onGroupDissolved(callback) {
    this.socket?.on("group:dissolved", callback);
  }

  onGroupUpdated(callback) {
    this.socket?.on("group:updated", callback);
  }
  
  startGroupTyping(groupId) {
    this.socket?.emit("group:typing:start", { groupId });
  }

  stopGroupTyping(groupId) {
    this.socket?.emit("group:typing:stop", { groupId });
  }

  onGroupTypingShow(callback) {
    this.socket?.on("group:typing:show", callback);
  }

  onGroupTypingHide(callback) {
    this.socket?.on("group:typing:hide", callback);
  }

  offGroupTypingShow() {
    this.socket?.off("group:typing:show");
  }

  offGroupTypingHide() {
    this.socket?.off("group:typing:hide");
  }

  onGroupCreated(callback) {
    if (!this.socket) return;
    this.socket.on("group:created", callback);
  }

  offGroupCreated() {
    if (!this.socket) return;
    this.socket.off("group:created");
  }

  sendOffer(to, offer) {
    this.socket?.emit("webrtc:offer", { to, offer });
  }

  sendAnswer(to, answer) {
    this.socket?.emit("webrtc:answer", { to, answer });
  }

  sendIceCandidate(to, candidate) {
    this.socket?.emit("webrtc:ice-candidate", { to, candidate });
  }

  onWebRTCOffer(cb) {
    this.socket?.off("webrtc:offer");
    this.socket?.on("webrtc:offer", cb);
  }
  onWebRTCAnswer(cb) {
    this.socket?.off("webrtc:answer");
    this.socket?.on("webrtc:answer", cb);
  }
  onWebRTCIceCandidate(cb) {
    this.socket?.off("webrtc:ice-candidate");
    this.socket?.on("webrtc:ice-candidate", cb);
  }
}

export default new SocketService();