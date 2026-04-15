import Group from "../models/Group.js";
import GroupMessage from "../models/GroupMessage.js";

export async function createGroup(req, res) {
  try {
    const { name, memberIds = [] } = req.body;
    const currentUserId = req.user.id;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Tên nhóm không được để trống",
      });
    }

    const uniqueMembers = [...new Set([currentUserId, ...memberIds])];

    if (uniqueMembers.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Nhóm phải có ít nhất 2 thành viên",
      });
    }

    const group = await Group.create({
      name: name.trim(),
      owner: currentUserId,
      members: uniqueMembers,
    });

    const populatedGroup = await Group.findById(group._id)
      .populate("owner", "name email")
      .populate("members", "name email");

        const io = req.app.get("io");

        const allMemberIds = populatedGroup.members.map((member) =>
        String(member._id || member)
        );

        allMemberIds.forEach((memberId) => {
        io.to(`user:${memberId}`).emit("group:created", {
            group: populatedGroup,
        });
        });

    return res.status(201).json({
      success: true,
      message: "Tạo nhóm thành công",
      group: populatedGroup,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Lỗi khi tạo nhóm",
      error: error.message,
    });
  }
}

export async function getMyGroups(req, res) {
  try {
    const currentUserId = req.user.id;

    const groups = await Group.find({
      members: currentUserId,
      isDeleted: false,
    })
      .populate("owner", "name email")
      .populate("members", "name email")
      .populate({
        path: "lastMessage",
        populate: {
          path: "sender",
          select: "name email",
        },
      })
      .sort({ updatedAt: -1 });

    return res.json({
      success: true,
      groups,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Lỗi khi lấy danh sách nhóm",
      error: error.message,
    });
  }
}

export async function getGroupMessages(req, res) {
  try {
    const { groupId } = req.params;
    const currentUserId = req.user.id;

    const group = await Group.findOne({
      _id: groupId,
      isDeleted: false,
    });

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhóm",
      });
    }

    const isMember = group.members.some(
      (memberId) => memberId.toString() === currentUserId
    );

    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: "Bạn không phải thành viên của nhóm",
      });
    }

    const messages = await GroupMessage.find({ group: groupId })
      .sort({ createdAt: 1 })
      .populate("sender", "name email")
      .limit(200);

    return res.json({
      success: true,
      messages,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Lỗi khi lấy tin nhắn nhóm",
      error: error.message,
    });
  }
}

export async function sendGroupMessage(req, res) {
  try {
    const { groupId } = req.params;
    const { content } = req.body;
    const currentUserId = req.user.id;

    const group = await Group.findOne({
      _id: groupId,
      isDeleted: false,
    });

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhóm",
      });
    }

    const isMember = group.members.some(
      (memberId) => memberId.toString() === currentUserId
    );

    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: "Bạn không phải thành viên của nhóm",
      });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Tin nhắn không được để trống",
      });
    }

    const message = await GroupMessage.create({
      group: groupId,
      sender: currentUserId,
      content: content.trim(),
    });

    group.lastMessage = message._id;
    await group.save();

    const populatedMessage = await GroupMessage.findById(message._id)
      .populate("sender", "name email");

    return res.status(201).json({
      success: true,
      message: populatedMessage,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Lỗi khi gửi tin nhắn nhóm",
      error: error.message,
    });
  }
}

export async function sendGroupFileMessage(req, res) {
  try {
    const { groupId } = req.params;
    const currentUserId = req.user.id;

    const group = await Group.findOne({
      _id: groupId,
      isDeleted: false,
    });

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhóm",
      });
    }

    const isMember = group.members.some(
      (memberId) => memberId.toString() === currentUserId
    );

    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: "Bạn không phải thành viên của nhóm",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Không có file được gửi lên",
      });
    }

    const message = await GroupMessage.create({
      group: groupId,
      sender: currentUserId,
      content: req.file.originalname,
      messageType: "file",
      fileName: req.file.originalname,
      fileType: req.file.mimetype,
      fileUrl: `/uploads/${req.file.filename}`,
      status: "sent",
    });

    group.lastMessage = message._id;
    await group.save();

    const populatedMessage = await GroupMessage.findById(message._id)
      .populate("sender", "name email");

    return res.status(201).json({
      success: true,
      message: populatedMessage,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Lỗi khi gửi file nhóm",
      error: error.message,
    });
  }
}

export async function addMembersToGroup(req, res) {
  try {
    const { groupId } = req.params;
    const { memberIds = [] } = req.body;
    const currentUserId = req.user.id;

    const group = await Group.findOne({ _id: groupId, isDeleted: false });

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhóm",
      });
    }

    const currentMembers = group.members.map((id) => id.toString());
    const newMembers = memberIds.filter((id) => !currentMembers.includes(id));

    group.members.push(...newMembers);
    await group.save();

    const updatedGroup = await Group.findById(groupId)
      .populate("owner", "name email")
      .populate("members", "name email");

    // Notify tất cả thành viên trong nhóm cập nhật UI
    try {
    const { default: setupSocket } = await import("../socket.js");
    // Dùng HTTP approach thay vì socket trong controller
    } catch(e) {}

    return res.json({
      success: true,
      message: "Thêm thành viên thành công",
      group: updatedGroup,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Lỗi khi thêm thành viên",
      error: error.message,
    });
  }
}

export async function removeMemberFromGroup(req, res) {
  try {
    const { groupId } = req.params;
    const { memberId } = req.body;
    const currentUserId = req.user.id;

    const group = await Group.findOne({ _id: groupId, isDeleted: false });

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhóm",
      });
    }

    // Chỉ trưởng nhóm mới được xóa thành viên
    if (group.owner.toString() !== currentUserId) {
      return res.status(403).json({
        success: false,
        message: "Chỉ trưởng nhóm mới được xóa thành viên",
      });
    }

    // Không cho xóa trưởng nhóm
    if (memberId === group.owner.toString()) {
      return res.status(400).json({
        success: false,
        message: "Không thể xóa trưởng nhóm",
      });
    }

    // Kiểm tra người bị xóa có thuộc nhóm không
    const isTargetMember = group.members.some(
      (id) => id.toString() === memberId
    );

    if (!isTargetMember) {
      return res.status(400).json({
        success: false,
        message: "Người này không thuộc nhóm",
      });
    }

    // Xóa thành viên
    group.members = group.members.filter(
      (id) => id.toString() !== memberId
    );

    const io = req.app.get("io");

    // Nếu chỉ còn 1 thành viên thì tự động giải tán nhóm
    if (group.members.length === 1) {
      const remainingUserId = group.members[0].toString();

      group.isDeleted = true;
      await group.save();

      io.to(`user:${memberId}`).emit("group:removed", {
        groupId: group._id,
      });

      io.to(`user:${remainingUserId}`).emit("group:dissolved", {
        groupId: group._id,
      });

      return res.json({
        success: true,
        message: "Đã xóa thành viên. Nhóm chỉ còn 1 người nên đã tự động giải tán",
        autoDissolved: true,
        groupId: group._id,
      });
    }

    await group.save();

    const updatedGroup = await Group.findById(groupId)
      .populate("owner", "name email")
      .populate("members", "name email");

    io.to(`user:${memberId}`).emit("group:removed", {
      groupId: group._id,
    });

    io.to(`group:${group._id}`).emit("group:updated", {
      groupId: group._id,
    });

    return res.json({
      success: true,
      message: "Xóa thành viên thành công",
      group: updatedGroup,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Lỗi khi xóa thành viên",
      error: error.message,
    });
  }
}

export async function leaveGroup(req, res) {
  try {
    const { groupId } = req.params;
    const currentUserId = req.user.id;

    const group = await Group.findOne({ _id: groupId, isDeleted: false });

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhóm",
      });
    }

    // Trưởng nhóm vẫn giữ rule cũ: chưa cho rời
    if (group.owner.toString() === currentUserId) {
      return res.status(400).json({
        success: false,
        message: "Trưởng nhóm không thể rời nhóm, hãy giải tán nhóm",
      });
    }

    const isMember = group.members.some(
      (id) => id.toString() === currentUserId
    );

    if (!isMember) {
      return res.status(400).json({
        success: false,
        message: "Bạn không thuộc nhóm này",
      });
    }

    group.members = group.members.filter(
      (id) => id.toString() !== currentUserId
    );

    const io = req.app.get("io");

    // Nếu chỉ còn 1 thành viên thì tự động giải tán nhóm
    if (group.members.length === 1) {
      const remainingUserId = group.members[0].toString();

      group.isDeleted = true;
      await group.save();

      io.to(`user:${currentUserId}`).emit("group:removed", {
        groupId: group._id,
      });

      io.to(`user:${remainingUserId}`).emit("group:dissolved", {
        groupId: group._id,
      });

      return res.json({
        success: true,
        message: "Rời nhóm thành công. Nhóm chỉ còn 1 người nên đã tự động giải tán",
        autoDissolved: true,
        groupId: group._id,
      });
    }

    await group.save();

    io.to(`user:${currentUserId}`).emit("group:removed", {
      groupId: group._id,
    });

    io.to(`group:${group._id}`).emit("group:updated", {
      groupId: group._id,
    });

    return res.json({
      success: true,
      message: "Rời nhóm thành công",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Lỗi khi rời nhóm",
      error: error.message,
    });
  }
}

export async function dissolveGroup(req, res) {
  try {
    const { groupId } = req.params;
    const currentUserId = req.user.id;

    const group = await Group.findOne({ _id: groupId, isDeleted: false });

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhóm",
      });
    }

    if (group.owner.toString() !== currentUserId) {
      return res.status(403).json({
        success: false,
        message: "Chỉ trưởng nhóm mới được giải tán nhóm",
      });
    }

    group.isDeleted = true;
    await group.save();

    return res.json({
      success: true,
      message: "Giải tán nhóm thành công",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Lỗi khi giải tán nhóm",
      error: error.message,
    });
  }
}

export async function getGroupDetail(req, res) {
  try {
    const { groupId } = req.params;
    const group = await Group.findOne({ _id: groupId, isDeleted: false })
      .populate("members", "name email")
      .populate("owner", "name email");

    if (!group) {
      return res.status(404).json({ success: false, message: "Không tìm thấy nhóm" });
    }

    return res.json({ success: true, group });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}