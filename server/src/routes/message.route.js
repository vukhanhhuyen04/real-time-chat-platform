import express from "express";
import multer from "multer";
import upload from "../middlewares/upload.middleware.js";
import {
  getChatHistory,
  sendMessage,
  markAsRead,
  getConversations,
  sendFileMessage,
} from "../controllers/message.controller.js";
import { requireAuth } from "../middlewares/auth.js";

const router = express.Router();

router.get("/conversations", requireAuth, getConversations);
router.get("/:userId", requireAuth, getChatHistory);
router.post("/", requireAuth, sendMessage);
router.put("/read", requireAuth, markAsRead);

router.post("/file", requireAuth, (req, res, next) => {
  upload.single("file")(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          success: false,
          message: "File vượt quá dung lượng cho phép (tối đa 10MB)",
        });
      }

      return res.status(400).json({
        success: false,
        message: "Lỗi upload file",
        error: err.message,
      });
    }

    if (err) {
      return res.status(500).json({
        success: false,
        message: "Lỗi hệ thống khi upload file",
        error: err.message,
      });
    }

    next();
  });
}, sendFileMessage);

export default router;