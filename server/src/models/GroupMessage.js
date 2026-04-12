import mongoose from "mongoose";

const groupMessageSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      default: "",
      trim: true,
    },
    type: {
      type: String,
      enum: ["text"],
      default: "text",
    },
    status: {
        type: String,
        enum: ["sent", "read"],
        default: "sent",
        },
    seenBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
    },
  },
  { timestamps: true }
);

export default mongoose.model("GroupMessage", groupMessageSchema);