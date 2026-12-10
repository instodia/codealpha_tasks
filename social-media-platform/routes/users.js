const express = require('express');
const router = express.Router();
const { db } = require('../database');
const { authenticateToken, optionalAuth } = require('../middleware/auth');
const { getUserDetails } = require('./auth');

// Get suggestions to follow
router.get('/suggestions/list', optionalAuth, (req, res) => {
  try {
    const currentUserId = req.user ? req.user.id : null;
    let query;
    let params = [];

    if (currentUserId) {
      query = `
        SELECT u.id, u.username, u.full_name, u.bio, u.avatar_url,
          (SELECT COUNT(*) FROM follows WHERE following_id = u.id) as followers_count
        FROM users u
        WHERE u.id != ?
          AND u.id NOT IN (SELECT following_id FROM follows WHERE follower_id = ?)
        ORDER BY followers_count DESC, RANDOM()
        LIMIT 5
      `;
      params = [currentUserId, currentUserId];
    } else {
      query = `
        SELECT u.id, u.username, u.full_name, u.bio, u.avatar_url,
          (SELECT COUNT(*) FROM follows WHERE following_id = u.id) as followers_count
        FROM users u
        ORDER BY followers_count DESC
        LIMIT 5
      `;
    }

    const suggestions = db.prepare(query).all(...params);
    res.json({ suggestions });
  } catch (err) {
    console.error('Suggestions error:', err);
    res.status(500).json({ error: 'Server error retrieving recommendations' });
  }
});

// Get user profile by username
router.get('/:username', optionalAuth, (req, res) => {
  try {
    const { username } = req.params;
    const currentUserId = req.user ? req.user.id : null;

    const userRecord = db.prepare('SELECT id FROM users WHERE LOWER(username) = ?').get(username.toLowerCase());
    if (!userRecord) {
      return res.status(404).json({ error: 'User profile not found' });
    }

    const user = getUserDetails(userRecord.id, currentUserId);
    res.json({ user });
  } catch (err) {
    console.error('Fetch profile error:', err);
    res.status(500).json({ error: 'Server error retrieving user' });
  }
});

// Follow / Unfollow toggle
router.post('/:id/follow', authenticateToken, (req, res) => {
  try {
    const targetUserId = Number(req.params.id);
    const currentUserId = req.user.id;

    if (targetUserId === currentUserId) {
      return res.status(400).json({ error: 'You cannot follow yourself' });
    }

    const targetUser = db.prepare('SELECT id FROM users WHERE id = ?').get(targetUserId);
    if (!targetUser) {
      return res.status(404).json({ error: 'User to follow does not exist' });
    }

    const existingFollow = db.prepare(`
      SELECT id FROM follows WHERE follower_id = ? AND following_id = ?
    `).get(currentUserId, targetUserId);

    let isFollowing = false;
    if (existingFollow) {
      db.prepare('DELETE FROM follows WHERE id = ?').run(existingFollow.id);
      isFollowing = false;
    } else {
      db.prepare('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)').run(currentUserId, targetUserId);
      isFollowing = true;
    }

    const followersCount = db.prepare('SELECT COUNT(*) as count FROM follows WHERE following_id = ?').get(targetUserId).count;
    const myFollowingCount = db.prepare('SELECT COUNT(*) as count FROM follows WHERE follower_id = ?').get(currentUserId).count;

    res.json({
      is_following: isFollowing,
      followers_count: followersCount,
      my_following_count: myFollowingCount,
      targetUserId
    });
  } catch (err) {
    console.error('Follow toggle error:', err);
    res.status(500).json({ error: 'Server error toggling follow state' });
  }
});

// Get followers of a user
router.get('/:id/followers', optionalAuth, (req, res) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.user ? req.user.id : null;

    const rows = db.prepare(`
      SELECT u.id, u.username, u.full_name, u.avatar_url, u.bio
      FROM follows f
      JOIN users u ON f.follower_id = u.id
      WHERE f.following_id = ?
      ORDER BY f.created_at DESC
    `).all(targetUserId);

    const followers = rows.map(r => {
      let isFollowing = false;
      if (currentUserId && currentUserId !== r.id) {
        const check = db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?').get(currentUserId, r.id);
        isFollowing = !!check;
      }
      return {
        ...r,
        is_following: isFollowing,
        is_me: currentUserId === r.id
      };
    });

    res.json({ followers });
  } catch (err) {
    console.error('Followers list error:', err);
    res.status(500).json({ error: 'Server error retrieving followers' });
  }
});

// Get users followed by this user
router.get('/:id/following', optionalAuth, (req, res) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.user ? req.user.id : null;

    const rows = db.prepare(`
      SELECT u.id, u.username, u.full_name, u.avatar_url, u.bio
      FROM follows f
      JOIN users u ON f.following_id = u.id
      WHERE f.follower_id = ?
      ORDER BY f.created_at DESC
    `).all(targetUserId);

    const following = rows.map(r => {
      let isFollowing = false;
      if (currentUserId && currentUserId !== r.id) {
        const check = db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?').get(currentUserId, r.id);
        isFollowing = !!check;
      }
      return {
        ...r,
        is_following: isFollowing,
        is_me: currentUserId === r.id
      };
    });

    res.json({ following });
  } catch (err) {
    console.error('Following list error:', err);
    res.status(500).json({ error: 'Server error retrieving followed users' });
  }
});

module.exports = router;

