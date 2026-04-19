import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { sendOtp, verifyOtp, clearOtp, checkVerified } from "../services/otp.service.js";

const isStrongPassword = (password) => {
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/.test(password);
};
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
    
    if (!isStrongPassword(password)) {
      return res.status(400).json({
        message:
          "Mật khẩu phải có ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt",
      });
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
        _id: user._id.toString(),
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.log("VERIFY OTP REGISTER ERROR:", error);
    return res.status(500).json({ message: error.message });
  }
}

//Quên mật khẩu
export async function forgotPasswordSendOtp(req, res) {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Vui lòng nhập email" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: "Email chưa được đăng ký" });
    }

    await sendOtp(email, "forgot_password");

    return res.json({ message: "Mã OTP đặt lại mật khẩu đã được gửi tới email của bạn" });
  } catch (error) {
    console.log("FORGOT PASSWORD SEND OTP ERROR:", error);
    return res.status(500).json({ message: "Không thể gửi OTP, thử lại sau" });
  }
}
//verifyotp
export async function verifyForgotOtp(req, res) {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: "Vui lòng nhập email và mã OTP" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: "Email chưa được đăng ký" });
    }

    const result = await verifyOtp(email, otp, "forgot_password");
    if (!result.ok) {
      return res.status(400).json({ message: result.message });
    }

    return res.json({
      message: "Xác minh OTP thành công",
    });
  } catch (error) {
    console.log("VERIFY FORGOT OTP ERROR:", error);
    return res.status(500).json({ message: "Không thể xác minh OTP" });
  }
}
//Đặt lại mk sai verify
export async function resetPasswordAfterVerifiedOtp(req, res) {
  try {
    const { email, newPassword, confirmPassword } = req.body;

    if (!email || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: "Vui lòng nhập đủ thông tin" });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: "Mật khẩu xác nhận không khớp" });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ message: "Mật khẩu mới phải có ít nhất 8 ký tự" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: "Email chưa được đăng ký" });
    }

    const isVerified = await checkVerified(email, "forgot_password");
    if (!isVerified) {
      return res.status(400).json({ message: "Bạn cần xác minh OTP trước" });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    user.passwordHash = passwordHash;
    await user.save();

    await clearOtp(email, "forgot_password");

    return res.json({
      message: "Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.",
    });
  } catch (error) {
    console.log("RESET PASSWORD AFTER VERIFIED OTP ERROR:", error);
    return res.status(500).json({ message: "Không thể đặt lại mật khẩu" });
  }
}

// ─── Login──────────────────────────────────────────────────────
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
      {
        userId: user._id.toString(),
        name: user.name,
        email: user.email,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.json({
      message: "Đăng nhập thành công",
      token,
      user: {
        _id: user._id.toString(),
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