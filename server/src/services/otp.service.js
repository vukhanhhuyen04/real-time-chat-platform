import crypto from "crypto";
import transporter from "../config/email.config.js";
import Otp from "../models/Otp.js";

// Tạo mã OTP 6 chữ số
function generateCode() {
  return crypto.randomInt(100000, 999999).toString();
}

// Gửi OTP qua email và lưu vào DB
export async function sendOtp(email, type) {
  // Xóa OTP cũ cùng email + type nếu còn tồn tại
  await Otp.deleteMany({ email: email.toLowerCase(), type });

  const code = generateCode();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // hết hạn sau 5 phút

  await Otp.create({
    email: email.toLowerCase(),
    code,
    type,
    expiresAt,
  });

  const subject =
    type === "register"
      ? "Mã xác nhận đăng ký tài khoản"
      : "Mã xác nhận đặt lại mật khẩu";

  const html = `
    <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;background:#f0f7ee;border-radius:16px;">
      <h2 style="color:#1a6b3a;margin-bottom:8px;">ChatApp</h2>
      <p style="color:#333;font-size:15px;margin-bottom:24px;">
        ${type === "register" ? "Cảm ơn bạn đã đăng ký!" : "Yêu cầu đặt lại mật khẩu của bạn."}
        <br/>Đây là mã xác nhận của bạn:
      </p>
      <div style="background:#fff;border-radius:12px;padding:24px;text-align:center;border:1.5px solid #d4edda;">
        <span style="font-size:36px;font-weight:700;letter-spacing:10px;color:#1a7a40;">${code}</span>
      </div>
      <p style="color:#888;font-size:13px;margin-top:20px;">
        Mã có hiệu lực trong <strong>5 phút</strong>. Không chia sẻ mã này với ai.
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: `"ChatApp" <${process.env.EMAIL_USER}>`,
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

  // Đánh dấu đã xác minh (dùng cho forgot_password bước tiếp theo)
  otp.verified = true;
  await otp.save();

  return { ok: true };
}

// Kiểm tra OTP đã verified chưa (dùng khi đổi mật khẩu)
export async function checkVerified(email, type) {
  const otp = await Otp.findOne({
    email: email.toLowerCase(),
    type,
    verified: true,
  });

  if (!otp || new Date() > otp.expiresAt) return false;
  return true;
}

// Xóa OTP sau khi hoàn tất (sau đăng ký / sau đổi mật khẩu)
export async function clearOtp(email, type) {
  await Otp.deleteMany({ email: email.toLowerCase(), type });
}