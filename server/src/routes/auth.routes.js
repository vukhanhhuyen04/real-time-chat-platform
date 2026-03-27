import express from "express";
import {
  registerSendOtp,
  registerVerifyOtp,
  login,
  me,
} from "../controllers/auth.controller.js";
import { requireAuth } from "../middlewares/auth.js";

const router = express.Router();

// Đăng ký — bước 1: gửi OTP
router.post("/register/send-otp", registerSendOtp);

// Đăng ký — bước 2: xác minh OTP + tạo tài khoản
router.post("/register/verify-otp", registerVerifyOtp);

// Đăng nhập
router.post("/login", login);

// Lấy thông tin user hiện tại
router.get("/me", requireAuth, me);

export default router;