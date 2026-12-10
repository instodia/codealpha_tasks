# SyncSphere — Real-Time Communication & Collaboration Platform

SyncSphere is a full-stack real-time collaboration SaaS platform uniting multi-party WebRTC video conferencing, screen sharing, an interactive multi-user whiteboard, in-room file sharing, and instant team chat in one cohesive workspace.

Inspired by the polished usability of Google Meet, Discord, and Microsoft Teams, SyncSphere features a custom dark-slate aesthetic, zero-overflow responsive design, and production-ready real-time communication.

---

## Key Features

### 1. Multi-User Video & Audio Conferencing
- **Ultra-Low Latency WebRTC**: Direct peer-to-peer audio and video transmission encrypted end-to-end via DTLS-SRTP.
- **Dynamic Responsive Grid**: Auto-adjusts video layouts for 1, 2, 3, 4, and 6+ participants across all screen widths (320px to 4K).
- **Mute & Camera Controls**: Toggle audio and video dynamically with live status icons and avatar wave fallbacks.
- **Active Speaker Highlighting**: Audio level analysis using the Web Audio API (`AnalyserNode`) detects active speech and highlights the active speaker's video tile in real time.
- **Audio/Video Device Selector**: Dynamically select microphones, cameras, and speakers with an animated input level volume test meter.

### 2. Native Screen Sharing
- **Screen Capture API**: Capture full monitors, application windows, or browser tabs.
- **Seamless WebRTC Track Replacement**: Employs `RTCRtpSender.replaceTrack()` to switch between camera and screen share without tearing down or renegotiating peer connections.
- **Presentation Spotlight**: Automatically switches the view for all remote participants when someone begins sharing their screen.

### 3. Real-Time Collaborative Whiteboard
- **Normalized Vector Sync**: Drawing coordinates are mapped between 0.0 and 1.0, ensuring identical rendering across smartphones, tablets, laptops, and ultra-wide monitors.
- **Drawing Tools**: Freehand pen with smooth curves, straight line, rectangle, circle/ellipse, text annotations, and eraser.
- **Color Palette & Stroke Width**: Presets, custom color picker, and dynamic stroke slider.
- **Room Undo & Clear**: Synchronized undo stack and room-wide clear canvas with confirmation.
- **PNG Snapshot Export**: Download whiteboard canvases with one click.
- **Live Peer Cursors**: See collaborator cursors and display names move across the canvas in real time.

### 4. Secure In-Room File Sharing
- **Drag-and-Drop Dropzone**: Upload PDFs, spreadsheets, images, and archives up to 25MB.
- **Secure File Storage**: Files are sanitized with cryptographically randomized filenames to prevent directory traversal and file path discovery.
- **Real-Time Notification**: Socket.IO broadcasts instant download cards to all meeting participants upon upload.
- **Protected Downloads**: Downloads stream through a secure REST endpoint with appropriate `Content-Disposition` headers.

### 5. Meeting Room Management & Security
- **Meeting Access Types**:
  - **Public**: Direct join via meeting link or room code.
  - **Passcode Protected**: 4+ digit PIN encrypted with bcrypt.
  - **Waiting Room Lobby**: Host receives instant requests to admit or decline applicants before they enter the call.
- **Host Moderation**: Hosts can remotely mute noisy participants, remove disruptive users, or end the meeting for everyone.
- **Dual-Driver Persistence**: Runs zero-setup out of the box using an atomic embedded store, with native support for MongoDB when `MONGODB_URI` is provided.

---

## Technology Stack

- **Frontend**: React 18, Vite, Lucide Icons, HTML5 2D Canvas API, Web Audio API, WebRTC Screen Capture API.
- **Backend**: Node.js, Express.js, Socket.IO v4, Helmet, CORS, Express-Rate-Limit.
- **Security & Auth**: JWT (JSON Web Tokens), bcryptjs password hashing, Multer file upload filtering.
- **Real-Time Signaling**: WebRTC Mesh topology with Google STUN servers (`stun:stun.l.google.com:19302`) and configurable TURN server support.

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) v18.0.0 or higher.
- npm v9 or higher.

### Installation

1. **Clone the repository**:
   ```bash
   git clone <repo-url>
   cd communication-app
   ```

2. **Install all dependencies**:
   ```bash
   npm install
   npm install --prefix client
   ```

3. **Configure Environment Variables**:
   Copy the example environment file:
   ```bash
   cp .env.example .env
   ```
   *(On Windows Command Prompt: `copy .env.example .env`)*

4. **Build Client Production Assets**:
   ```bash
   npm run build
   ```

5. **Start the Platform**:
   ```bash
   npm start
   ```
   The application will start on **`http://localhost:5000`**.

---

## Development Mode

For hot-module reloading on both backend and frontend concurrently:
```bash
npm run dev
```
- **Frontend (Vite HMR)**: `http://localhost:5173`
- **Backend API & WebSocket**: `http://localhost:5000`

---

## Running the Automated Test Suite

SyncSphere includes a comprehensive automated test suite verifying health checks, authentication, password hashing, room creation, passcode locks, and Socket.IO real-time signaling/chat/whiteboard:

```bash
npm test
```

---

## Production Deployment & STUN / TURN Configuration

### STUN / TURN Traversal
While WebRTC peers on the same local network or open NAT connect directly using public STUN servers, clients behind symmetric firewalls or enterprise NAT require a TURN (Traversal Using Relays around NAT) server.

In your production `.env` file, supply your TURN server details:
```env
TURN_URL=turn:turn.yourdomain.com:3478
TURN_USERNAME=your_turn_user
TURN_CREDENTIAL=your_turn_secret_password
```

### Production Checklist
1. Set `NODE_ENV=production`.
2. Generate a long, cryptographically random `JWT_SECRET`.
3. Terminate TLS/HTTPS via reverse proxy (e.g., Nginx, Caddy, Cloudflare) because browsers strictly require HTTPS to access `navigator.mediaDevices.getUserMedia` and `getDisplayMedia` in production.

---

## License
MIT
