import { io } from "socket.io-client";

class SocketService {
  socket = null;

  connect(token) {
    if (this.socket?.connected) return;

    this.socket = io("http://172.16.99.198:3000", {
      auth: { token },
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
}

export default new SocketService();