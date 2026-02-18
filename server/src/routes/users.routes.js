import express from "express";
import User from "../models/User.js";
import { requireAuth } from "../middlewares/auth.js";

const router = express.Router();

// GET /api/users/search?q=abc
router.get("/search", requireAuth, async (req, res) => {
  const q = (req.query.q || "").trim();
  if (!q) return res.json([]);

  const users = await User.find({
    $or: [
      { name: { $regex: q, $options: "i" } },
      { email: { $regex: q, $options: "i" } },
    ],
  })
    .select("_id name email")
    .limit(20);

  res.json(users.map(u => ({ id: u._id, name: u.name, email: u.email })));
});

export default router;
//nam mo a di da phat