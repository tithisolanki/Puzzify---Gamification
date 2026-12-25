const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const crypto = require('crypto');

// Comma-separated list of sites allowed to connect, e.g. "https://puzzify.vercel.app".
// Leave unset in local development to allow any origin.
const allowedOrigins = (process.env.CLIENT_ORIGIN || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);
const corsOrigin = allowedOrigins.length > 0 ? allowedOrigins : "*";

const app = express();
app.use(cors({ origin: corsOrigin }));
app.get("/health", (_req, res) => res.json({ ok: true }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: corsOrigin,
    methods: ["GET", "POST"]
  },
  // Profile photos and camera frames are data URLs; cap message size.
  maxHttpBufferSize: 512 * 1024
});

const VALID_LEVELS = ["Easy", "Medium", "Hard"];
const VALID_MODES = ["normal", "fog", "solver_saboteur"];
const MAX_PHOTO_CHARS = 200 * 1024;
const MAX_FRAME_CHARS = 120 * 1024;

// Keep only the profile fields the game uses, with sane sizes.
function sanitizeProfile(profile) {
  if (!profile || typeof profile !== "object") return null;
  const gamerName = typeof profile.gamerName === "string" ? profile.gamerName.slice(0, 24) : "Player";
  const photo = profile.photoDataUrl;
  const photoDataUrl =
    typeof photo === "string" && photo.startsWith("data:image/") && photo.length <= MAX_PHOTO_CHARS ? photo : "";
  return { gamerName, photoDataUrl };
}

function sanitizeSettings(settings) {
  const clean = {};
  if (!settings || typeof settings !== "object") return clean;
  if (VALID_LEVELS.includes(settings.difficulty)) clean.difficulty = settings.difficulty;
  if (VALID_MODES.includes(settings.mode)) clean.mode = settings.mode;
  if (Number.isInteger(settings.timeLimit) && settings.timeLimit >= -1 && settings.timeLimit <= 3600) {
    clean.timeLimit = settings.timeLimit;
  }
  if (typeof settings.liveCaptureEnabled === "boolean") clean.liveCaptureEnabled = settings.liveCaptureEnabled;
  return clean;
}

const clampDuration = (ms, fallback) =>
  Number.isFinite(ms) ? Math.min(Math.max(ms, 0), 10000) : fallback;

// Only relay in-game events to a room the sender actually belongs to.
function inRoom(socket, data) {
  return !!data && typeof data.room === "string" && data.room.startsWith("room_") && socket.rooms.has(data.room);
}

// Simple per-socket rate limit: at most `limit` events per second for each event name.
function makeRateLimiter(limit) {
  const counts = new Map();
  let windowStart = Date.now();
  return (eventName) => {
    const now = Date.now();
    if (now - windowStart >= 1000) {
      counts.clear();
      windowStart = now;
    }
    const n = (counts.get(eventName) || 0) + 1;
    counts.set(eventName, n);
    return n <= limit;
  };
}

// Segmented matchmaking pools
const waitingPools = {
  Easy: null,
  Medium: null,
  Hard: null,
  Random: null
};

// Active private rooms map
const privateRooms = {}; // { roomCode: { host, guest, settings, roleFlip } }

function getDefaultRoomSettings() {
  return {
    difficulty: "Medium",
    timeLimit: -1, // -1 means default
    mode: "normal", // normal | fog | solver_saboteur
    liveCaptureEnabled: false
  };
}

const ROOM_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function generateRoomCode() {
  // Retry until the code is not already in use.
  for (;;) {
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += ROOM_CODE_CHARS[crypto.randomInt(ROOM_CODE_CHARS.length)];
    }
    if (!privateRooms[code]) return code;
  }
}

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);
  const allow = makeRateLimiter(30);

  // --- PUBLIC MATCHMAKING ---
  socket.on('join_matchmaking', (data) => {
    const requestedLevel = data?.level; // "Easy", "Medium", "Hard", or "Random"
    const profile = sanitizeProfile(data?.profile);

    // Safety check
    if (typeof requestedLevel !== "string" || !Object.prototype.hasOwnProperty.call(waitingPools, requestedLevel)) return;

    // A player can only wait in one pool at a time.
    removeFromPools(socket.id);

    if (waitingPools[requestedLevel] && waitingPools[requestedLevel].socket.id !== socket.id) {
      // Match found
      const waitingPlayer = waitingPools[requestedLevel];
      const roomName = `room_public_${waitingPlayer.socket.id}_${socket.id}`;

      socket.join(roomName);
      waitingPlayer.socket.join(roomName);

      const seed = Math.floor(Math.random() * 100000);

      // Determine actual level if queue was Random
      let actualLevel = requestedLevel;
      if (requestedLevel === 'Random') {
        const levels = ["Easy", "Medium", "Hard"];
        actualLevel = levels[Math.floor(Math.random() * levels.length)];
      }

      const basePayload = {
        room: roomName,
        seed: seed,
        level: actualLevel,
        timeLimit: null
      };

      io.to(socket.id).emit('match_found', {
        ...basePayload,
        opponentProfile: waitingPlayer.profile
      });
      io.to(waitingPlayer.socket.id).emit('match_found', {
        ...basePayload,
        opponentProfile: profile
      });

      console.log(`Public match created: ${roomName} (${actualLevel})`);
      waitingPools[requestedLevel] = null;
      socket.data.matchRoom = roomName;
      waitingPlayer.socket.data.matchRoom = roomName;
    } else {
      // Enter queue
      waitingPools[requestedLevel] = { socket, level: requestedLevel, profile };
      socket.emit('waiting_for_opponent');
    }
  });

  socket.on('leave_matchmaking', () => {
    removeFromPools(socket.id);
  });

  // --- PRIVATE ROOMS ---
  socket.on('create_private_room', (data) => {
    const code = generateRoomCode();
    const roomName = `room_private_${code}`;

    socket.join(roomName);
    privateRooms[code] = {
      roomName,
      host: socket.id,
      guest: null,
      hostProfile: sanitizeProfile(data?.profile),
      guestProfile: null,
      settings: getDefaultRoomSettings(),
      lastSolverId: null
    };

    socket.emit('room_created', { code, settings: privateRooms[code].settings });
    console.log(`Private room created: ${code}`);
  });

  socket.on('join_private_room', (data) => {
    const code = typeof data?.code === "string" ? data.code : "";
    const profile = sanitizeProfile(data?.profile);
    const roomInfo = Object.prototype.hasOwnProperty.call(privateRooms, code) ? privateRooms[code] : null;

    if (roomInfo && !roomInfo.guest && roomInfo.host !== socket.id) {
      socket.join(roomInfo.roomName);
      roomInfo.guest = socket.id;
      roomInfo.guestProfile = profile;

      socket.emit('room_joined_success', { code, settings: roomInfo.settings, hostProfile: roomInfo.hostProfile });
      // Notify host
      socket.to(roomInfo.roomName).emit('guest_joined', { guestProfile: roomInfo.guestProfile });
      console.log(`User joined private room: ${code}`);
    } else {
      socket.emit('room_join_failed', { message: "Invalid room code or room is full." });
    }
  });

  socket.on('update_room_settings', (data) => {
    const code = data?.code;
    const roomInfo = typeof code === "string" && Object.prototype.hasOwnProperty.call(privateRooms, code) ? privateRooms[code] : null;
    if (roomInfo && roomInfo.host === socket.id) {
      roomInfo.settings = { ...roomInfo.settings, ...sanitizeSettings(data.settings) };
      // Broadcast to everyone in room including host
      io.to(roomInfo.roomName).emit('settings_updated', roomInfo.settings);
    }
  });

  socket.on('start_private_game', (data) => {
    const code = data?.code;
    const roomInfo = typeof code === "string" && Object.prototype.hasOwnProperty.call(privateRooms, code) ? privateRooms[code] : null;
    if (roomInfo && roomInfo.host === socket.id && roomInfo.guest) {
      const seed = Math.floor(Math.random() * 100000);
      const mode = roomInfo.settings.mode || "normal";
      let hostRole = "solver";
      let guestRole = "solver";
      if (mode === "solver_saboteur") {
        // First round is random. Every next round swaps roles.
        if (!roomInfo.lastSolverId) {
          const randomSolver = Math.random() > 0.5 ? roomInfo.host : roomInfo.guest;
          roomInfo.lastSolverId = randomSolver;
        } else {
          roomInfo.lastSolverId = roomInfo.lastSolverId === roomInfo.host ? roomInfo.guest : roomInfo.host;
        }
        hostRole = roomInfo.lastSolverId === roomInfo.host ? "solver" : "saboteur";
        guestRole = roomInfo.lastSolverId === roomInfo.guest ? "solver" : "saboteur";
      }

      io.to(roomInfo.roomName).emit('match_found', {
        room: roomInfo.roomName,
        seed: seed,
        level: roomInfo.settings.difficulty,
        timeLimit: mode === "solver_saboteur" ? -1 : roomInfo.settings.timeLimit,
        mode,
        roles: {
          [roomInfo.host]: hostRole,
          [roomInfo.guest]: guestRole
        },
        liveCaptureEnabled: !!roomInfo.settings.liveCaptureEnabled
      });
      console.log(`Private match started: ${code}`);
    }
  });

  // --- IN-GAME EVENTS ---
  // Every event is only passed on if the sender is in that room, is under the rate limit,
  // and the payload has the expected shape.
  socket.on('progress_update', (data) => {
    if (!inRoom(socket, data) || !allow('progress_update')) return;
    const progress = Number.isFinite(data.progress) ? Math.min(Math.max(data.progress, 0), 100) : 0;
    socket.to(data.room).emit('opponent_progress', {
      progress,
      matchedIndices: Array.isArray(data.matchedIndices) ? data.matchedIndices.slice(0, 64) : [],
      status: typeof data.status === "string" ? data.status.slice(0, 60) : "solving",
      tileSnapshot: Array.isArray(data.tileSnapshot) ? data.tileSnapshot.slice(0, 64) : null
    });
  });

  socket.on('send_interference', (data) => {
    if (!inRoom(socket, data) || !allow('send_interference')) return;
    if (!["blur", "shake", "delay", "glitch"].includes(data.type)) return;
    socket.to(data.room).emit('receive_interference', {
      type: data.type,
      durationMs: clampDuration(data.durationMs, 2500),
      intensity: ["light", "medium", "high"].includes(data.intensity) ? data.intensity : "light"
    });
  });

  socket.on('send_sabotage_action', (data) => {
    if (!inRoom(socket, data) || !allow('send_sabotage_action')) return;
    if (!["lock_tile", "fake_highlight", "invert_controls", "input_delay"].includes(data.actionType)) return;
    const p = data.payload && typeof data.payload === "object" ? data.payload : {};
    socket.to(data.room).emit('receive_sabotage_action', {
      actionType: data.actionType,
      payload: {
        tileId: typeof p.tileId === "string" ? p.tileId.slice(0, 16) : undefined,
        tileIds: Array.isArray(p.tileIds) ? p.tileIds.filter((t) => typeof t === "string").slice(0, 8) : undefined,
        durationMs: p.durationMs !== undefined ? clampDuration(p.durationMs, 3000) : undefined,
        movesCount: Number.isInteger(p.movesCount) ? Math.min(Math.max(p.movesCount, 0), 10) : undefined,
        burstMs: p.burstMs !== undefined ? clampDuration(p.burstMs, 2400) : undefined
      }
    });
  });

  socket.on('send_powerup_action', (data) => {
    if (!inRoom(socket, data) || !allow('send_powerup_action')) return;
    if (data.actionType !== "freeze") return;
    socket.to(data.room).emit('receive_powerup_action', {
      actionType: data.actionType,
      payload: { durationMs: clampDuration(data.payload?.durationMs, 4000) }
    });
  });

  socket.on('send_video_frame', (data) => {
    if (!inRoom(socket, data) || !allow('send_video_frame')) return;
    const frame = data.frameDataUrl;
    if (typeof frame !== "string" || !frame.startsWith("data:image/") || frame.length > MAX_FRAME_CHARS) return;
    socket.to(data.room).emit('receive_video_frame', {
      frameDataUrl: frame,
      sentAt: Date.now()
    });
  });

  socket.on('game_won', (data) => {
    if (!inRoom(socket, data) || !allow('game_won')) return;
    socket.to(data.room).emit('opponent_won');
  });

  // The solver ran out of time (Solver vs Saboteur: the saboteur wins).
  socket.on('game_lost', (data) => {
    if (!inRoom(socket, data) || !allow('game_lost')) return;
    socket.to(data.room).emit('opponent_lost');
  });

  // --- CLEANUP ---
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    removeFromPools(socket.id);
    // Tell a public-match opponent that this player is gone.
    if (socket.data.matchRoom) {
      socket.to(socket.data.matchRoom).emit('opponent_left');
    }
    // Handle private rooms logic if needed
    for (const code in privateRooms) {
      const room = privateRooms[code];
      if (room.host === socket.id) {
        // Host left, room is dead
        socket.to(room.roomName).emit('opponent_left');
        socket.to(room.roomName).emit('room_join_failed', { message: "Host left the room." });
        delete privateRooms[code];
      } else if (room.guest === socket.id) {
        room.guest = null;
        socket.to(room.roomName).emit('opponent_left');
        socket.to(room.roomName).emit('guest_left');
      }
    }
  });
});

function removeFromPools(socketId) {
  for (const key in waitingPools) {
    if (waitingPools[key] && waitingPools[key].socket.id === socketId) {
      waitingPools[key] = null;
    }
  }
}

const PORT = Number(process.env.PORT) || 3001;
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Socket.IO server running on port ${PORT}`);
});
