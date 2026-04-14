import express from "express";
import upload from "../middlewares/upload.middleware.js";
import {
  createGroup,
  getMyGroups,
  getGroupMessages,
  sendGroupMessage,
  sendGroupFileMessage,
  addMembersToGroup,
  removeMemberFromGroup,
  leaveGroup,
  dissolveGroup,
  getGroupDetail,
} from "../controllers/group.controller.js";
import { requireAuth } from "../middlewares/auth.js";

const router = express.Router();

router.post("/", requireAuth, createGroup);
router.get("/", requireAuth, getMyGroups);
router.get("/:groupId/messages", requireAuth, getGroupMessages);
router.post("/:groupId/messages", requireAuth, sendGroupMessage);
router.post("/:groupId/messages/file", requireAuth, upload.single("file"), sendGroupFileMessage);
router.put("/:groupId/add-members", requireAuth, addMembersToGroup);
router.put("/:groupId/remove-member", requireAuth, removeMemberFromGroup);
router.put("/:groupId/leave", requireAuth, leaveGroup);
router.delete("/:groupId", requireAuth, dissolveGroup);
router.get("/:groupId", requireAuth, getGroupDetail);

export default router;