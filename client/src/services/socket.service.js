import { io } from "socket.io-client";

class SocketService {
  connect(token) {
    this.socket = io('http://localhost:3000', {
      auth: { token }
    });
  }
  
  sendMessage(receiverId, content) {
    this.socket.emit('message:send', {
      receiverId,
      content
    });
  }
  
  onMessageReceive(callback) {
    this.socket.on('message:receive', callback);
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
    }
  }
}

export default new SocketService();
