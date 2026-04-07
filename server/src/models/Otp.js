import mongoose from "mongoose";

const otpSchema = new mongoose.Schema(
  {
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  },
  code: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ["register", "forgot_password"],
    required: true,
  },
  expiresAt: {
    type: Date,
    required: true,
    // MongoDB tự xóa document khi hết hạn
    index: { expires: 0 },
  },
  verified: {
    type: Boolean,
    default: false,
  },
},
{ timestamps: true }
);

export default mongoose.model("Otp", otpSchema); 