import assert from 'assert';
import http from 'http';
import { app, server, io } from '../server/index.js';
import { io as ClientIO } from 'socket.io-client';

const PORT = 5099;

const runTests = async () => {
  console.log('--- Starting SyncSphere Automated Integration & API Test Suite ---');
  let PORT = 5000;

  try {
    if (!server.listening) {
      PORT = 5099;
      await new Promise((resolve) => {
        server.listen(PORT, () => {
          console.log(`[TEST] Test server listening on http://localhost:${PORT}`);
          resolve();
        });
      });
    } else {
      PORT = server.address().port;
      console.log(`[TEST] Server already listening on port ${PORT}`);
    }

    const BASE = `http://localhost:${PORT}/api`;

    // 2. Health Check
    console.log('[TEST 1] Checking /api/health...');
    const healthRes = await fetch(`${BASE}/health`);
    assert.strictEqual(healthRes.status, 200);
    const healthData = await healthRes.json();
    assert.strictEqual(healthData.status, 'online');
    console.log('✓ Health check passed');

    // 3. STUN/TURN RTC Configuration
    console.log('[TEST 2] Checking /api/rtc-config...');
    const rtcRes = await fetch(`${BASE}/rtc-config`);
    assert.strictEqual(rtcRes.status, 200);
    const rtcData = await rtcRes.json();
    assert(Array.isArray(rtcData.iceServers));
    assert(rtcData.iceServers.length > 0);
    console.log('✓ RTC ICE configuration passed');

    // 4. User Registration
    console.log('[TEST 3] Testing user registration...');
    const testEmail = `test_${Date.now()}@syncsphere.local`;
    const regRes = await fetch(`${BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Sarah Connor',
        email: testEmail,
        password: 'securepassword123'
      })
    });
    assert.strictEqual(regRes.status, 201);
    const regData = await regRes.json();
    assert(regData.token, 'Token must be returned on registration');
    assert.strictEqual(regData.user.name, 'Sarah Connor');
    const token = regData.token;
    console.log('✓ User registration passed');

    // 5. Duplicate Email Rejection
    console.log('[TEST 4] Testing duplicate registration rejection...');
    const dupRes = await fetch(`${BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Imposter',
        email: testEmail,
        password: 'password123'
      })
    });
    assert.strictEqual(dupRes.status, 409);
    console.log('✓ Duplicate email prevented (409)');

    // 6. User Login
    console.log('[TEST 5] Testing user login...');
    const loginRes = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: 'securepassword123'
      })
    });
    assert.strictEqual(loginRes.status, 200);
    const loginData = await loginRes.json();
    assert(loginData.token);
    console.log('✓ User login passed');

    // 7. Invalid Password Login
    console.log('[TEST 6] Testing invalid password rejection...');
    const badLoginRes = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: 'wrongpassword'
      })
    });
    assert.strictEqual(badLoginRes.status, 401);
    console.log('✓ Bad password rejected (401)');

    // 8. Authenticated Profile Fetch
    console.log('[TEST 7] Testing GET /api/auth/me...');
    const meRes = await fetch(`${BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.strictEqual(meRes.status, 200);
    const meData = await meRes.json();
    assert.strictEqual(meData.user.email, testEmail);
    console.log('✓ Profile fetch passed');

    // 9. Profile Update
    console.log('[TEST 8] Testing PUT /api/auth/profile...');
    const updateRes = await fetch(`${BASE}/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        name: 'Sarah J. Connor',
        bio: 'Lead Engineer'
      })
    });
    assert.strictEqual(updateRes.status, 200);
    const updateData = await updateRes.json();
    assert.strictEqual(updateData.user.name, 'Sarah J. Connor');
    assert.strictEqual(updateData.user.bio, 'Lead Engineer');
    console.log('✓ Profile update passed');

    // 10. Guest Session
    console.log('[TEST 9] Testing guest session creation...');
    const guestRes = await fetch(`${BASE}/auth/guest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Guest Observer' })
    });
    assert.strictEqual(guestRes.status, 200);
    const guestData = await guestRes.json();
    assert(guestData.token);
    assert.strictEqual(guestData.user.name, 'Guest Observer');
    console.log('✓ Guest session passed');

    // 11. Create Meeting (Public)
    console.log('[TEST 10] Testing public meeting creation...');
    const meetRes = await fetch(`${BASE}/meetings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        title: 'Q4 Product Roadmap & Whiteboard',
        accessType: 'public'
      })
    });
    assert.strictEqual(meetRes.status, 201);
    const meetData = await meetRes.json();
    const meetingCode = meetData.meeting.code;
    assert(meetingCode);
    console.log(`✓ Meeting created with code: ${meetingCode}`);

    // 12. Retrieve Meeting Details
    console.log('[TEST 11] Testing GET /api/meetings/:code...');
    const getMeetRes = await fetch(`${BASE}/meetings/${meetingCode}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.strictEqual(getMeetRes.status, 200);
    const getMeetData = await getMeetRes.json();
    assert.strictEqual(getMeetData.meeting.code, meetingCode);
    assert.strictEqual(getMeetData.meeting.isHost, true);
    console.log('✓ Meeting retrieval passed');

    // 13. Create Passcode-Protected Meeting
    console.log('[TEST 12] Testing passcode-protected meeting & verification...');
    const passMeetRes = await fetch(`${BASE}/meetings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        title: 'Executive Confidential',
        accessType: 'passcode',
        passcode: '9876'
      })
    });
    assert.strictEqual(passMeetRes.status, 201);
    const passMeetData = await passMeetRes.json();
    const passCode = passMeetData.meeting.code;

    // Verify correct PIN
    const verifyGood = await fetch(`${BASE}/meetings/${passCode}/verify-access`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: '9876' })
    });
    assert.strictEqual(verifyGood.status, 200);
    const verifyGoodData = await verifyGood.json();
    assert.strictEqual(verifyGoodData.authorized, true);

    // Verify wrong PIN
    const verifyBad = await fetch(`${BASE}/meetings/${passCode}/verify-access`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: '0000' })
    });
    assert.strictEqual(verifyBad.status, 403);
    console.log('✓ Passcode validation passed');

    // 14. Socket.IO Real-Time Connection & Signaling Test
    console.log('[TEST 13] Testing Socket.IO signaling, chat and whiteboard...');
    const client1 = ClientIO(`http://localhost:${PORT}`, { transports: ['websocket'] });
    const client2 = ClientIO(`http://localhost:${PORT}`, { transports: ['websocket'] });

    await Promise.all([
      new Promise((res) => client1.on('connect', res)),
      new Promise((res) => client2.on('connect', res))
    ]);

    // Client 1 joins room
    const roomJoinedPromise = new Promise((resolve) => {
      client1.on('room-joined', (data) => {
        assert.strictEqual(data.roomId, meetingCode);
        resolve(data);
      });
    });
    client1.emit('join-room', {
      roomId: meetingCode,
      user: { id: 'u1', name: 'Alice', avatarUrl: null }
    });
    await roomJoinedPromise;

    // Client 2 joins room -> Client 1 should get peer-joined
    const peerJoinedPromise = new Promise((resolve) => {
      client1.on('peer-joined', (data) => {
        assert.strictEqual(data.peer.userName, 'Bob');
        resolve(data);
      });
    });
    client2.emit('join-room', {
      roomId: meetingCode,
      user: { id: 'u2', name: 'Bob', avatarUrl: null }
    });
    await peerJoinedPromise;
    console.log('✓ Peer presence and join-room handshake passed');

    // Whiteboard stroke broadcast test
    const wbPromise = new Promise((resolve) => {
      client2.on('wb-draw', (stroke) => {
        assert.strictEqual(stroke.tool, 'pen');
        assert.strictEqual(stroke.color, '#38bdf8');
        resolve(stroke);
      });
    });
    client1.emit('wb-draw', {
      tool: 'pen',
      points: [{ x: 0.1, y: 0.2 }, { x: 0.3, y: 0.4 }],
      color: '#38bdf8',
      lineWidth: 3
    });
    await wbPromise;
    console.log('✓ Whiteboard real-time stroke broadcast passed');

    // Chat message test
    const chatPromise = new Promise((resolve) => {
      client1.on('chat-message', (msg) => {
        assert.strictEqual(msg.content, 'Hello team!');
        resolve(msg);
      });
    });
    client2.emit('chat-send', { content: 'Hello team!' });
    await chatPromise;
    console.log('✓ Real-time chat message broadcast passed');

    client1.disconnect();
    client2.disconnect();

    console.log('\n======================================================');
    console.log(' ALL 13 INTEGRATION TESTS PASSED SUCCESSFULLY! (100%)');
    console.log('======================================================\n');

    process.exit(0);
  } catch (err) {
    console.error('\n❌ TEST SUITE FAILED:', err);
    process.exit(1);
  }
};

runTests();
