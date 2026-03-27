import express from "express";
import User from "../models/User.js";
import { requireAuth } from "../middlewares/auth.js";

const router = express.Router();

// Lấy danh sách user khác mình
router.get("/", requireAuth, async (req, res) => {
  try {
    const users = await User.find({
      _id: { $ne: req.user.id },
    })
      .select("_id name email")
      .limit(50);

    return res.json(
      users.map((u) => ({
        id: u._id,
        name: u.name,
        email: u.email,
      }))
    );
  } catch (error) {
    return res.status(500).json({ message: "Lỗi server" });
  }
});

// Search user
router.get("/search", requireAuth, async (req, res) => {
  try {
    const q = (req.query.q || "").trim();

    if (!q) {
      const users = await User.find({
        _id: { $ne: req.user.id },
      })
        .select("_id name email")
        .limit(50);

      return res.json(
        users.map((u) => ({
          id: u._id,
          name: u.name,
          email: u.email,
        }))
      );
    }

    const users = await User.find({
      _id: { $ne: req.user.id },
      $or: [
        { name: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
      ],
    })
      .select("_id name email")
      .limit(20);

    return res.json(
      users.map((u) => ({
        id: u._id,
        name: u.name,
        email: u.email,
      }))
    );
  } catch (error) {
    return res.status(500).json({ message: "Lỗi server" });
  }
});

export default router;