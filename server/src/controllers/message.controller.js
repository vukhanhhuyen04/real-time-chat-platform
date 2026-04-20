import mongoose from "mongoose";
import Message from "../models/Message.js";
import User from "../models/User.js";
import redisClient from "../config/redis.js";

// Lấy lịch sử chat giữa user hiện tại và 1 user khác
export async function getChatHistory(req, res) {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;

    const messages = await Message.find({
      $or: [
        { sender: currentUserId, receiver: userId },
        { sender: userId, receiver: currentUserId },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate("sender", "name email")
      .populate("receiver", "name email");

    return res.json({
      success: true,
      messages: messages.reverse(),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Lỗi khi lấy lịch sử chat",
      error: error.message,
    });
  }
}

// Gửi tin nhắn bằng HTTP (backup)
export async function sendMessage(req, res) {
  try {
    const { receiverId, content } = req.body;
    const senderId = req.user.id;
    const io = req.app.get("io");

    console.log("receiverId:", receiverId);
    console.log("req.file:", req.file);

    if (!receiverId || !content?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Thiếu người nhận hoặc nội dung",
      });
    }

    if (receiverId === senderId) {
      return res.status(400).json({
        success: false,
        message: "Không thể tự nhắn cho chính mình",
      });
    }

    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy người nhận",
      });
    }

    const sender = await User.findById(senderId).select("friends");
    if (!sender) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy người gửi",
      });
    }

    const isFriend = sender.friends.some(
      (friendId) => friendId.toString() === receiverId
    );

    if (!isFriend) {
      return res.status(403).json({
        success: false,
        message: "Bạn phải kết bạn trước khi nhắn tin",
      });
    }

    const message = await Message.create({
      sender: senderId,
      receiver: receiverId,
      content: content.trim(),
      status: "sent",
    });

    await message.populate("sender", "name email");
    await message.populate("receiver", "name email");

    await redisClient.del(`user:${senderId}:conversations`);
    await redisClient.del(`user:${receiverId}:conversations`);

    if (io) {
      io.to(`user:${receiverId}`).emit("message:receive", {
        message,
      });

      io.to(`user:${senderId}`).emit("message:sent", {
        message,
      });
    }

    return res.status(201).json({
      success: true,
      message,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Lỗi khi gửi tin nhắn",
      error: error.message,
    });
  }
}

// Đánh dấu đã đọc
export async function markAsRead(req, res) {
  try {
    const { messageIds } = req.body;
    const currentUserId = req.user.id;

    await Message.updateMany(
      {
        _id: { $in: messageIds },
        receiver: currentUserId,
        status: { $ne: "read" },
      },
      {
        $set: { status: "read" },
      }
    );

    return res.json({
      success: true,
      message: "Đã đánh dấu tin nhắn là đã đọc",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Lỗi khi cập nhật trạng thái tin nhắn",
      error: error.message,
    });
  }
}

// Lấy danh sách hội thoại
export async function getConversations(req, res) {
  try {
    const currentUserId = req.user.id;
    const cacheKey = `user:${currentUserId}:conversations`;

    const cached = await redisClient.get(cacheKey);

    if (cached) {
      console.log("GET CONVERSATIONS FROM REDIS", {
        userId: currentUserId,
        cacheKey,
      });
      return res.json({
        success: true,
        conversations: JSON.parse(cached),
      });
    }

    console.log("GET CONVERSATIONS FROM MONGODB", {
      userId: currentUserId,
      cacheKey,
    });

    const currentUserObjectId = new mongoose.Types.ObjectId(currentUserId);

    const conversations = await Message.aggregate([
      {
        $match: {
          $or: [
            { sender: currentUserObjectId },
            { receiver: currentUserObjectId },
          ],
        },
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: {
            $cond: [
              { $eq: ["$sender", currentUserObjectId] },
              "$receiver",
              "$sender",
            ],
          },
          lastMessage: { $first: "$$ROOT" },
          unreadCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$receiver", currentUserObjectId] },
                    { $ne: ["$status", "read"] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      {
        $project: {
          _id: 1,
          unreadCount: 1,
          lastMessage: 1,
          user: {
            _id: "$user._id",
            name: "$user.name",
            email: "$user.email",
          },
        },
      },
      { $sort: { "lastMessage.createdAt": -1 } },
    ]);

    await redisClient.setEx(cacheKey, 30, JSON.stringify(conversations));

    return res.json({
      success: true,
      conversations,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Lỗi khi lấy danh sách hội thoại",
      error: error.message,
    });
  }
}

//gửi file
export async function sendFileMessage(req, res) {
  try {
    const { receiverId } = req.body;
    const senderId = req.user.id;
    const io = req.app.get("io");

    if (!receiverId) {
      return res.status(400).json({
        success: false,
        message: "Thiếu người nhận",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Không có file được gửi lên",
      });
    }

    if (receiverId === senderId) {
      return res.status(400).json({
        success: false,
        message: "Không thể tự gửi file cho chính mình",
      });
    }

    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy người nhận",
      });
    }

    const sender = await User.findById(senderId).select("friends");
    if (!sender) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy người gửi",
      });
    }

    const isFriend = sender.friends.some(
      (friendId) => friendId.toString() === receiverId
    );

    if (!isFriend) {
      return res.status(403).json({
        success: false,
        message: "Bạn phải kết bạn trước khi gửi file",
      });
    }

    const message = await Message.create({
      sender: senderId,
      receiver: receiverId,
      content: req.file.originalname,
      messageType: "file",
      fileName: req.file.originalname,
      fileType: req.file.mimetype,
      fileUrl: `/uploads/${req.file.filename}`,
      status: "sent",
    });

    await message.populate("sender", "name email");
    await message.populate("receiver", "name email");

    await redisClient.del(`user:${senderId}:conversations`);
    await redisClient.del(`user:${receiverId}:conversations`);

    if (io) {
      io.to(`user:${receiverId}`).emit("message:receive", {
        message,
      });

      io.to(`user:${senderId}`).emit("message:sent", {
        message,
      });
    }

    return res.status(201).json({
      success: true,
      data: message,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Lỗi gửi file",
      error: error.message,
    });
  }
}