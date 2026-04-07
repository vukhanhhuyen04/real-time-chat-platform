import express from "express";
import {
  registerSendOtp,
  registerVerifyOtp,
  forgotPasswordSendOtp,
  verifyForgotOtp,
  resetPasswordAfterVerifiedOtp,
  login,
  me,
} from "../controllers/auth.controller.js";
import { requireAuth } from "../middlewares/auth.js";

const router = express.Router();

// Đăng ký — bước 1: gửi OTP
router.post("/register/send-otp", registerSendOtp);

// Đăng ký — bước 2: xác minh OTP + tạo tài khoản
router.post("/register/verify-otp", registerVerifyOtp);

// Quên mật khẩu — bước 1: gửi OTP
router.post("/forgot-password/send-otp", forgotPasswordSendOtp);

// Quên mật khẩu — bước 2: xác minh OTP
router.post("/forgot-password/verify-otp", verifyForgotOtp);

// Quên mật khẩu — bước 3: đặt mật khẩu mới sau khi OTP đã xác minh
router.post("/forgot-password/reset-after-verified", resetPasswordAfterVerifiedOtp);

// Đăng nhập
router.post("/login", login);

// Lấy thông tin user hiện tại
router.get("/me", requireAuth, me);

export default router;