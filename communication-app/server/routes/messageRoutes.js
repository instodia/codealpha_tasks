import express from 'express';
import { MessageModel } from '../config/database.js';
import { optionalAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/room/:roomId', optionalAuth, async (req, res) => {
  try {
    const { roomId } = req.params;
    const messages = await MessageModel.getByMeetingCode(roomId);
    return res.json({ messages });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

export default router;
