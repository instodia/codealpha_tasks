import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { config } from './config.js';

// Ensure data and upload directories exist
if (!fs.existsSync(config.dataDir)) {
  fs.mkdirSync(config.dataDir, { recursive: true });
}
if (!fs.existsSync(config.uploadDir)) {
  fs.mkdirSync(config.uploadDir, { recursive: true });
}

const dbFilePath = path.join(config.dataDir, 'syncsphere_db.json');

// In-memory data store with atomic disk sync
class PersistentStore {
  constructor() {
    this.data = {
      users: [],
      meetings: [],
      participants: [],
      messages: [],
      files: []
    };
    this.writePromise = Promise.resolve();
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(dbFilePath)) {
        const raw = fs.readFileSync(dbFilePath, 'utf-8');
        const parsed = JSON.parse(raw);
        this.data = {
          users: parsed.users || [],
          meetings: parsed.meetings || [],
          participants: parsed.participants || [],
          messages: parsed.messages || [],
          files: parsed.files || []
        };
        console.log(`[DB] Loaded persistent data store (${this.data.users.length} users, ${this.data.meetings.length} meetings).`);
      } else {
        this.save();
        console.log('[DB] Initialized fresh persistent data store at', dbFilePath);
      }
    } catch (err) {
      console.error('[DB] Error loading database file, initializing fresh store:', err.message);
      this.save();
    }
  }

  async save() {
    // Queue writes to prevent race conditions
    this.writePromise = this.writePromise.then(async () => {
      try {
        const tempPath = `${dbFilePath}.tmp-${Date.now()}`;
        const payload = JSON.stringify(this.data, null, 2);
        await fs.promises.writeFile(tempPath, payload, 'utf-8');
        await fs.promises.rename(tempPath, dbFilePath);
      } catch (err) {
        console.error('[DB] Error writing database to disk:', err.message);
      }
    });
    return this.writePromise;
  }
}

export const store = new PersistentStore();

// Model helpers
export const UserModel = {
  async findById(id) {
    return store.data.users.find(u => u.id === id) || null;
  },
  async findByEmail(email) {
    if (!email) return null;
    return store.data.users.find(u => u.email.toLowerCase() === email.toLowerCase()) || null;
  },
  async create(userData) {
    const newUser = {
      id: crypto.randomUUID(),
      name: userData.name.trim(),
      email: userData.email.toLowerCase().trim(),
      passwordHash: userData.passwordHash,
      avatarUrl: userData.avatarUrl || null,
      bio: userData.bio || '',
      createdAt: new Date().toISOString()
    };
    store.data.users.push(newUser);
    await store.save();
    return newUser;
  },
  async updateById(id, updates) {
    const user = store.data.users.find(u => u.id === id);
    if (!user) return null;
    Object.assign(user, updates, { updatedAt: new Date().toISOString() });
    await store.save();
    return user;
  }
};

export const MeetingModel = {
  async findById(id) {
    return store.data.meetings.find(m => m.id === id) || null;
  },
  async findByCode(code) {
    if (!code) return null;
    return store.data.meetings.find(m => m.code.toLowerCase() === code.toLowerCase()) || null;
  },
  async create(meetingData) {
    const newMeeting = {
      id: crypto.randomUUID(),
      code: meetingData.code.toLowerCase(),
      title: meetingData.title.trim(),
      description: meetingData.description || '',
      hostId: meetingData.hostId,
      hostName: meetingData.hostName,
      accessType: meetingData.accessType || 'public', // 'public' | 'passcode' | 'waiting_room'
      passcodeHash: meetingData.passcodeHash || null,
      isEnded: false,
      createdAt: new Date().toISOString(),
      endedAt: null
    };
    store.data.meetings.push(newMeeting);
    await store.save();
    return newMeeting;
  },
  async updateById(id, updates) {
    const meeting = store.data.meetings.find(m => m.id === id);
    if (!meeting) return null;
    Object.assign(meeting, updates);
    await store.save();
    return meeting;
  },
  async endMeeting(code) {
    const meeting = store.data.meetings.find(m => m.code.toLowerCase() === code.toLowerCase());
    if (!meeting) return null;
    meeting.isEnded = true;
    meeting.endedAt = new Date().toISOString();
    await store.save();
    return meeting;
  },
  async findUserMeetings(userId) {
    // Find all meetings hosted by or participated in by userId
    const hosted = store.data.meetings.filter(m => m.hostId === userId);
    const participatedIds = new Set(
      store.data.participants
        .filter(p => p.userId === userId)
        .map(p => p.meetingId)
    );
    const participated = store.data.meetings.filter(m => participatedIds.has(m.id) && m.hostId !== userId);
    
    // Sort descending by creation date
    return [...hosted, ...participated].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }
};

export const ParticipantModel = {
  async add(participantData) {
    const record = {
      id: crypto.randomUUID(),
      meetingId: participantData.meetingId,
      meetingCode: participantData.meetingCode,
      userId: participantData.userId,
      userName: participantData.userName,
      role: participantData.role || 'participant', // 'host' | 'participant'
      joinedAt: new Date().toISOString(),
      leftAt: null
    };
    store.data.participants.push(record);
    await store.save();
    return record;
  },
  async markLeft(meetingCode, userId) {
    const match = store.data.participants
      .slice()
      .reverse()
      .find(p => p.meetingCode === meetingCode && p.userId === userId && !p.leftAt);
    if (match) {
      match.leftAt = new Date().toISOString();
      await store.save();
    }
    return match;
  },
  async getMeetingParticipants(meetingId) {
    return store.data.participants.filter(p => p.meetingId === meetingId);
  }
};

export const MessageModel = {
  async create(msgData) {
    const msg = {
      id: crypto.randomUUID(),
      meetingCode: msgData.meetingCode,
      senderId: msgData.senderId,
      senderName: msgData.senderName,
      senderAvatar: msgData.senderAvatar || null,
      content: msgData.content.trim(),
      createdAt: new Date().toISOString()
    };
    store.data.messages.push(msg);
    await store.save();
    return msg;
  },
  async getByMeetingCode(meetingCode, limit = 100) {
    return store.data.messages
      .filter(m => m.meetingCode.toLowerCase() === meetingCode.toLowerCase())
      .slice(-limit);
  }
};

export const SharedFileModel = {
  async create(fileData) {
    const record = {
      id: crypto.randomUUID(),
      meetingCode: fileData.meetingCode,
      uploaderId: fileData.uploaderId,
      uploaderName: fileData.uploaderName,
      originalName: fileData.originalName,
      storedFileName: fileData.storedFileName,
      mimeType: fileData.mimeType,
      fileSize: fileData.fileSize,
      createdAt: new Date().toISOString()
    };
    store.data.files.push(record);
    await store.save();
    return record;
  },
  async getByMeetingCode(meetingCode) {
    return store.data.files
      .filter(f => f.meetingCode.toLowerCase() === meetingCode.toLowerCase())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },
  async findById(id) {
    return store.data.files.find(f => f.id === id) || null;
  }
};
