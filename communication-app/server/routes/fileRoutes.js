import express from 'express';
import path from 'path';
import fs from 'fs';
import { uploadMiddleware } from '../middleware/upload.js';
import { authenticateToken, optionalAuth } from '../middleware/auth.js';
import { SharedFileModel, MeetingModel } from '../config/database.js';
import { config } from '../config/config.js';

const router = express.Router();

// Upload a file to a meeting room
router.post('/upload/:roomId', optionalAuth, (req, res) => {
  uploadMiddleware.single('file')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    try {
      const { roomId } = req.params;
      const meeting = await MeetingModel.findByCode(roomId);
      if (!meeting) {
        // Clean up file if meeting doesn't exist
        fs.unlinkSync(req.file.path);
        return res.status(404).json({ error: 'Meeting not found' });
      }

      const uploaderId = req.user ? req.user.id : (req.body.userId || 'guest');
      const uploaderName = req.user ? req.user.name : (req.body.userName || 'Guest Participant');

      const fileRecord = await SharedFileModel.create({
        meetingCode: roomId.toLowerCase(),
        uploaderId,
        uploaderName,
        originalName: req.file.originalname,
        storedFileName: req.file.filename,
        mimeType: req.file.mimetype,
        fileSize: req.file.size
      });

      return res.status(201).json({
        message: 'File uploaded successfully',
        file: fileRecord
      });
    } catch (uploadErr) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(500).json({ error: 'Failed to record file upload' });
    }
  });
});

// Get all files shared in a meeting
router.get('/room/:roomId', optionalAuth, async (req, res) => {
  try {
    const { roomId } = req.params;
    const files = await SharedFileModel.getByMeetingCode(roomId);
    return res.json({ files });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch shared files' });
  }
});

// Download a shared file
router.get('/download/:fileId', optionalAuth, async (req, res) => {
  try {
    const { fileId } = req.params;
    const fileRecord = await SharedFileModel.findById(fileId);

    if (!fileRecord) {
      return res.status(404).json({ error: 'File record not found' });
    }

    const filePath = path.join(config.uploadDir, fileRecord.storedFileName);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Physical file not found on server' });
    }

    // Set download headers
    res.setHeader('Content-Type', fileRecord.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileRecord.originalName)}"`);

    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to download file' });
  }
});

export default router;
