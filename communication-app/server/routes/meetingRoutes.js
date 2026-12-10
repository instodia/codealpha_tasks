import express from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { MeetingModel, ParticipantModel, UserModel } from '../config/database.js';
import { authenticateToken, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

// Generate readable code e.g. "sync-492-mkt"
const generateMeetingCode = () => {
  const words = ['sync', 'meet', 'room', 'hub', 'live', 'flow', 'node', 'wave', 'team', 'call'];
  const word = words[Math.floor(Math.random() * words.length)];
  const num = Math.floor(100 + Math.random() * 900);
  const chars = crypto.randomBytes(2).toString('hex');
  return `${word}-${num}-${chars}`;
};

// Create new meeting
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { title, description, accessType, passcode } = req.body;

    const code = generateMeetingCode();
    let passcodeHash = null;

    if (accessType === 'passcode') {
      if (!passcode || passcode.trim().length < 4) {
        return res.status(400).json({ error: 'Passcode must be at least 4 characters long' });
      }
      passcodeHash = await bcrypt.hash(passcode.trim(), 10);
    }

    const meeting = await MeetingModel.create({
      code,
      title: title && title.trim() ? title.trim() : `Meeting by ${req.user.name}`,
      description: description || '',
      hostId: req.user.id,
      hostName: req.user.name,
      accessType: ['public', 'passcode', 'waiting_room'].includes(accessType) ? accessType : 'public',
      passcodeHash
    });

    return res.status(201).json({
      message: 'Meeting created successfully',
      meeting: {
        id: meeting.id,
        code: meeting.code,
        title: meeting.title,
        description: meeting.description,
        hostId: meeting.hostId,
        hostName: meeting.hostName,
        accessType: meeting.accessType,
        isEnded: meeting.isEnded,
        createdAt: meeting.createdAt
      }
    });
  } catch (err) {
    console.error('[Create Meeting Error]:', err);
    return res.status(500).json({ error: 'Failed to create meeting' });
  }
});

// Get meeting details by room code
router.get('/:code', optionalAuth, async (req, res) => {
  try {
    const { code } = req.params;
    const meeting = await MeetingModel.findByCode(code);

    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    const isHost = req.user && req.user.id === meeting.hostId;

    return res.json({
      meeting: {
        id: meeting.id,
        code: meeting.code,
        title: meeting.title,
        description: meeting.description,
        hostId: meeting.hostId,
        hostName: meeting.hostName,
        accessType: meeting.accessType,
        requiresPasscode: meeting.accessType === 'passcode' && !isHost,
        requiresWaitingRoom: meeting.accessType === 'waiting_room' && !isHost,
        isEnded: meeting.isEnded,
        createdAt: meeting.createdAt,
        isHost
      }
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to retrieve meeting details' });
  }
});

// Verify meeting passcode
router.post('/:code/verify-access', optionalAuth, async (req, res) => {
  try {
    const { code } = req.params;
    const { passcode } = req.body;

    const meeting = await MeetingModel.findByCode(code);
    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    if (meeting.isEnded) {
      return res.status(410).json({ error: 'This meeting has already ended' });
    }

    if (req.user && req.user.id === meeting.hostId) {
      return res.json({ authorized: true, role: 'host' });
    }

    if (meeting.accessType === 'passcode') {
      if (!passcode) {
        return res.status(400).json({ error: 'Passcode is required for this room' });
      }

      const match = await bcrypt.compare(passcode.trim(), meeting.passcodeHash);
      if (!match) {
        return res.status(403).json({ error: 'Incorrect passcode' });
      }
    }

    return res.json({
      authorized: true,
      role: 'participant',
      requiresWaitingRoom: meeting.accessType === 'waiting_room'
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to verify meeting access' });
  }
});

// Get user meeting history
router.get('/user/history', authenticateToken, async (req, res) => {
  try {
    const meetings = await MeetingModel.findUserMeetings(req.user.id);
    return res.json({ meetings });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch meeting history' });
  }
});

// End meeting (Host only)
router.post('/:code/end', authenticateToken, async (req, res) => {
  try {
    const { code } = req.params;
    const meeting = await MeetingModel.findByCode(code);

    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    if (meeting.hostId !== req.user.id) {
      return res.status(403).json({ error: 'Only the meeting host can end the meeting' });
    }

    const endedMeeting = await MeetingModel.endMeeting(code);
    return res.json({
      message: 'Meeting ended successfully',
      meeting: endedMeeting
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to end meeting' });
  }
});

export default router;
