import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import Message from "./models/Message.js";
import Group from "./models/Group.js";
import GroupMessage from "./models/GroupMessage.js";

const onlineUsers = new Map();

//tính giờ cuộc gọi để hiển thị
const formatDurationText = (seconds = 0) => {
  const total = Math.max(0, Number(seconds) || 0);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;

  if (h > 0) return `${h} giờ ${m} phút ${s} giây`;
  if (m > 0) return `${m} phút ${s} giây`;
  return `${s} giây`;
};

const buildCallContent = ({ callType, result, durationSeconds = 0 }) => {
  const label = callType === "video" ? "Cuộc gọi video" : "Cuộc gọi thoại";

  switch (result) {
    case "missed":
      return "Cuộc gọi nhỡ";
    case "cancelled":
      return "Bạn đã huỷ";
    case "rejected":
      return "Người nhận đã từ chối";
    case "completed":
      return `${label} đi • ${formatDurationText(durationSeconds)}`;
    default:
      return label;
  }
};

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
      socket.userName =
        decoded.name ||
        decoded.userName ||
        decoded.email ||
        "Người dùng";

      next();
    } catch (error) {
      next(new Error("Authentication error"));
    }
  });

  io.on("connection", (socket) => {
    console.log("User connected:", socket.userId);

    onlineUsers.set(socket.userId, socket.id);
    //thêm
    console.log("ONLINE USERS MAP", Array.from(onlineUsers.entries()));
    console.log("SOCKET CONNECTED", {
      userId: socket.userId,
      socketId: socket.id,
      onlineUsers: Array.from(onlineUsers.entries()),
    });

    socket.join(`user:${socket.userId}`);
    console.log(`User ${socket.userId} joined room user:${socket.userId}`); 


    socket.emit("users:online:list", {
      userIds: Array.from(onlineUsers.keys()),
    });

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

    socket.on("call:invite", ({ to, callType }) => {
      const from = socket.userId;

      console.log("📤 SERVER call:invite RECEIVED", {
        from,
        to,
        callType,
        socketId: socket.id,
        onlineUsers: Array.from(onlineUsers.entries()),
      });

      if (!to) {
        socket.emit("call:error", { message: "Thiếu người nhận cuộc gọi." });
        return;
      }

      const isOnline = onlineUsers.has(to);

      if (!isOnline) {
        console.log("❌ CALLEE OFFLINE", { to });
        socket.emit("call:error", { message: "Người dùng hiện không online." });
        return;
      }

      const callId = `${from}_${to}_${Date.now()}`;

      io.to(`user:${to}`).emit("call:incoming", {
        from,
        callType,
        callId,
        caller: {
          _id: socket.userId,
          name: socket.userName,
        },
      });

      socket.emit("call:outgoing", {
        to,
        callType,
        callId,
      });

      console.log("✅ SERVER emitted call:incoming", {
        to,
        room: `user:${to}`,
        callId,
      });
    });

    socket.on("call:accept", ({ to, callId }) => {
      const roomName = `user:${to}`;
      const roomSockets = io.sockets.adapter.rooms.get(roomName);

      console.log("✅ SERVER call:accept", {
        from: socket.userId,
        to,
        callId,
        roomName,
        roomSockets: roomSockets ? Array.from(roomSockets) : [],
      });

      io.to(roomName).emit("call:accepted", {
        from: socket.userId,
        callId: callId || null,
      });

      console.log("📤 SERVER emitted call:accepted", {
        to,
        roomName,
        deliveredToSockets: roomSockets ? Array.from(roomSockets) : [],
      });
    });

    socket.on("call:reject", ({ to, callId }) => {
      console.log("❌ SERVER call:reject", {
        from: socket.userId,
        to,
        callId,
      });

      io.to(`user:${to}`).emit("call:rejected", {
        from: socket.userId,
        callId: callId || null,
      });
    });

    socket.on("call:end", ({ to, callId, reason = "ended" }) => {
      console.log("🔚 SERVER call:end", {
        from: socket.userId,
        to,
        callId,
        reason,
      });

      io.to(`user:${to}`).emit("call:ended", {
        from: socket.userId,
        callId: callId || null,
        reason,
      });
    });

    socket.on("call:log", async (payload) => {
      try {
        const {
          callerId,
          calleeId,
          callId,
          callType,
          result,
          durationSeconds = 0,
          startedAt = null,
          endedAt = null,
        } = payload || {};

        if (!callerId || !calleeId || !callId || !callType || !result) {
          return socket.emit("message:error", {
            error: "Thiếu dữ liệu call log",
          });
        }

        const existed = await Message.findOne({
          messageType: "call",
          "callMeta.callId": callId,
        });

        if (existed) return;

        const message = await Message.create({
          sender: callerId,
          receiver: calleeId,
          content: buildCallContent({ callType, result, durationSeconds }),
          messageType: "call",
          callMeta: {
            callId,
            callType,
            result,
            durationSeconds,
            startedAt: startedAt ? new Date(startedAt) : null,
            endedAt: endedAt ? new Date(endedAt) : new Date(),
          },
          status: onlineUsers.has(calleeId) ? "delivered" : "sent",
        });

        await message.populate("sender", "name email");
        await message.populate("receiver", "name email");

        io.to(`user:${callerId}`).emit("message:sent", { message });
        io.to(`user:${calleeId}`).emit("message:receive", { message });
      } catch (error) {
        console.error("call:log error:", error.message);
        socket.emit("message:error", { error: error.message });
      }
    });

    socket.on("webrtc:offer", ({ to, offer }) => {
      console.log("📨 SERVER webrtc:offer", {
        from: socket.userId,
        to,
        hasOffer: !!offer,
      });

      io.to(`user:${to}`).emit("webrtc:offer", {
        from: socket.userId,
        offer,
      });
    });

    socket.on("webrtc:answer", ({ to, answer }) => {
      console.log("📨 SERVER webrtc:answer", {
        from: socket.userId,
        to,
        hasAnswer: !!answer,
      });

      io.to(`user:${to}`).emit("webrtc:answer", {
        from: socket.userId,
        answer,
      });
    });

    socket.on("webrtc:ice-candidate", ({ to, candidate }) => {
      console.log("🧊 SERVER webrtc:ice-candidate", {
        from: socket.userId,
        to,
        hasCandidate: !!candidate,
      });

      io.to(`user:${to}`).emit("webrtc:ice-candidate", {
        from: socket.userId,
        candidate,
      });
    });

    // Thông báo khi có thành viên rời/bị xoá/nhóm giải tán
    socket.on("group:member:removed", async ({ groupId, removedUserId }) => {
      // Notify người bị xoá
      const removedSocketId = onlineUsers.get(removedUserId);
      if (removedSocketId) {
        io.to(removedSocketId).emit("group:removed", { groupId });
      }
      // Notify cả nhóm để cập nhật UI
      io.to(`group:${groupId}`).emit("group:updated", { groupId });
    });

    socket.on("group:dissolved", async ({ groupId }) => {
      io.to(`group:${groupId}`).emit("group:dissolved", { groupId });
    });

    // ===== GROUP CHAT: tham gia room nhóm =====
    socket.on("group:join", async ({ groupId }) => {
      try {
        if (!groupId) return;

        const group = await Group.findOne({
          _id: groupId,
          isDeleted: false,
        });

        if (!group) return;

        const isMember = group.members.some(
          (memberId) => memberId.toString() === socket.userId
        );

        if (!isMember) return;

        socket.join(`group:${groupId}`);
        console.log(`User ${socket.userId} joined group:${groupId}`);
      } catch (error) {
        console.error("group:join error:", error.message);
      }
    });

    // ===== GROUP CHAT: gửi tin nhắn nhóm realtime =====
    socket.on("group:message:send", async ({ groupId, content }) => {
      try {
        if (!groupId || !content?.trim()) {
          return socket.emit("message:error", {
            error: "Thiếu groupId hoặc nội dung",
          });
        }

        const group = await Group.findOne({
          _id: groupId,
          isDeleted: false,
        });

        if (!group) {
          return socket.emit("message:error", {
            error: "Không tìm thấy nhóm",
          });
        }

        const isMember = group.members.some(
          (memberId) => memberId.toString() === socket.userId
        );

        if (!isMember) {
          return socket.emit("message:error", {
            error: "Bạn không phải thành viên của nhóm",
          });
        }

        const message = await GroupMessage.create({
          group: groupId,
          sender: socket.userId,
          content: content.trim(),
          messageType: "text",
          status: "sent",
        });

        group.lastMessage = message._id;
        await group.save();

        const populatedMessage = await GroupMessage.findById(message._id)
          .populate("sender", "name email")
          .populate("group", "name")
          .populate("seenBy", "name");

        io.to(`group:${groupId}`).emit("group:message:receive", {
          message: populatedMessage,
        });

        socket.emit("group:message:sent", {
          message: populatedMessage,
        });
      } catch (error) {
        socket.emit("message:error", {
          error: error.message,
        });
      }
    });
    //typing for group
    socket.on("group:typing:start", async ({ groupId }) => {
      try {
        if (!groupId) return;

        const group = await Group.findOne({
          _id: groupId,
          isDeleted: false,
        });

        if (!group) return;

        const isMember = group.members.some(
          (memberId) => memberId.toString() === socket.userId
        );

        if (!isMember) return;

        socket.to(`group:${groupId}`).emit("group:typing:show", {
          groupId,
          userId: socket.userId,
          name: socket.userName || "Thành viên",
        });
      } catch (error) {
        console.error("group:typing:start error:", error.message);
      }
    });

    socket.on("group:typing:stop", async ({ groupId }) => {
      try {
        if (!groupId) return;

        const group = await Group.findOne({
          _id: groupId,
          isDeleted: false,
        });

        if (!group) return;

        const isMember = group.members.some(
          (memberId) => memberId.toString() === socket.userId
        );

        if (!isMember) return;

        socket.to(`group:${groupId}`).emit("group:typing:hide", {
          groupId,
          userId: socket.userId,
        });
      } catch (error) {
        console.error("group:typing:stop error:", error.message);
      }
    });

    socket.on("group:message:read", async ({ groupId, messageIds }) => {
      try {
        if (!groupId || !messageIds?.length) return;

        await GroupMessage.updateMany(
          { _id: { $in: messageIds }, group: groupId, sender: { $ne: socket.userId } },
          { $addToSet: { seenBy: socket.userId } }
        );

        io.to(`group:${groupId}`).emit("group:message:read:confirmed", {
          groupId,
          messageIds,
          readBy: socket.userId,
        });
      } catch (error) {
        console.error("group:message:read error:", error.message);
      }
    });

    socket.on("disconnect", () => {
      const currentSocketId = onlineUsers.get(socket.userId);

      if (currentSocketId === socket.id) {
        onlineUsers.delete(socket.userId);
        io.emit("user:offline", { userId: socket.userId });
      }

      console.log("User disconnected:", {
        userId: socket.userId,
        socketId: socket.id,
        currentMappedSocketId: currentSocketId,
      });
    });
  });

  return io;
}

export { onlineUsers };
export default setupSocket;