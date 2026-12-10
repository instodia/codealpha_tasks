const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'social_app.db');
const db = new DatabaseSync(dbPath);

// Enable WAL mode and foreign keys
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

// Initialize tables
function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      bio TEXT DEFAULT '',
      avatar_url TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      image_url TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS likes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      post_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, post_id),
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(post_id) REFERENCES posts(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS follows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      follower_id INTEGER NOT NULL,
      following_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(follower_id, following_id),
      FOREIGN KEY(follower_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(following_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  seedData();
}

function seedData() {
  const countRow = db.prepare('SELECT COUNT(*) as count FROM users').get();
  if (countRow.count > 0) {
    return; // Already seeded
  }

  console.log('Seeding demo data...');
  const salt = bcrypt.genSaltSync(10);
  const hashedPw = bcrypt.hashSync('password123', salt);

  const demoUsers = [
    {
      username: 'alex_codes',
      email: 'alex@example.com',
      password_hash: hashedPw,
      full_name: 'Alex Rivera',
      bio: 'Full-stack software developer, coffee enthusiast, and open-source contributor. Building clean web apps.',
      avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&q=80'
    },
    {
      username: 'sarah_design',
      email: 'sarah@example.com',
      password_hash: hashedPw,
      full_name: 'Sarah Chen',
      bio: 'UI/UX Designer & Creative Technologist. Obsessed with typography, micro-interactions, and minimalism.',
      avatar_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=250&q=80'
    },
    {
      username: 'david_travels',
      email: 'david@example.com',
      password_hash: hashedPw,
      full_name: 'David Kim',
      bio: 'Digital nomad & landscape photographer. 24 countries and counting! 📸✈️',
      avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=250&q=80'
    },
    {
      username: 'maya_ai',
      email: 'maya@example.com',
      password_hash: hashedPw,
      full_name: 'Maya Patel',
      bio: 'AI researcher and robotics enthusiast. Exploring the intersection of neural networks and human creativity.',
      avatar_url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=250&q=80'
    }
  ];

  const insertUser = db.prepare(`
    INSERT INTO users (username, email, password_hash, full_name, bio, avatar_url)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const userIds = {};
  for (const u of demoUsers) {
    const res = insertUser.run(u.username, u.email, u.password_hash, u.full_name, u.bio, u.avatar_url);
    userIds[u.username] = Number(res.lastInsertRowid);
  }

  // Follow relationships
  const insertFollow = db.prepare('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)');
  insertFollow.run(userIds['alex_codes'], userIds['sarah_design']);
  insertFollow.run(userIds['alex_codes'], userIds['david_travels']);
  insertFollow.run(userIds['sarah_design'], userIds['alex_codes']);
  insertFollow.run(userIds['sarah_design'], userIds['maya_ai']);
  insertFollow.run(userIds['david_travels'], userIds['alex_codes']);
  insertFollow.run(userIds['maya_ai'], userIds['alex_codes']);
  insertFollow.run(userIds['maya_ai'], userIds['sarah_design']);

  // Initial Posts
  const insertPost = db.prepare('INSERT INTO posts (user_id, content, image_url) VALUES (?, ?, ?)');
  const p1 = insertPost.run(
    userIds['alex_codes'],
    'Just finished shipping our new social media project! Built with Express and a responsive modern frontend. Excited to see what everyone thinks! 🚀💻',
    'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80'
  );
  const p2 = insertPost.run(
    userIds['sarah_design'],
    'Working on some new sleek design concepts today. Clean glassmorphism with subtle drop shadows and generous whitespace makes user interfaces feel so effortless. ✨🎨',
    'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=1000&q=80'
  );
  const p3 = insertPost.run(
    userIds['david_travels'],
    'Sunset over the alpine ridge this evening. Never stop exploring the quiet corners of the world. Where is your favorite place to unwind? 🌄🏔️',
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=80'
  );
  const p4 = insertPost.run(
    userIds['maya_ai'],
    'The speed at which intelligent tools are advancing is remarkable. But the human element—our stories, connections, and empathy—will always be at the heart of technology. 🤖❤️',
    ''
  );

  // Likes
  const insertLike = db.prepare('INSERT INTO likes (user_id, post_id) VALUES (?, ?)');
  insertLike.run(userIds['sarah_design'], Number(p1.lastInsertRowid));
  insertLike.run(userIds['david_travels'], Number(p1.lastInsertRowid));
  insertLike.run(userIds['maya_ai'], Number(p1.lastInsertRowid));
  insertLike.run(userIds['alex_codes'], Number(p2.lastInsertRowid));
  insertLike.run(userIds['david_travels'], Number(p2.lastInsertRowid));
  insertLike.run(userIds['alex_codes'], Number(p3.lastInsertRowid));
  insertLike.run(userIds['sarah_design'], Number(p4.lastInsertRowid));

  // Comments
  const insertComment = db.prepare('INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)');
  insertComment.run(Number(p1.lastInsertRowid), userIds['sarah_design'], 'Looks incredible, Alex! Love the modern typography and fast interaction.');
  insertComment.run(Number(p1.lastInsertRowid), userIds['david_travels'], 'Awesome work! Going to be using this a lot.');
  insertComment.run(Number(p2.lastInsertRowid), userIds['alex_codes'], 'That color palette is so crisp! Inspiring work as always.');
  insertComment.run(Number(p3.lastInsertRowid), userIds['maya_ai'], 'Breathtaking view, David! Truly inspiring.');

  console.log('Seed data successfully inserted!');
}

module.exports = {
  db,
  initDb
};

