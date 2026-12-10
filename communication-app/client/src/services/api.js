const BASE_URL = '/api';

const getHeaders = (isMultipart = false) => {
  const headers = {};
  const token = localStorage.getItem('syncsphere_token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (!isMultipart) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
};

export const api = {
  // Auth
  async register(name, email, password) {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ name, email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to register');
    return data;
  },

  async login(email, password) {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to login');
    return data;
  },

  async getMe() {
    const res = await fetch(`${BASE_URL}/auth/me`, {
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch user');
    return data;
  },

  async updateProfile(updates) {
    const res = await fetch(`${BASE_URL}/auth/profile`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(updates)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update profile');
    return data;
  },

  async guestJoin(name) {
    const res = await fetch(`${BASE_URL}/auth/guest`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ name })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to join as guest');
    return data;
  },

  // Meetings
  async createMeeting({ title, description, accessType, passcode }) {
    const res = await fetch(`${BASE_URL}/meetings`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ title, description, accessType, passcode })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create meeting');
    return data;
  },

  async getMeeting(code) {
    const res = await fetch(`${BASE_URL}/meetings/${code}`, {
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Meeting not found');
    return data;
  },

  async verifyMeetingAccess(code, passcode) {
    const res = await fetch(`${BASE_URL}/meetings/${code}/verify-access`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ passcode })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to verify meeting access');
    return data;
  },

  async getUserMeetings() {
    const res = await fetch(`${BASE_URL}/meetings/user/history`, {
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch history');
    return data;
  },

  async endMeeting(code) {
    const res = await fetch(`${BASE_URL}/meetings/${code}/end`, {
      method: 'POST',
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to end meeting');
    return data;
  },

  // Files
  async uploadFile(roomId, file) {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`${BASE_URL}/files/upload/${roomId}`, {
      method: 'POST',
      headers: getHeaders(true),
      body: formData
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed');
    return data;
  },

  async getRoomFiles(roomId) {
    const res = await fetch(`${BASE_URL}/files/room/${roomId}`, {
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch files');
    return data;
  },

  getDownloadUrl(fileId) {
    return `${BASE_URL}/files/download/${fileId}`;
  },

  // Messages
  async getRoomMessages(roomId) {
    const res = await fetch(`${BASE_URL}/messages/room/${roomId}`, {
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch messages');
    return data;
  },

  // ICE config
  async getRtcConfig() {
    try {
      const res = await fetch(`${BASE_URL}/rtc-config`);
      const data = await res.json();
      return data.iceServers;
    } catch {
      return [{ urls: 'stun:stun.l.google.com:19302' }];
    }
  }
};
