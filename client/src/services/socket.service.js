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

  off(eventName) {
    this.socket?.off(eventName);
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
}
export default new SocketService();