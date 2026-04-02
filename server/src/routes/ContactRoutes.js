import express from "express";
import {
  searchUsers,
  sendFriendRequest,
  getReceivedRequests,
  acceptFriendRequest,
  getFriends,
  rejectFriendRequest,
  getSentRequests,
} from "../controllers/ContactController.js";
import { requireAuth } from "../middlewares/auth.js";

const router = express.Router();

router.get("/search", requireAuth, searchUsers);
router.post("/request/:receiverId", requireAuth, sendFriendRequest);
router.get("/requests", requireAuth, getReceivedRequests);
router.put("/accept/:requestId", requireAuth, acceptFriendRequest);
router.get("/friends", requireAuth, getFriends);
router.delete("/request/:requestId", requireAuth, rejectFriendRequest);
router.get("/sent-requests", requireAuth, getSentRequests);

export default router;