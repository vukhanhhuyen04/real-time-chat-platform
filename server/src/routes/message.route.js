import express from "express";
import upload from "../middlewares/upload.middleware.js";
import { sendFileMessage } from "../controllers/message.controller.js";
import {
  getChatHistory,
  sendMessage,
  markAsRead,
  getConversations,
} from "../controllers/message.controller.js";
import { requireAuth } from "../middlewares/auth.js";

const router = express.Router();

router.get("/conversations", requireAuth, getConversations);
router.get("/:userId", requireAuth, getChatHistory);
router.post("/", requireAuth, sendMessage);
router.put("/read", requireAuth, markAsRead);
router.post("/file", requireAuth, upload.single("file"), sendFileMessage);

export default router;