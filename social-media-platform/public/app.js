/**
 * Pulse — Social Media Platform Client Application
 */

// Application State
const state = {
  token: localStorage.getItem('pulse_token') || null,
  currentUser: null,
  currentFeedTab: 'all', // 'all' | 'following'
  currentView: 'feed',   // 'feed' | 'profile'
  profileUsername: null,
  selectedFile: null,
  selectedImageUrl: null,
};

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', async () => {
  initTheme();
  setupEventListeners();
  await checkAuth();
  loadDemoUsers();
  loadSuggestions();
  navigateTo('feed');
});

// Setup text composer counter and key handlers
function setupEventListeners() {
  const composerText = document.getElementById('composer-text');
  const charCount = document.getElementById('char-count');

  if (composerText) {
    composerText.addEventListener('input', () => {
      const remaining = 600 - composerText.value.length;
      charCount.textContent = remaining;
      charCount.style.color = remaining < 50 ? 'var(--like-color)' : 'var(--text-muted)';
    });
  }
}

// --- API HELPER ---
async function api(endpoint, options = {}) {
  const headers = options.headers || {};
  if (state.token) {
    headers['Authorization'] = `Bearer ${state.token}`;
  }

  // If body is not FormData, default to application/json
  if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(endpoint, {
    ...options,
    headers
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }

  return data;
}

// --- AUTHENTICATION ---
async function checkAuth() {
  if (!state.token) {
    renderAuthUI(null);
    return;
  }

  try {
    const data = await api('/api/auth/me');
    state.currentUser = data.user;
    renderAuthUI(state.currentUser);
  } catch (err) {
    console.warn('Session expired or invalid:', err.message);
    logout(false);
  }
}

function renderAuthUI(user) {
  const sidebarContainer = document.getElementById('sidebar-user-container');
  const headerAuth = document.getElementById('header-auth-buttons');
  const composerAvatar = document.getElementById('composer-avatar');

  if (user) {
    // Left sidebar user card
    sidebarContainer.innerHTML = `
      <div class="user-mini-card" onclick="viewUserProfile('${user.username}')">
        <img src="${user.avatar_url}" alt="${user.username}" class="avatar avatar-sm">
        <div class="user-mini-meta">
          <div class="user-mini-name">${escapeHTML(user.full_name)}</div>
          <div class="user-mini-handle">@${escapeHTML(user.username)}</div>
        </div>
        <button class="user-mini-logout" onclick="event.stopPropagation(); logout();" title="Log Out">
          <i class="fa-solid fa-arrow-right-from-bracket"></i>
        </button>
      </div>
    `;

    // Header buttons
    headerAuth.innerHTML = `
      <button class="btn btn-secondary" onclick="viewUserProfile('${user.username}')">
        <img src="${user.avatar_url}" class="avatar avatar-sm" style="width:24px;height:24px;">
        <span>@${escapeHTML(user.username)}</span>
      </button>
    `;

    if (composerAvatar) {
      composerAvatar.src = user.avatar_url;
    }
  } else {
    // Logged out
    sidebarContainer.innerHTML = `
      <button class="btn btn-primary btn-block" onclick="openAuthModal('login')">
        <i class="fa-solid fa-arrow-right-to-bracket"></i>
        <span>Sign In</span>
      </button>
    `;

    headerAuth.innerHTML = `
      <button class="btn btn-outline" onclick="openAuthModal('login')">Sign In</button>
      <button class="btn btn-primary" onclick="openAuthModal('register')">Sign Up</button>
    `;

    if (composerAvatar) {
      composerAvatar.src = 'https://api.dicebear.com/7.x/bottts/svg?seed=guest';
    }
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const loginInput = document.getElementById('login-identifier').value.trim();
  const password = document.getElementById('login-password').value;

  try {
    const data = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ login: loginInput, password })
    });

    state.token = data.token;
    state.currentUser = data.user;
    localStorage.setItem('pulse_token', data.token);

    closeAuthModal();
    renderAuthUI(data.user);
    showToast(`Welcome back, ${data.user.full_name}! 👋`, 'success');

    // Reload suggestions and feed
    loadSuggestions();
    loadPosts();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const full_name = document.getElementById('reg-name').value.trim();
  const username = document.getElementById('reg-username').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;
  const bio = document.getElementById('reg-bio').value.trim();

  try {
    const data = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ full_name, username, email, password, bio })
    });

    state.token = data.token;
    state.currentUser = data.user;
    localStorage.setItem('pulse_token', data.token);

    closeAuthModal();
    renderAuthUI(data.user);
    showToast(`Account created! Welcome, ${data.user.full_name}! 🎉`, 'success');

    loadSuggestions();
    loadPosts();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function quickLoginAs(username) {
  try {
    const data = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ login: username, password: 'password123' })
    });

    state.token = data.token;
    state.currentUser = data.user;
    localStorage.setItem('pulse_token', data.token);

    renderAuthUI(data.user);
    showToast(`Switched account to @${username} ⚡`, 'info');

    loadSuggestions();
    if (state.currentView === 'profile' && state.profileUsername) {
      loadUserProfile(state.profileUsername);
    } else {
      loadPosts();
    }
  } catch (err) {
    showToast('Failed to quick login: ' + err.message, 'error');
  }
}

function logout(notify = true) {
  state.token = null;
  state.currentUser = null;
  localStorage.removeItem('pulse_token');
  renderAuthUI(null);

  if (notify) {
    showToast('Signed out successfully.', 'info');
  }

  loadSuggestions();
  navigateTo('feed');
}

// --- NAVIGATION & VIEWS ---
function navigateTo(target, param = null) {
  // Update sidebar active classes
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));

  if (target === 'feed') {
    document.getElementById('nav-home')?.classList.add('active');
    document.getElementById('view-title').textContent = 'Home Feed';
    document.getElementById('feed-view').classList.remove('hidden');
    document.getElementById('profile-view').classList.add('hidden');
    state.currentView = 'feed';
    state.currentFeedTab = 'all';
    updateFeedTabButtons();
    loadPosts();
  } else if (target === 'following') {
    if (!state.currentUser) {
      openAuthModal('login');
      return;
    }
    document.getElementById('nav-following')?.classList.add('active');
    document.getElementById('view-title').textContent = 'Following Feed';
    document.getElementById('feed-view').classList.remove('hidden');
    document.getElementById('profile-view').classList.add('hidden');
    state.currentView = 'feed';
    state.currentFeedTab = 'following';
    updateFeedTabButtons();
    loadPosts();
  } else if (target === 'my-profile') {
    if (!state.currentUser) {
      openAuthModal('login');
      return;
    }
    document.getElementById('nav-profile')?.classList.add('active');
    viewUserProfile(state.currentUser.username);
  } else if (target === 'user-profile') {
    viewUserProfile(param);
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function switchFeedTab(tab) {
  if (tab === 'following' && !state.currentUser) {
    openAuthModal('login');
    return;
  }
  state.currentFeedTab = tab;
  updateFeedTabButtons();
  loadPosts();
}

function updateFeedTabButtons() {
  document.querySelectorAll('.feed-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === state.currentFeedTab);
  });
}

function focusComposer() {
  if (!state.currentUser) {
    openAuthModal('login');
    return;
  }
  navigateTo('feed');
  setTimeout(() => {
    const textarea = document.getElementById('composer-text');
    if (textarea) {
      textarea.focus();
      textarea.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, 100);
}

// --- POST CREATION & COMPOSER ---
function handleFileSelect(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    showToast('Image size cannot exceed 5MB', 'error');
    return;
  }

  state.selectedFile = file;
  state.selectedImageUrl = null;

  const reader = new FileReader();
  reader.onload = (e) => {
    const preview = document.getElementById('image-preview');
    const container = document.getElementById('image-preview-container');
    preview.src = e.target.result;
    container.classList.remove('hidden');
  };
  reader.readAsDataURL(file);
}

function promptImageUrl() {
  const url = prompt('Enter public image URL (JPEG, PNG, WebP, GIF):');
  if (url && url.trim()) {
    state.selectedImageUrl = url.trim();
    state.selectedFile = null;
    const preview = document.getElementById('image-preview');
    const container = document.getElementById('image-preview-container');
    preview.src = state.selectedImageUrl;
    container.classList.remove('hidden');
  }
}

function clearImageAttachment() {
  state.selectedFile = null;
  state.selectedImageUrl = null;
  const fileInput = document.getElementById('composer-file-input');
  if (fileInput) fileInput.value = '';
  document.getElementById('image-preview-container').classList.add('hidden');
}

async function createPost() {
  if (!state.currentUser) {
    openAuthModal('login');
    return;
  }

  const textInput = document.getElementById('composer-text');
  const content = textInput.value.trim();
  const publishBtn = document.getElementById('publish-btn');

  if (!content && !state.selectedFile && !state.selectedImageUrl) {
    showToast('Please type some text or attach an image.', 'error');
    return;
  }

  try {
    publishBtn.disabled = true;
    publishBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Posting...';

    let resData;
    if (state.selectedFile) {
      const formData = new FormData();
      formData.append('content', content);
      formData.append('image', state.selectedFile);

      resData = await api('/api/posts', {
        method: 'POST',
        body: formData
      });
    } else {
      resData = await api('/api/posts', {
        method: 'POST',
        body: JSON.stringify({
          content,
          image_url: state.selectedImageUrl || ''
        })
      });
    }

    // Reset composer
    textInput.value = '';
    document.getElementById('char-count').textContent = '600';
    clearImageAttachment();
    showToast('Post published to Pulse! 🚀', 'success');

    // Reload feed
    loadPosts();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    publishBtn.disabled = false;
    publishBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i><span>Post</span>';
  }
}

// --- POSTS STREAM & INTERACTIONS ---
async function loadPosts() {
  const container = document.getElementById('posts-stream');
  container.innerHTML = `
    <div class="stream-loader">
      <i class="fa-solid fa-circle-notch fa-spin"></i>
      <span>Loading latest posts...</span>
    </div>
  `;

  try {
    const endpoint = state.currentFeedTab === 'following'
      ? '/api/posts?feed=following'
      : '/api/posts?feed=all';

    const data = await api(endpoint);
    renderPostsStream(data.posts, container);
  } catch (err) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <h3>Failed to load posts</h3>
        <p>${escapeHTML(err.message)}</p>
      </div>
    `;
  }
}

function renderPostsStream(posts, targetContainer) {
  if (!posts || posts.length === 0) {
    targetContainer.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-comments"></i>
        <h3>No posts yet</h3>
        <p>${state.currentFeedTab === 'following' ? "You aren't following anyone yet or they haven't posted. Check out suggested users to follow!" : 'Be the first person to share a post!'}</p>
      </div>
    `;
    return;
  }

  targetContainer.innerHTML = posts.map(post => renderPostCardHtml(post)).join('');
}

function renderPostCardHtml(post) {
  const isLikedClass = post.is_liked ? 'liked' : '';
  const heartIcon = post.is_liked ? 'fa-solid fa-heart' : 'fa-regular fa-heart';
  const timeAgo = formatTimeAgo(post.created_at);

  return `
    <article class="post-card" id="post-${post.id}">
      <div class="post-header">
        <div class="post-author-info" onclick="viewUserProfile('${escapeHTML(post.author.username)}')">
          <img src="${post.author.avatar_url || 'https://api.dicebear.com/7.x/bottts/svg?seed=' + post.author.username}" alt="${escapeHTML(post.author.username)}" class="avatar avatar-md">
          <div>
            <span class="post-author-name">${escapeHTML(post.author.full_name)}</span>
            <span class="post-author-handle">@${escapeHTML(post.author.username)}</span>
            <span class="post-meta-dot">•</span>
            <span class="post-time">${timeAgo}</span>
          </div>
        </div>

        ${post.is_mine ? `
          <button class="post-delete-btn" onclick="deletePost(${post.id})" title="Delete post">
            <i class="fa-regular fa-trash-can"></i>
          </button>
        ` : ''}
      </div>

      <div class="post-body">
        <div class="post-content">${escapeHTML(post.content)}</div>
        ${post.image_url ? `
          <div class="post-media-container">
            <img src="${post.image_url}" alt="Post attachment" loading="lazy" onclick="window.open('${post.image_url}', '_blank')">
          </div>
        ` : ''}
      </div>

      <div class="post-actions">
        <button class="action-btn like-btn ${isLikedClass}" id="like-btn-${post.id}" onclick="toggleLike(${post.id})">
          <i class="${heartIcon}"></i>
          <span id="like-count-${post.id}">${post.likes_count}</span>
        </button>

        <button class="action-btn comment-btn" onclick="toggleComments(${post.id})">
          <i class="fa-regular fa-comment"></i>
          <span id="comment-count-${post.id}">${post.comments_count}</span>
        </button>
      </div>

      <!-- Hidden Comments Drawer -->
      <div class="comments-section hidden" id="comments-section-${post.id}">
        <div class="comments-list" id="comments-list-${post.id}">
          <div class="stream-loader"><i class="fa-solid fa-circle-notch fa-spin"></i></div>
        </div>

        <form class="comment-form" onsubmit="submitComment(event, ${post.id})">
          <input type="text" class="comment-input" id="comment-input-${post.id}" placeholder="Write a comment..." maxlength="300" required>
          <button type="submit" class="comment-submit-btn" title="Send comment">
            <i class="fa-solid fa-paper-plane"></i>
          </button>
        </form>
      </div>
    </article>
  `;
}

// Like Toggle Action
async function toggleLike(postId) {
  if (!state.currentUser) {
    openAuthModal('login');
    return;
  }

  const likeBtn = document.getElementById(`like-btn-${postId}`);
  const countSpan = document.getElementById(`like-count-${postId}`);

  try {
    const data = await api(`/api/posts/${postId}/like`, { method: 'POST' });

    countSpan.textContent = data.likes_count;
    if (data.liked) {
      likeBtn.classList.add('liked');
      likeBtn.querySelector('i').className = 'fa-solid fa-heart';
    } else {
      likeBtn.classList.remove('liked');
      likeBtn.querySelector('i').className = 'fa-regular fa-heart';
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// Delete Post
async function deletePost(postId) {
  if (!confirm('Are you sure you want to delete this post?')) return;

  try {
    await api(`/api/posts/${postId}`, { method: 'DELETE' });
    const postEl = document.getElementById(`post-${postId}`);
    if (postEl) {
      postEl.style.transition = 'opacity 0.3s, transform 0.3s';
      postEl.style.opacity = '0';
      postEl.style.transform = 'translateY(-10px)';
      setTimeout(() => postEl.remove(), 300);
    }
    showToast('Post deleted.', 'info');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// Comments Toggle and List
async function toggleComments(postId) {
  const section = document.getElementById(`comments-section-${postId}`);
  if (!section) return;

  if (section.classList.contains('hidden')) {
    section.classList.remove('hidden');
    loadComments(postId);
  } else {
    section.classList.add('hidden');
  }
}

async function loadComments(postId) {
  const list = document.getElementById(`comments-list-${postId}`);
  try {
    const data = await api(`/api/posts/${postId}/comments`);
    if (data.comments.length === 0) {
      list.innerHTML = `<p style="font-size:12px;color:var(--text-muted);text-align:center;padding:8px 0;">No comments yet. Start the conversation!</p>`;
      return;
    }

    list.innerHTML = data.comments.map(c => `
      <div class="comment-item" id="comment-${c.id}">
        <img src="${c.user.avatar_url || 'https://api.dicebear.com/7.x/bottts/svg?seed=' + c.user.username}" class="avatar avatar-sm" onclick="viewUserProfile('${escapeHTML(c.user.username)}')">
        <div class="comment-bubble">
          <div class="comment-top">
            <span class="comment-user" onclick="viewUserProfile('${escapeHTML(c.user.username)}')">${escapeHTML(c.user.full_name)}</span>
            <span class="comment-time">${formatTimeAgo(c.created_at)}</span>
            ${c.is_mine ? `
              <button class="comment-delete-btn" onclick="deleteComment(${c.id}, ${postId})" title="Delete comment">
                <i class="fa-solid fa-trash-can"></i>
              </button>
            ` : ''}
          </div>
          <div class="comment-text">${escapeHTML(c.content)}</div>
        </div>
      </div>
    `).join('');
  } catch (err) {
    list.innerHTML = `<p style="font-size:12px;color:var(--like-color);">Failed to load comments</p>`;
  }
}

async function submitComment(e, postId) {
  e.preventDefault();
  if (!state.currentUser) {
    openAuthModal('login');
    return;
  }

  const input = document.getElementById(`comment-input-${postId}`);
  const content = input.value.trim();
  if (!content) return;

  try {
    const data = await api(`/api/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content })
    });

    input.value = '';
    // Update count
    const countSpan = document.getElementById(`comment-count-${postId}`);
    if (countSpan) countSpan.textContent = data.comments_count;

    // Reload comments
    loadComments(postId);
    showToast('Comment posted! 💬', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteComment(commentId, postId) {
  if (!confirm('Delete this comment?')) return;

  try {
    const data = await api(`/api/comments/${commentId}`, { method: 'DELETE' });
    const countSpan = document.getElementById(`comment-count-${postId}`);
    if (countSpan) countSpan.textContent = data.comments_count;

    const commentEl = document.getElementById(`comment-${commentId}`);
    if (commentEl) commentEl.remove();

    showToast('Comment deleted.', 'info');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// --- USER PROFILE VIEW ---
async function viewUserProfile(username) {
  state.currentView = 'profile';
  state.profileUsername = username;

  document.getElementById('feed-view').classList.add('hidden');
  document.getElementById('profile-view').classList.remove('hidden');
  document.getElementById('view-title').textContent = `@${username}`;

  await loadUserProfile(username);
}

async function loadUserProfile(username) {
  const headerCard = document.getElementById('profile-header');
  const postsStream = document.getElementById('profile-posts-stream');

  headerCard.innerHTML = `<div class="stream-loader"><i class="fa-solid fa-circle-notch fa-spin"></i><span>Loading profile...</span></div>`;
  postsStream.innerHTML = '';

  try {
    const { user } = await api(`/api/users/${username}`);
    const isMe = state.currentUser && state.currentUser.id === user.id;

    headerCard.innerHTML = `
      <div class="profile-banner">
        <button class="profile-banner-back-btn" onclick="navigateTo('feed')" title="Back to feed">
          <i class="fa-solid fa-arrow-left"></i>
        </button>
      </div>
      <div class="profile-details">
        <div class="profile-avatar-row">
          <img src="${user.avatar_url || 'https://api.dicebear.com/7.x/bottts/svg?seed=' + user.username}" alt="${escapeHTML(user.username)}" class="avatar avatar-xl profile-avatar">
          
          <div class="profile-actions">
            ${isMe ? `
              <button class="btn btn-secondary" onclick="openEditProfileModal()">
                <i class="fa-solid fa-pen"></i>
                <span>Edit Profile</span>
              </button>
            ` : `
              <button class="btn btn-primary btn-follow ${user.is_following ? 'following' : ''}" id="profile-follow-btn" onclick="toggleFollow(${user.id}, this)">
                <span>${user.is_following ? 'Following' : 'Follow'}</span>
              </button>
            `}
          </div>
        </div>

        <h1 class="profile-name">${escapeHTML(user.full_name)}</h1>
        <div class="profile-username">@${escapeHTML(user.username)}</div>

        <p class="profile-bio">${escapeHTML(user.bio || 'No bio yet.')}</p>

        <div class="profile-stats">
          <div class="profile-stat-item" onclick="showUsersModal(${user.id}, 'following', '${escapeHTML(user.username)}')">
            <strong id="profile-following-count">${user.following_count}</strong> Following
          </div>
          <div class="profile-stat-item" onclick="showUsersModal(${user.id}, 'followers', '${escapeHTML(user.username)}')">
            <strong id="profile-followers-count">${user.followers_count}</strong> Followers
          </div>
          <div class="profile-stat-item">
            <strong>${user.posts_count}</strong> Posts
          </div>
        </div>
      </div>
    `;

    document.getElementById('profile-tab-post-count').textContent = user.posts_count;

    // Load user's posts
    const { posts } = await api(`/api/posts?username=${username}`);
    renderPostsStream(posts, postsStream);
  } catch (err) {
    headerCard.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-user-xmark"></i>
        <h3>User not found</h3>
        <p>${escapeHTML(err.message)}</p>
      </div>
    `;
  }
}

// Follow / Unfollow Toggle
async function toggleFollow(targetUserId, btnElement) {
  if (!state.currentUser) {
    openAuthModal('login');
    return;
  }

  try {
    const data = await api(`/api/users/${targetUserId}/follow`, { method: 'POST' });

    if (btnElement) {
      if (data.is_following) {
        btnElement.classList.add('following');
        btnElement.innerHTML = '<span>Following</span>';
      } else {
        btnElement.classList.remove('following');
        btnElement.innerHTML = '<span>Follow</span>';
      }
    }

    // If profile header is open, update counts
    const followerCountSpan = document.getElementById('profile-followers-count');
    if (followerCountSpan) {
      followerCountSpan.textContent = data.followers_count;
    }

    showToast(data.is_following ? 'Followed user! 🤝' : 'Unfollowed user.', 'info');
    loadSuggestions();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// --- MODALS (FOLLOWERS / FOLLOWING LIST) ---
async function showUsersModal(userId, type, username) {
  const modal = document.getElementById('users-list-modal');
  const title = document.getElementById('users-list-title');
  const content = document.getElementById('users-modal-content');

  title.textContent = type === 'followers' ? `@${username}'s Followers` : `@${username} is Following`;
  content.innerHTML = `<div class="stream-loader"><i class="fa-solid fa-circle-notch fa-spin"></i></div>`;
  modal.classList.remove('hidden');

  try {
    const data = await api(`/api/users/${userId}/${type}`);
    const list = type === 'followers' ? data.followers : data.following;

    if (!list || list.length === 0) {
      content.innerHTML = `<p style="text-align:center;color:var(--text-muted);padding:20px;">No users found in this list.</p>`;
      return;
    }

    content.innerHTML = list.map(u => `
      <div class="suggestion-item" style="padding:8px 0;border-bottom:1px solid var(--border-color);">
        <div class="suggestion-info" onclick="closeUsersListModal(); viewUserProfile('${escapeHTML(u.username)}')">
          <img src="${u.avatar_url || 'https://api.dicebear.com/7.x/bottts/svg?seed=' + u.username}" class="avatar avatar-md">
          <div class="suggestion-text">
            <div class="suggestion-name">${escapeHTML(u.full_name)}</div>
            <div class="suggestion-handle">@${escapeHTML(u.username)}</div>
          </div>
        </div>
        ${(!u.is_me && state.currentUser) ? `
          <button class="btn btn-secondary btn-follow ${u.is_following ? 'following' : ''}" onclick="toggleFollow(${u.id}, this)">
            <span>${u.is_following ? 'Following' : 'Follow'}</span>
          </button>
        ` : ''}
      </div>
    `).join('');
  } catch (err) {
    content.innerHTML = `<p style="color:var(--like-color);text-align:center;">Failed to load user list.</p>`;
  }
}

function closeUsersListModal() {
  document.getElementById('users-list-modal').classList.add('hidden');
}

// --- EDIT PROFILE MODAL ---
function openEditProfileModal() {
  if (!state.currentUser) return;
  document.getElementById('edit-fullname').value = state.currentUser.full_name;
  document.getElementById('edit-bio').value = state.currentUser.bio || '';
  document.getElementById('edit-avatar').value = state.currentUser.avatar_url || '';
  document.getElementById('edit-profile-modal').classList.remove('hidden');
}

function closeEditProfileModal() {
  document.getElementById('edit-profile-modal').classList.add('hidden');
}

async function handleUpdateProfile(e) {
  e.preventDefault();
  const full_name = document.getElementById('edit-fullname').value.trim();
  const bio = document.getElementById('edit-bio').value.trim();
  const avatar_url = document.getElementById('edit-avatar').value.trim();

  try {
    const data = await api('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify({ full_name, bio, avatar_url })
    });

    state.currentUser = data.user;
    closeEditProfileModal();
    renderAuthUI(data.user);
    showToast('Profile updated successfully! ✨', 'success');

    if (state.currentView === 'profile') {
      loadUserProfile(data.user.username);
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// --- SIDEBAR WIDGETS ---
async function loadDemoUsers() {
  const container = document.getElementById('demo-users-list');
  try {
    const data = await api('/api/auth/demo-users');
    container.innerHTML = data.users.map(u => `
      <div class="demo-user-chip" onclick="quickLoginAs('${escapeHTML(u.username)}')">
        <img src="${u.avatar_url}" class="avatar avatar-sm">
        <div class="demo-chip-info">
          <div class="demo-chip-name">${escapeHTML(u.full_name)}</div>
          <div class="demo-chip-user">@${escapeHTML(u.username)}</div>
        </div>
        <span class="demo-chip-action">Switch</span>
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = `<span style="font-size:12px;color:var(--text-muted);">Failed to load demo accounts</span>`;
  }
}

async function loadSuggestions() {
  const container = document.getElementById('suggestions-list');
  try {
    const data = await api('/api/users/suggestions/list');
    if (!data.suggestions || data.suggestions.length === 0) {
      container.innerHTML = `<span style="font-size:13px;color:var(--text-muted);">You're following everyone or no other users exist yet!</span>`;
      return;
    }

    container.innerHTML = data.suggestions.map(u => `
      <div class="suggestion-item">
        <div class="suggestion-info" onclick="viewUserProfile('${escapeHTML(u.username)}')">
          <img src="${u.avatar_url || 'https://api.dicebear.com/7.x/bottts/svg?seed=' + u.username}" class="avatar avatar-sm">
          <div class="suggestion-text">
            <div class="suggestion-name">${escapeHTML(u.full_name)}</div>
            <div class="suggestion-handle">@${escapeHTML(u.username)}</div>
          </div>
        </div>
        <button class="btn btn-secondary btn-follow" onclick="toggleFollow(${u.id}, this)">
          <span>Follow</span>
        </button>
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = `<span style="font-size:12px;color:var(--text-muted);">Could not load suggestions</span>`;
  }
}

// --- AUTH MODAL TAB SWITCHING ---
function openAuthModal(tab = 'login') {
  document.getElementById('auth-modal').classList.remove('hidden');
  switchAuthTab(tab);
}

function closeAuthModal() {
  document.getElementById('auth-modal').classList.add('hidden');
}

function switchAuthTab(tab) {
  const loginTab = document.getElementById('tab-login');
  const regTab = document.getElementById('tab-register');
  const loginForm = document.getElementById('login-form');
  const regForm = document.getElementById('register-form');

  if (tab === 'login') {
    loginTab.classList.add('active');
    regTab.classList.remove('active');
    loginForm.classList.remove('hidden');
    regForm.classList.add('hidden');
  } else {
    loginTab.classList.remove('active');
    regTab.classList.add('active');
    loginForm.classList.add('hidden');
    regForm.classList.remove('hidden');
  }
}

// --- THEME TOGGLE (DARK / LIGHT) ---
function initTheme() {
  const savedTheme = localStorage.getItem('pulse_theme') || 'light';
  applyTheme(savedTheme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const newTheme = current === 'dark' ? 'light' : 'dark';
  applyTheme(newTheme);
  localStorage.setItem('pulse_theme', newTheme);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const themeBtn = document.getElementById('theme-btn');
  if (themeBtn) {
    themeBtn.innerHTML = theme === 'dark'
      ? '<i class="fa-solid fa-sun"></i>'
      : '<i class="fa-solid fa-moon"></i>';
  }
}

// --- TOAST NOTIFICATIONS ---
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  let icon = 'fa-solid fa-circle-info';
  if (type === 'success') icon = 'fa-solid fa-circle-check';
  if (type === 'error') icon = 'fa-solid fa-circle-exclamation';

  toast.innerHTML = `
    <i class="${icon}"></i>
    <span>${escapeHTML(message)}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3800);
}

// --- HELPERS ---
function escapeHTML(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatTimeAgo(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 30) return 'Just now';
  if (diffInSeconds < 60) return `${diffInSeconds}s ago`;

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays}d ago`;

  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

