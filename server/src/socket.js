import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import Message from "./models/Message.js";

const onlineUsers = new Map();

function setupSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: true,
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token;

      if (!token) {
        return next(new Error("Authentication error"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.userId;

      next();
    } catch (error) {
      next(new Error("Authentication error"));
    }
  });

  io.on("connection", (socket) => {
    console.log("User connected:", socket.userId);

    onlineUsers.set(socket.userId, socket.id);

    io.emit("user:online", { userId: socket.userId });

    socket.on("message:send", async (data) => {
      try {
        const { receiverId, content } = data;

        if (!receiverId || !content?.trim()) {
          return socket.emit("message:error", {
            error: "Thiếu người nhận hoặc nội dung",
          });
        }

        const message = await Message.create({
          sender: socket.userId,
          receiver: receiverId,
          content: content.trim(),
          status: "sent",
        });

        await message.populate("sender", "name email");
        await message.populate("receiver", "name email");

        const receiverSocketId = onlineUsers.get(receiverId);

        if (receiverSocketId) {
          message.status = "delivered";
          await message.save();

          io.to(receiverSocketId).emit("message:receive", {
            message,
          });
        }

        socket.emit("message:sent", {
          message,
        });
      } catch (error) {
        socket.emit("message:error", {
          error: error.message,
        });
      }
    });

    socket.on("typing:start", ({ receiverId }) => {
      const receiverSocketId = onlineUsers.get(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("typing:show", {
          userId: socket.userId,
        });
      }
    });

    socket.on("typing:stop", ({ receiverId }) => {
      const receiverSocketId = onlineUsers.get(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("typing:hide", {
          userId: socket.userId,
        });
      }
    });

    socket.on("friend:request", ({ receiverId }) => {
        const receiverSocketId = onlineUsers.get(receiverId);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit("friend:request", {
            senderId: socket.userId,
          });
        }
    });

    socket.on("friend:rejected", ({ senderId }) => {
      const senderSocketId = onlineUsers.get(senderId);
      if (senderSocketId) {
        io.to(senderSocketId).emit("friend:rejected", {
          rejectedBy: socket.userId,
        });
      }
    });

    socket.on("friend:accepted", ({ senderId }) => {
      const senderSocketId = onlineUsers.get(senderId);
      if (senderSocketId) {
        io.to(senderSocketId).emit("friend:accepted", {
          acceptedBy: socket.userId,
        });
      }
    });

    socket.on("message:read", async ({ messageIds, senderId }) => {
      try {
        await Message.updateMany(
          {
            _id: { $in: messageIds },
            receiver: socket.userId,
          },
          { $set: { status: "read" } }
        );

        const senderSocketId = onlineUsers.get(senderId);

        if (senderSocketId) {
          io.to(senderSocketId).emit("message:read:confirmed", {
            messageIds,
            readBy: socket.userId,
          });
        }
      } catch (error) {
        console.error("Read error:", error.message);
      }
    });

    socket.on("disconnect", () => {
      onlineUsers.delete(socket.userId);
      io.emit("user:offline", { userId: socket.userId });
      console.log("User disconnected:", socket.userId);
    });
  });

  return io;
}

export default setupSocket;