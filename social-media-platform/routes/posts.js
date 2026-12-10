const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { db } = require('../database');
const { authenticateToken, optionalAuth } = require('../middleware/auth');

// Setup multer storage for images
const uploadDir = path.join(__dirname, '..', 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1e9) + ext;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// Helper to assemble post row into clean object
function formatPost(post, currentUserId = null) {
  const isLiked = currentUserId ? db.prepare('SELECT 1 FROM likes WHERE post_id = ? AND user_id = ?').get(post.id, currentUserId) : null;
  const isFollowingAuthor = (currentUserId && currentUserId !== post.user_id)
    ? db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?').get(currentUserId, post.user_id)
    : null;

  return {
    id: post.id,
    content: post.content,
    image_url: post.image_url,
    created_at: post.created_at,
    likes_count: post.likes_count || 0,
    comments_count: post.comments_count || 0,
    is_liked: !!isLiked,
    is_mine: currentUserId === post.user_id,
    author: {
      id: post.user_id,
      username: post.username,
      full_name: post.full_name,
      avatar_url: post.avatar_url,
      is_following: !!isFollowingAuthor
    }
  };
}

// Get feed of posts (All, Following, or User)
router.get('/', optionalAuth, (req, res) => {
  try {
    const currentUserId = req.user ? req.user.id : null;
    const { feed, user_id, username, tag } = req.query;

    let query = `
      SELECT
        p.id, p.user_id, p.content, p.image_url, p.created_at,
        u.username, u.full_name, u.avatar_url,
        (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) as likes_count,
        (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as comments_count
      FROM posts p
      JOIN users u ON p.user_id = u.id
    `;
    const params = [];
    const whereClauses = [];

    if (feed === 'following') {
      if (!currentUserId) {
        return res.status(401).json({ error: 'Log in to view your following feed' });
      }
      whereClauses.push(`p.user_id IN (SELECT following_id FROM follows WHERE follower_id = ?)`);
      params.push(currentUserId);
    } else if (user_id) {
      whereClauses.push('p.user_id = ?');
      params.push(user_id);
    } else if (username) {
      whereClauses.push('u.username = ?');
      params.push(username.toLowerCase());
    }

    if (whereClauses.length > 0) {
      query += ' WHERE ' + whereClauses.join(' AND ');
    }

    query += ' ORDER BY p.created_at DESC LIMIT 50';

    const rawPosts = db.prepare(query).all(...params);
    const posts = rawPosts.map(p => formatPost(p, currentUserId));

    res.json({ posts });
  } catch (err) {
    console.error('Fetch posts error:', err);
    res.status(500).json({ error: 'Server error retrieving posts' });
  }
});

// Create new post
router.post('/', authenticateToken, upload.single('image'), (req, res) => {
  try {
    const { content } = req.body;
    let imageUrl = req.body.image_url || '';

    if (req.file) {
      imageUrl = `/uploads/${req.file.filename}`;
    }

    if (!content && !imageUrl) {
      return res.status(400).json({ error: 'Post must contain text content or an image' });
    }

    const insert = db.prepare(`
      INSERT INTO posts (user_id, content, image_url)
      VALUES (?, ?, ?)
    `);

    const result = insert.run(req.user.id, (content || '').trim(), imageUrl);
    const postId = Number(result.lastInsertRowid);

    const postRow = db.prepare(`
      SELECT
        p.id, p.user_id, p.content, p.image_url, p.created_at,
        u.username, u.full_name, u.avatar_url,
        0 as likes_count,
        0 as comments_count
      FROM posts p
      JOIN users u ON p.user_id = u.id
      WHERE p.id = ?
    `).get(postId);

    const newPost = formatPost(postRow, req.user.id);
    res.status(201).json({ message: 'Post published!', post: newPost });
  } catch (err) {
    console.error('Create post error:', err);
    res.status(500).json({ error: 'Server error creating post' });
  }
});

// Delete a post
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const postId = req.params.id;
    const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(postId);

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    if (post.user_id !== req.user.id) {
      return res.status(403).json({ error: 'You are only allowed to delete your own posts' });
    }

    db.prepare('DELETE FROM posts WHERE id = ?').run(postId);
    res.json({ message: 'Post deleted successfully', postId: Number(postId) });
  } catch (err) {
    console.error('Delete post error:', err);
    res.status(500).json({ error: 'Server error deleting post' });
  }
});

// Toggle Like
router.post('/:id/like', authenticateToken, (req, res) => {
  try {
    const postId = req.params.id;
    const userId = req.user.id;

    const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const existingLike = db.prepare('SELECT id FROM likes WHERE post_id = ? AND user_id = ?').get(postId, userId);

    let liked = false;
    if (existingLike) {
      db.prepare('DELETE FROM likes WHERE id = ?').run(existingLike.id);
      liked = false;
    } else {
      db.prepare('INSERT INTO likes (user_id, post_id) VALUES (?, ?)').run(userId, postId);
      liked = true;
    }

    const countRow = db.prepare('SELECT COUNT(*) as count FROM likes WHERE post_id = ?').get(postId);

    res.json({
      liked,
      likes_count: countRow.count
    });
  } catch (err) {
    console.error('Like toggle error:', err);
    res.status(500).json({ error: 'Server error toggling like' });
  }
});

module.exports = router;

