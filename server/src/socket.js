const socketIO = require('socket.io');
const jwt = require('jsonwebtoken');
const Message = require('./models/Message');

//lưu trữ user online
const onlineUsers = new Map();

function setupSocket(server) {
  // Setup Socket.IO với CORS
  const io = socketIO(server, {
    cors: {
      origin: "http://localhost:5173", // URL của client
      methods: ["GET", "POST"],
      credentials: true
    }
  });

  // Socket.IO Authentication Middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    
    if (!token) {
      return next(new Error('Authentication error'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
      socket.userId = decoded.id;  // Gắn userId vào socket
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  //  Socket.IO Connection Handler
  io.on('connection', (socket) => {
    console.log(`✅ User connected: ${socket.userId}`);
    
    // Lưu user online
    onlineUsers.set(socket.userId, socket.id);
    
    // Broadcast user online status
    io.emit('user:online', { userId: socket.userId });

    //  Handle gửi tin nhắn
    socket.on('message:send', async (data) => {
      try {
        const { receiverId, content } = data;
        
        if (!content || !content.trim()) {
          return socket.emit('message:error', {
            error: 'Nội dung tin nhắn không được để trống'
          });
        }
        
        // a. Lưu tin nhắn vào database
        const message = new Message({
          sender: socket.userId,
          receiver: receiverId,
          content: content.trim(),
          status: 'sent'
        });
        
        await message.save();
        await message.populate('sender', 'username email');

        // b. Gửi cho người nhận (nếu online)
        const receiverSocketId = onlineUsers.get(receiverId);
        if (receiverSocketId) {
          message.status = 'delivered';
          await message.save();
          
          io.to(receiverSocketId).emit('message:receive', {
            message: message
          });
        }

        // c. Gửi confirmation cho người gửi
        socket.emit('message:sent', {
          message: message
        });

      } catch (error) {
        console.error('Error sending message:', error);
        socket.emit('message:error', {
          error: error.message
        });
      }
    });

    // Handle typing indicator
    socket.on('typing:start', (data) => {
      const { receiverId } = data;
      const receiverSocketId = onlineUsers.get(receiverId);
      
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('typing:show', {
          userId: socket.userId
        });
      }
    });

    socket.on('typing:stop', (data) => {
      const { receiverId } = data;
      const receiverSocketId = onlineUsers.get(receiverId);
      
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('typing:hide', {
          userId: socket.userId
        });
      }
    });

    // Handle message read
    socket.on('message:read', async (data) => {
      try {
        const { messageIds, senderId } = data;
        
        await Message.updateMany(
          {
            _id: { $in: messageIds },
            receiver: socket.userId
          },
          {
            $set: { status: 'read' }
          }
        );

        // Thông báo cho người gửi
        const senderSocketId = onlineUsers.get(senderId);
        if (senderSocketId) {
          io.to(senderSocketId).emit('message:read:confirmed', {
            messageIds,
            readBy: socket.userId
          });
        }

      } catch (error) {
        console.error('Error marking messages as read:', error);
      }
    });

    // 6️⃣ Handle disconnect
    socket.on('disconnect', () => {
      console.log(`❌ User disconnected: ${socket.userId}`);
      onlineUsers.delete(socket.userId);
      
      // Broadcast user offline status
      io.emit('user:offline', { userId: socket.userId });
    });
  });

  return io;
}

module.exports = setupSocket;