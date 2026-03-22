import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { sendOtp, verifyOtp, clearOtp } from "../services/otp.service.js";

// ─── Bước 1 đăng ký: kiểm tra email chưa tồn tại rồi gửi OTP ───────────────
export async function registerSendOtp(req, res) {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Vui lòng nhập email" });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: "Email đã tồn tại" });
    }

    await sendOtp(email, "register");

    return res.json({ message: "Mã OTP đã được gửi tới email của bạn" });
  } catch (error) {
    console.log("SEND OTP ERROR:", error);
    return res.status(500).json({ message: "Không thể gửi OTP, thử lại sau" });
  }
}

// ─── Bước 2 đăng ký: xác minh OTP + tạo tài khoản ──────────────────────────
export async function registerVerifyOtp(req, res) {
  try {
    const { name, email, password, otp } = req.body;

    if (!name || !email || !password || !otp) {
      return res.status(400).json({ message: "Vui lòng nhập đủ thông tin" });
    }

    // Kiểm tra lại email chưa bị đăng ký trong lúc chờ OTP
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: "Email đã tồn tại" });
    }

    const result = await verifyOtp(email, otp, "register");
    if (!result.ok) {
      return res.status(400).json({ message: result.message });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
    });

    // Xóa OTP sau khi tạo tài khoản thành công
    await clearOtp(email, "register");

    return res.status(201).json({
      message: "Đăng ký thành công",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.log("VERIFY OTP REGISTER ERROR:", error);
    return res.status(500).json({ message: error.message });
  }
}

// ─── Login (giữ nguyên) ──────────────────────────────────────────────────────
export async function login(req, res) {
  try {
    const { email, password } = req.body;

    console.log("LOGIN BODY:", req.body);

    const user = await User.findOne({ email: (email || "").toLowerCase() });
    console.log("FOUND USER:", user);

    if (!user) {
      return res.status(401).json({ message: "Sai email hoặc mật khẩu" });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    console.log("IS MATCH:", isMatch);

    if (!isMatch) {
      return res.status(401).json({ message: "Sai email hoặc mật khẩu" });
    }

    const token = jwt.sign(
      { userId: user._id.toString() },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.json({
      message: "Đăng nhập thành công",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.log("LOGIN ERROR:", error);
    return res.status(500).json({ message: "Lỗi server" });
  }
}

// ─── Me (giữ nguyên) ─────────────────────────────────────────────────────────
export async function me(req, res) {
  try {
    return res.json({
      user: req.user,
    });
  } catch (error) {
    return res.status(500).json({ message: "Lỗi server" });
  }
}