const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../database');
const { authenticateToken, JWT_SECRET } = require('../middleware/auth');

// Helper to format user profile
function getUserDetails(userId, currentUserId = null) {
  const user = db.prepare(`
    SELECT id, username, email, full_name, bio, avatar_url, created_at
    FROM users WHERE id = ?
  `).get(userId);

  if (!user) return null;

  const stats = db.prepare(`
    SELECT
      (SELECT COUNT(*) FROM posts WHERE user_id = ?) as posts_count,
      (SELECT COUNT(*) FROM follows WHERE following_id = ?) as followers_count,
      (SELECT COUNT(*) FROM follows WHERE follower_id = ?) as following_count
  `).get(userId, userId, userId);

  let is_following = false;
  if (currentUserId && currentUserId !== userId) {
    const followCheck = db.prepare(`
      SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?
    `).get(currentUserId, userId);
    is_following = !!followCheck;
  }

  return {
    ...user,
    posts_count: stats.posts_count || 0,
    followers_count: stats.followers_count || 0,
    following_count: stats.following_count || 0,
    is_following
  };
}

// Register
router.post('/register', (req, res) => {
  try {
    const { username, email, password, full_name, bio, avatar_url } = req.body;

    if (!username || !email || !password || !full_name) {
      return res.status(400).json({ error: 'Username, email, password, and full name are required.' });
    }

    const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (cleanUsername.length < 3) {
      return res.status(400).json({ error: 'Username must be at least 3 characters and contain only letters, numbers, and underscores.' });
    }

    // Check uniqueness
    const existing = db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(cleanUsername, email.toLowerCase().trim());
    if (existing) {
      return res.status(409).json({ error: 'A user with that username or email already exists.' });
    }

    const salt = bcrypt.genSaltSync(10);
    const password_hash = bcrypt.hashSync(password, salt);
    const defaultAvatar = avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${cleanUsername}`;

    const insert = db.prepare(`
      INSERT INTO users (username, email, password_hash, full_name, bio, avatar_url)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const result = insert.run(
      cleanUsername,
      email.toLowerCase().trim(),
      password_hash,
      full_name.trim(),
      (bio || '').trim(),
      defaultAvatar
    );

    const newUserId = Number(result.lastInsertRowid);
    const token = jwt.sign({ id: newUserId, username: cleanUsername }, JWT_SECRET, { expiresIn: '7d' });
    const user = getUserDetails(newUserId);

    res.status(201).json({
      message: 'Account created successfully',
      token,
      user
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// Login
router.post('/login', (req, res) => {
  try {
    const { login, password } = req.body;
    if (!login || !password) {
      return res.status(400).json({ error: 'Username/email and password are required' });
    }

    const cleanLogin = login.trim().toLowerCase();
    const userRecord = db.prepare(`
      SELECT id, username, password_hash FROM users
      WHERE LOWER(username) = ? OR LOWER(email) = ?
    `).get(cleanLogin, cleanLogin);

    if (!userRecord) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const match = bcrypt.compareSync(password, userRecord.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const token = jwt.sign({ id: userRecord.id, username: userRecord.username }, JWT_SECRET, { expiresIn: '7d' });
    const user = getUserDetails(userRecord.id);

    res.json({
      message: 'Logged in successfully',
      token,
      user
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// Get current logged-in user
router.get('/me', authenticateToken, (req, res) => {
  const user = getUserDetails(req.user.id, req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  res.json({ user });
});

// Update profile
router.put('/profile', authenticateToken, (req, res) => {
  try {
    const { full_name, bio, avatar_url } = req.body;
    if (!full_name) {
      return res.status(400).json({ error: 'Full name cannot be empty' });
    }

    db.prepare(`
      UPDATE users
      SET full_name = ?, bio = ?, avatar_url = ?
      WHERE id = ?
    `).run(
      full_name.trim(),
      (bio || '').trim(),
      avatar_url || '',
      req.user.id
    );

    const user = getUserDetails(req.user.id, req.user.id);
    res.json({ message: 'Profile updated successfully', user });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Server error updating profile' });
  }
});

// Quick demo users list for easy one-click testing
router.get('/demo-users', (req, res) => {
  const users = db.prepare('SELECT id, username, full_name, avatar_url FROM users LIMIT 6').all();
  res.json({ users });
});

module.exports = {
  router,
  getUserDetails
};

