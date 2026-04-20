import mongoose from "mongoose";
import User from "../models/User.js";
import FriendRequest from "../models/FriendRequest.js";
import redisClient from "../config/redis.js";

// Tìm kiếm user theo tên hoặc email
export const searchUsers = async (req, res) => {
  try {
    const userId = req.user.id;
    const keyword = req.query.keyword?.trim();

    if (!keyword) {
      return res.status(400).json({
        message: "Vui lòng nhập từ khóa tìm kiếm",
      });
    }

    const currentUser = await User.findById(userId);

    const users = await User.find({
      _id: { $ne: userId },
      $or: [
        { name: { $regex: keyword, $options: "i" } },
        { email: { $regex: keyword, $options: "i" } },
      ],
    }).select("_id name email friends");

    const requests = await FriendRequest.find({
      $or: [{ sender: userId }, { receiver: userId }],
    });

    const result = users.map((u) => {
      let relation = "none";
      let requestId = null;

      const isFriend = currentUser.friends?.some(
        (friendId) => friendId.toString() === u._id.toString()
      );

      if (isFriend) {
        relation = "friend";
      } else {
        const sentReq = requests.find(
          (r) =>
            r.sender.toString() === userId &&
            r.receiver.toString() === u._id.toString() &&
            r.status === "pending"
        );

        const receivedReq = requests.find(
          (r) =>
            r.sender.toString() === u._id.toString() &&
            r.receiver.toString() === userId &&
            r.status === "pending"
        );

        if (sentReq) {
          relation = "sent";
          requestId = sentReq._id;
        }

        if (receivedReq) {
          relation = "received";
          requestId = receivedReq._id;
        }
      }

      return {
        _id: u._id,
        name: u.name,
        email: u.email,
        relation,
        requestId,
      };
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Gửi lời mời kết bạn
export const sendFriendRequest = async (req, res) => {
  try {
    const senderId = req.user.id;
    const { receiverId } = req.params;

    if (senderId === receiverId) {
      return res.status(400).json({
        message: "Không thể tự kết bạn với chính mình",
      });
    }

    const sender = await User.findById(senderId);
    const receiver = await User.findById(receiverId);

    if (!receiver) {
      return res.status(404).json({
        message: "Không tìm thấy người dùng",
      });
    }

    const alreadyFriend = sender.friends?.some(
      (id) => id.toString() === receiverId
    );

    if (alreadyFriend) {
      return res.status(400).json({
        message: "Hai người đã là bạn bè",
      });
    }

    const existingRequest = await FriendRequest.findOne({
      $or: [
        { sender: senderId, receiver: receiverId },
        { sender: receiverId, receiver: senderId },
      ],
      status: "pending",
    });

    if (existingRequest) {
      return res.status(400).json({
        message: "Lời mời kết bạn đã tồn tại",
      });
    }

    const request = await FriendRequest.create({
      sender: senderId,
      receiver: receiverId,
      status: "pending",
    });

    res.status(201).json({
      message: "Gửi lời mời kết bạn thành công",
      request,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Lấy danh sách lời mời mình nhận được
export const getReceivedRequests = async (req, res) => {
  try {
    const userId = req.user.id;

    const requests = await FriendRequest.find({
      receiver: userId,
      status: "pending",
    }).populate("sender", "_id name email");

    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Chấp nhận lời mời kết bạn, mới sửa sử dụng db mới
export const acceptFriendRequest = async (req, res) => {
  try {
    const userId = req.user.id;
    const { requestId } = req.params;

    const request = await FriendRequest.findById(requestId);

    if (!request) {
      return res.status(404).json({ message: "Không tìm thấy lời mời" });
    }

    if (request.receiver.toString() !== userId) {
      return res.status(403).json({ message: "Bạn không có quyền thao tác" });
    }

    if (request.status !== "pending") {
      return res.status(400).json({ message: "Lời mời này đã được xử lý" });
    }

    await User.findByIdAndUpdate(
      request.sender,
      { $addToSet: { friends: request.receiver } }
    );

    await User.findByIdAndUpdate(
      request.receiver,
      { $addToSet: { friends: request.sender } }
    );

    await redisClient.del(`user:${request.sender.toString()}:friends`);
    await redisClient.del(`user:${request.receiver.toString()}:friends`);

    request.status = "accepted";
    await request.save();

    res.json({ message: "Chấp nhận kết bạn thành công" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getFriends = async (req, res) => {
  try {
    const userId = req.user.id;
    const cacheKey = `user:${userId}:friends`;

    const cached = await redisClient.get(cacheKey);

    if (cached) {
      console.log("GET FRIENDS FROM REDIS", { userId, cacheKey });
      return res.json(JSON.parse(cached));
    }

    console.log("GET FRIENDS FROM MONGODB", { userId, cacheKey });

    const user = await User.findById(userId).populate(
      "friends",
      "_id name email"
    );

    const friends = user?.friends || [];

    await redisClient.setEx(cacheKey, 60, JSON.stringify(friends));

    return res.json(friends);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Từ chối lời mời kết bạn (Xóa bản ghi lời mời)
export const rejectFriendRequest = async (req, res) => {
  try {
    const userId = req.user.id; 
    const { requestId } = req.params;

    const deletedRequest = await FriendRequest.findOneAndDelete({
      _id: requestId,
      receiver: userId,
      status: "pending"
    });

    if (!deletedRequest) {
      return res.status(404).json({ message: "Không tìm thấy lời mời hoặc bạn không có quyền" });
    }

    res.status(200).json({ message: "Đã từ chối lời mời" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

//Lấy danh sách đã gửi nhưng chưa được chấp nhận 
export const getSentRequests = async (req, res) => {
  try {
    const userId = req.user.id;

    const requests = await FriendRequest.find({
      sender: userId,
      status: "pending",
    }).populate("receiver", "_id name email");

    res.json(requests);
  }catch(error){
    res.status(500).json({message: error.message});
  }
};