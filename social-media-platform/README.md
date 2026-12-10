# ⚡ Pulse — Mini Social Media Platform

A full-stack, responsive mini social media web application built with **HTML, CSS, JavaScript**, **Express.js**, and **SQLite**.

---

## 🌟 Features

### 1. User Profiles
- **Profile Header & Badges**: Displays full name, username, bio, avatar, post count, followers count, and following count.
- **Profile Actions**:
  - **Edit Profile**: Update your display name, bio, and custom avatar URL in real time.
  - **View Any User**: Click on any username or avatar in the feed, comments, or recommendations to jump into their profile.
  - **Follow / Unfollow**: Follow or unfollow directly from any user's profile or card.
  - **Followers & Following Modals**: Click on the followers or following counts to see an interactive list of users with follow toggles.

### 2. Posts & Comments
- **Rich Post Composer**:
  - Text posts with live 600-character counter.
  - Image attachments: upload local images (via `multer`) or paste any image URL with instant preview.
- **Feed Filtering**:
  - **Explore All**: Global chronological stream of posts across the platform.
  - **Following Feed**: Personalized stream displaying only posts from users you follow.
- **Post Management**:
  - Authors can delete their own posts.
  - Relative timestamps ("Just now", "5m ago", "2h ago", etc.).
- **Interactive Comments**:
  - Expandable comment section beneath every post.
  - Add comments instantly with dynamic counter updates.
  - Authors can delete their comments.

### 3. Like & Follow System
- **Like System**:
  - One-click heart toggle on posts with smooth micro-animation.
  - Real-time like counter updates.
  - Persistent like state saved in the database.
- **Follow System**:
  - Follow and unfollow users across the platform.
  - "Who to follow" suggestion widget in the right sidebar.
  - Interactive "1-Click Demo Accounts" switcher to instantly test interactions between different users.

### 4. Database & Storage
- **SQLite Database** (`social_app.db`):
  - `users`: id, username, email, password_hash, full_name, bio, avatar_url, created_at
  - `posts`: id, user_id, content, image_url, created_at
  - `comments`: id, post_id, user_id, content, created_at
  - `likes`: id, user_id, post_id, created_at (UNIQUE constraint prevents duplicate likes)
  - `follows`: id, follower_id, following_id, created_at (UNIQUE constraint prevents duplicate follows)
- Pre-seeded with 4 active sample accounts, rich posts, likes, and comments for instant exploration.

### 5. Design & UI/UX
- **Dark & Light Mode**: Toggle between dark and light themes with preference saved in `localStorage`.
- **Responsive 3-Column Layout**: Left sidebar navigation, central feed, and right sidebar widgets (collapses cleanly on tablet and mobile).
- **Toast Notifications**: Clean animated feedback on likes, follows, comments, and logins.

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)

### Running the App
1. Open terminal in the project directory:
   ```bash
   npm start
   ```
2. Open your web browser and navigate to:
   ```
   http://localhost:3000
   ```

---

## 👥 Seeded Demo Accounts

All seeded accounts use password: `password123`

| Full Name | Username | Bio |
| :--- | :--- | :--- |
| **Alex Rivera** | `alex_codes` | Full-stack software developer, coffee enthusiast, and open-source contributor. |
| **Sarah Chen** | `sarah_design` | UI/UX Designer & Creative Technologist. Obsessed with typography & minimalism. |
| **David Kim** | `david_travels` | Digital nomad & landscape photographer. 24 countries and counting! 📸✈️ |
| **Maya Patel** | `maya_ai` | AI researcher exploring neural networks and human creativity. 🤖❤️ |

> **Pro Tip**: Use the **"1-Click Demo Accounts"** widget in the right sidebar to switch between users in one click without re-typing credentials!

---

## 📡 REST API Reference

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Create a new account (`username`, `email`, `password`, `full_name`, `bio`)
- `POST /api/auth/login` — Sign in (`login`, `password`)
- `GET /api/auth/me` — Get current logged-in user details & stats
- `PUT /api/auth/profile` — Update current user profile (`full_name`, `bio`, `avatar_url`)
- `GET /api/auth/demo-users` — List demo accounts for fast switching

### Posts (`/api/posts`)
- `GET /api/posts` — Get post stream (Query params: `feed=all|following`, `username=...`)
- `POST /api/posts` — Create a new post (`content`, optional `image` file or `image_url`)
- `DELETE /api/posts/:id` — Delete post (author only)
- `POST /api/posts/:id/like` — Toggle like / unlike on post

### Comments (`/api`)
- `GET /api/posts/:postId/comments` — Retrieve all comments for a post
- `POST /api/posts/:postId/comments` — Post a new comment (`content`)
- `DELETE /api/comments/:id` — Delete a comment (comment author or post owner)

### Users & Follows (`/api/users`)
- `GET /api/users/:username` — Get user profile and follower metrics
- `POST /api/users/:id/follow` — Toggle follow / unfollow
- `GET /api/users/:id/followers` — List of followers
- `GET /api/users/:id/following` — List of followed users
- `GET /api/users/suggestions/list` — Suggested users to follow

