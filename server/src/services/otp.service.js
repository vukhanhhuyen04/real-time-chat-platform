import crypto from "crypto";
import transporter from "../config/email.config.js";
import Otp from "../models/Otp.js";

function generateCode() {
  return crypto.randomInt(100000, 999999).toString();
}

// Gửi OTP qua email và lưu vào DB
export async function sendOtp(email, type) {
  await Otp.deleteMany({ email: email.toLowerCase(), type });

  const code = generateCode();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  await Otp.create({
    email: email.toLowerCase(),
    code,
    type,
    expiresAt,
  });

  const subject =
    type === "register"
      ? "Cocktails - Mã xác nhận đăng ký tài khoản"
      : "Cocktails - Mã xác nhận đặt lại mật khẩu";

  const html = `
    <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;background:#f0f7ee;border-radius:16px;">
      <h2 style="color:#1a6b3a;margin-bottom:8px;">Cocktails</h2>
      <p style="color:#333;font-size:15px;margin-bottom:24px;">
        ${
          type === "register"
            ? "Chào mừng bạn đến với Cocktails. Dưới đây là mã OTP để hoàn tất đăng ký tài khoản:"
            : "Bạn đã yêu cầu khôi phục mật khẩu cho tài khoản Cocktails. Dưới đây là mã OTP của bạn:"
        }
      </p>
      <div style="background:#fff;border-radius:12px;padding:24px;text-align:center;border:1.5px solid #d4edda;">
        <span style="font-size:36px;font-weight:700;letter-spacing:10px;color:#1a7a40;">${code}</span>
      </div>
      <p style="color:#888;font-size:13px;margin-top:20px;">
        Mã có hiệu lực trong <strong>5 phút</strong>. Vui lòng không chia sẻ mã này với người khác.
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: `"Cocktails" <${process.env.EMAIL_USER}>`,
    to: email,
    subject,
    html,
  });
}

// Xác minh OTP — trả về true/false + lý do lỗi
export async function verifyOtp(email, code, type) {
  const otp = await Otp.findOne({
    email: email.toLowerCase(),
    type,
  });

  if (!otp) {
    return { ok: false, message: "Mã OTP không tồn tại hoặc đã được dùng" };
  }

  if (new Date() > otp.expiresAt) {
    await otp.deleteOne();
    return { ok: false, message: "Mã OTP đã hết hạn" };
  }

  if (otp.code !== code) {
    return { ok: false, message: "Mã OTP không chính xác" };
  }

  otp.verified = true;
  await otp.save();

  return { ok: true };
}

// Kiểm tra OTP đã verified chưa
export async function checkVerified(email, type) {
  const otp = await Otp.findOne({
    email: email.toLowerCase(),
    type,
    verified: true,
  });

  if (!otp || new Date() > otp.expiresAt) return false;
  return true;
}

// Xóa OTP sau khi hoàn tất
export async function clearOtp(email, type) {
  await Otp.deleteMany({ email: email.toLowerCase(), type });
}