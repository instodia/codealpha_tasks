const express = require('express');
const router = express.Router();
const { db } = require('../database');
const { authenticateToken, optionalAuth } = require('../middleware/auth');

// Get comments for a post
router.get('/posts/:postId/comments', optionalAuth, (req, res) => {
  try {
    const { postId } = req.params;
    const currentUserId = req.user ? req.user.id : null;

    const comments = db.prepare(`
      SELECT
        c.id, c.post_id, c.user_id, c.content, c.created_at,
        u.username, u.full_name, u.avatar_url
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.post_id = ?
      ORDER BY c.created_at ASC
    `).all(postId);

    const formatted = comments.map(c => ({
      id: c.id,
      post_id: c.post_id,
      content: c.content,
      created_at: c.created_at,
      is_mine: currentUserId === c.user_id,
      user: {
        id: c.user_id,
        username: c.username,
        full_name: c.full_name,
        avatar_url: c.avatar_url
      }
    }));

    res.json({ comments: formatted });
  } catch (err) {
    console.error('Fetch comments error:', err);
    res.status(500).json({ error: 'Server error retrieving comments' });
  }
});

// Add comment to post
router.post('/posts/:postId/comments', authenticateToken, (req, res) => {
  try {
    const { postId } = req.params;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Comment text cannot be empty' });
    }

    // Verify post exists
    const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const insert = db.prepare(`
      INSERT INTO comments (post_id, user_id, content)
      VALUES (?, ?, ?)
    `);

    const result = insert.run(postId, req.user.id, content.trim());
    const commentId = Number(result.lastInsertRowid);

    const commentRow = db.prepare(`
      SELECT
        c.id, c.post_id, c.user_id, c.content, c.created_at,
        u.username, u.full_name, u.avatar_url
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.id = ?
    `).get(commentId);

    const countRow = db.prepare('SELECT COUNT(*) as count FROM comments WHERE post_id = ?').get(postId);

    res.status(201).json({
      message: 'Comment posted!',
      comment: {
        id: commentRow.id,
        post_id: commentRow.post_id,
        content: commentRow.content,
        created_at: commentRow.created_at,
        is_mine: true,
        user: {
          id: commentRow.user_id,
          username: commentRow.username,
          full_name: commentRow.full_name,
          avatar_url: commentRow.avatar_url
        }
      },
      comments_count: countRow.count
    });
  } catch (err) {
    console.error('Add comment error:', err);
    res.status(500).json({ error: 'Server error adding comment' });
  }
});

// Delete comment
router.delete('/comments/:id', authenticateToken, (req, res) => {
  try {
    const commentId = req.params.id;
    const comment = db.prepare('SELECT c.*, p.user_id as post_owner_id FROM comments c JOIN posts p ON c.post_id = p.id WHERE c.id = ?').get(commentId);

    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    // Allow author of comment or post owner to delete
    if (comment.user_id !== req.user.id && comment.post_owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to delete this comment' });
    }

    db.prepare('DELETE FROM comments WHERE id = ?').run(commentId);
    const countRow = db.prepare('SELECT COUNT(*) as count FROM comments WHERE post_id = ?').get(comment.post_id);

    res.json({
      message: 'Comment deleted',
      commentId: Number(commentId),
      postId: comment.post_id,
      comments_count: countRow.count
    });
  } catch (err) {
    console.error('Delete comment error:', err);
    res.status(500).json({ error: 'Server error deleting comment' });
  }
});

module.exports = router;

