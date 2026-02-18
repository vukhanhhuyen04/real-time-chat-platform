const express = require("express");
const router = express.Router();
const messageController = require("../controllers/message.controller");

// Routes
router.get('/conversations', messageController.getConversations);
router.get('/:userId', messageController.getChatHistory);
router.post('/', messageController.sendMessage);
router.put('/read', messageController.markAsRead);

module.exports = router;
