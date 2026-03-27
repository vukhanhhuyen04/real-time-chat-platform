import express from "express";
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

export default router;