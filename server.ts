import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  ClientMessage,
  ServerMessage,
  RoomState,
  PlayerProfile,
  GroupProfile,
  GameMode,
  JamurCommand,
  JAMATH_LEVELS,
  JamathLevelSelection,
  RichMathQuestion,
  RoundSubmission,
  calculateScoreBreakdown
} from './src/types/game.js';
import {
  LEVEL_QUESTIONS,
  MATH_QUESTIONS,
  validateQuestionAnswer
} from './src/data/mathQuestions.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_LEVEL_SELECTIONS: JamathLevelSelection[] = [1, 2, 3, 4, 5, 'ALL'];

function isValidLevelSelection(value: unknown): value is JamathLevelSelection {
  return VALID_LEVEL_SELECTIONS.includes(value as JamathLevelSelection);
}

function getQuestionsForLevel(level: JamathLevelSelection): RichMathQuestion[] {
  if (level === 'ALL') {
    return [...LEVEL_QUESTIONS].sort((a, b) => a.level - b.level || a.id - b.id);
  }
  return LEVEL_QUESTIONS.filter((q) => q.level === level);
}

function getLevelDisplayLabel(level: JamathLevelSelection): string {
  if (level === 'ALL') {
    return 'Semua Level (1 → 5)';
  }
  const meta = JAMATH_LEVELS[level];
  return `Level ${meta.id} – ${meta.name}`;
}

// Authoritative legacy math questions reused from shared data module (no manual duplication)
const SERVER_MATH_QUESTIONS = MATH_QUESTIONS;

const SERVER_JAMUR_COMMANDS: JamurCommand[] = [
  {
    id: 'gagak',
    name: 'JAMUR GAGAK',
    javaneseName: 'Jamur Gagak (Gaok-gaok)',
    description: 'Mengepakkan kedua tangan seperti sayap burung gagak sambil bersuara gaok-gaok!',
    actionInstruction: 'Kepakkan sayapmu seperti burung gagak gaok-gaok!',
    duration: 11.6
  },
  {
    id: 'kethek',
    name: 'JAMUR KETHEK',
    javaneseName: 'Jamur Kethek (Kethekan)',
    description: 'Menirukan gerakan monyet yang lucu sedang menggaruk ketiak dan kepala!',
    actionInstruction: 'Tirukan monyet menggaruk badan dengan gembira!',
    duration: 3.5
  },
  {
    id: 'gagang',
    name: 'JAMUR GAGANG',
    javaneseName: 'Jamur Gagang (Tangkai Pohon)',
    description: 'Berdiri tegak dengan satu kaki seperti tangkai jamur tanpa goyah!',
    actionInstruction: 'Angkat satu kakimu dan pertahankan keseimbangan!',
    duration: 3.5
  },
  {
    id: 'payung',
    name: 'JAMUR PAYUNG',
    javaneseName: 'Jamur Payung (Payungan)',
    description: 'Merentangkan kedua tangan ke atas membentuk lengkungan payung yang megah!',
    actionInstruction: 'Rentangkan tangan ke atas seperti payung pelindung hujan!',
    duration: 3.5
  },
  {
    id: 'meja_kursi',
    name: 'JAMUR MEJA KURSI',
    javaneseName: 'Jamur Meja Kursi',
    description: 'Jongkok mantap dengan tangan di lutut menjadi kursi atau meja yang kokoh!',
    actionInstruction: 'Jongkok dengan kokoh membentuk meja dan kursi!',
    duration: 3.5
  }
];

interface ConnectedClient {
  ws: WebSocket;
  playerId: string;
  roomCode: string | null;
  isAlive: boolean;
}

// In-Memory Database for active rooms
const rooms = new Map<string, RoomState>();
const clients = new Map<WebSocket, ConnectedClient>();
const feedbackTimers = new Map<string, ReturnType<typeof setTimeout>>();

function clearFeedbackTimer(roomCode: string) {
  const existing = feedbackTimers.get(roomCode);
  if (existing) {
    clearTimeout(existing);
    feedbackTimers.delete(roomCode);
  }
}

function enterFinalLeaderboard(roomCode: string, announcement: string) {
  const room = rooms.get(roomCode);
  if (!room) return;
  clearFeedbackTimer(roomCode);
  room.phase = 'FINAL_LEADERBOARD';
  room.activeTargetGroupId = null;
  room.feedbackResult = null;
  room.feedbackElapsed = 0;
  room.questionStartedAt = null;
  room.roundSubmissions = {};
  room.lastScoreBreakdown = null;
  room.turnTimeRemaining = room.maxTurnTime;
  room.announcement = announcement;
  broadcastRoomState(roomCode);
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function sendTo(ws: WebSocket, message: ServerMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

function broadcastToRoom(roomCode: string, message: ServerMessage) {
  const room = rooms.get(roomCode);
  if (!room) return;

  clients.forEach((client) => {
    if (client.roomCode === roomCode && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(JSON.stringify(message));
    }
  });
}

function broadcastRoomState(roomCode: string) {
  const room = rooms.get(roomCode);
  if (!room) return;
  room.updatedAt = Date.now();
  broadcastToRoom(roomCode, {
    type: 'ROOM_STATE_UPDATE',
    payload: room
  });
}

// Default 6 standard school groups for group mode
function createDefaultGroups(): Record<string, GroupProfile> {
  const defaultNames = [
    { name: 'Kelompok 1 (Semar)', character: 'boy' as const, color: 0 },
    { name: 'Kelompok 2 (Gareng)', character: 'boy' as const, color: 1 },
    { name: 'Kelompok 3 (Petruk)', character: 'boy' as const, color: 2 },
    { name: 'Kelompok 4 (Bagong)', character: 'boy' as const, color: 3 },
    { name: 'Kelompok 5 (Srikandi)', character: 'girl' as const, color: 0 },
    { name: 'Kelompok 6 (Dewi Shinta)', character: 'girl' as const, color: 1 }
  ];

  const groups: Record<string, GroupProfile> = {};
  defaultNames.forEach((item, index) => {
    const id = `group-${index + 1}`;
    groups[id] = {
      id,
      name: item.name,
      character: item.character,
      colorVariant: item.color,
      score: 0,
      isPancer: false,
      memberIds: [],
      correctCount: 0,
      fastAnswerCount: 0,
      totalAnswerTimeMs: 0
    };
  });
  return groups;
}

// Main game loop ticker for active rooms (authoritative timestamp-based timer)
setInterval(() => {
  const now = Date.now();

  rooms.forEach((room, roomCode) => {
    if (room.phase === 'MATH_CHALLENGE') {
      const startedAt = room.questionStartedAt ?? now;
      const elapsedSec = Math.floor((now - startedAt) / 1000);
      const remaining = Math.max(0, room.maxTurnTime - elapsedSec);
      const changed = remaining !== room.turnTimeRemaining;
      room.turnTimeRemaining = remaining;

      if (remaining <= 0) {
        finalizeChallengeRound(roomCode, false);
      } else if (changed && (elapsedSec <= 6 || remaining <= 10 || remaining % 5 === 0)) {
        broadcastRoomState(roomCode);
      }
    }
  });
}, 1000);

function finalizeChallengeRound(roomCode: string, isLegacySubmission: boolean) {
  const room = rooms.get(roomCode);
  if (!room || room.phase !== 'MATH_CHALLENGE') return;

  const eligibleGroups = Object.values(room.groups).filter((g) => g.memberIds.length > 0);
  const submissions = Object.values(room.roundSubmissions);
  const sortedResults = [...submissions].sort((a, b) => a.elapsedMs - b.elapsedMs);
  const correctResults = sortedResults.filter((s) => s.isCorrect && s.scoreBreakdown);
  const wrongResults = sortedResults.filter((s) => !s.isCorrect).sort((a, b) => b.elapsedMs - a.elapsedMs);
  const nonSubmitters = eligibleGroups.filter((g) => !room.roundSubmissions[g.id]);

  // Award points and accumulate stats for every correct group
  correctResults.forEach((sub) => {
    const group = room.groups[sub.groupId];
    if (!group || !sub.scoreBreakdown) return;
    group.score += sub.scoreBreakdown.totalAwarded;
    group.correctCount = (group.correctCount || 0) + 1;
    if (sub.scoreBreakdown.speedTier === 'KILAT') {
      group.fastAnswerCount = (group.fastAnswerCount || 0) + 1;
    }
    group.totalAnswerTimeMs = (group.totalAnswerTimeMs || 0) + sub.elapsedMs;
  });

  room.lastRoundResults = sortedResults;
  room.questionStartedAt = null;

  // Determine next Pancer penalty
  let newPancerGroupId: string | null = null;
  if (wrongResults.length > 0) {
    newPancerGroupId = wrongResults[0].groupId;
  } else if (!isLegacySubmission && nonSubmitters.length > 0) {
    newPancerGroupId = nonSubmitters[0].id;
  }

  if (newPancerGroupId) {
    room.pancerGroupId = newPancerGroupId;
    Object.values(room.groups).forEach((g) => {
      g.isPancer = g.id === newPancerGroupId;
    });
  }

  const fastestWinner = correctResults[0] ?? null;

  if (fastestWinner && fastestWinner.scoreBreakdown) {
    room.phase = 'FEEDBACK_CORRECT';
    room.feedbackResult = 'correct';
    room.feedbackElapsed = 0;
    room.lastScoreBreakdown = fastestWinner.scoreBreakdown;
    room.lastFeedbackMessage = isLegacySubmission
      ? null
      : (room.currentRichQuestion?.feedbackCorrect ?? null);

    // Advance legacy question index EXACTLY once
    room.questionIndex = (room.questionIndex + 1) % SERVER_MATH_QUESTIONS.length;
    room.currentQuestion = SERVER_MATH_QUESTIONS[room.questionIndex];
    room.numberLineStart = room.currentQuestion.start;
    room.numberLineCurrent = room.currentQuestion.start;

    // Advance rich question index EXACTLY once (do not wrap past end so auto-finish triggers cleanly)
    const levelPool = getQuestionsForLevel(room.selectedLevel || 'ALL');
    if (levelPool.length > 0) {
      room.richQuestionIndex += 1;
      if (room.richQuestionIndex < levelPool.length) {
        room.currentRichQuestion = levelPool[room.richQuestionIndex];
      }
    }

    room.activeSelectorGroupId = fastestWinner.groupId;
    room.activeTargetGroupId = fastestWinner.groupId;

    const winnerName = room.groups[fastestWinner.groupId]?.name ?? 'Pemain';
    const timeLabel = fastestWinner.elapsedSeconds.toFixed(1).replace('.', ',');
    const tierNote =
      fastestWinner.scoreBreakdown.speedTier === 'KILAT'
        ? ' • KILAT!'
        : fastestWinner.scoreBreakdown.speedTier === 'CEPAT'
          ? ' • CEPAT'
          : '';
    room.announcement = `LERES! Tercepat: ${winnerName} (+${fastestWinner.scoreBreakdown.totalAwarded} Poin, ${timeLabel} dtk${tierNote})`;
  } else {
    room.phase = 'FEEDBACK_WRONG';
    room.feedbackResult = 'wrong';
    room.feedbackElapsed = 0;
    room.lastScoreBreakdown = null;
    room.lastFeedbackMessage = isLegacySubmission
      ? null
      : (room.currentRichQuestion?.feedbackWrong ?? null);

    const pancerName = newPancerGroupId
      ? (room.groups[newPancerGroupId]?.name ?? 'Kelompok')
      : 'Kelompok yang ditunjuk';

    room.announcement =
      wrongResults.length === 0 && nonSubmitters.length > 0
        ? `Waktu Habis! ${pancerName} gagal menjawab tepat waktu dan dihukum menjadi PANCER di tengah!`
        : `SALAH! ${pancerName} salah menjawab dan dihukum menjadi PANCER di tengah lingkaran!`;
  }

  broadcastRoomState(roomCode);

  clearFeedbackTimer(roomCode);
  const timer = setTimeout(() => {
    feedbackTimers.delete(roomCode);
    resumeJamuranAfterFeedback(roomCode);
  }, 3000);
  feedbackTimers.set(roomCode, timer);
}

function resumeJamuranAfterFeedback(roomCode: string) {
  clearFeedbackTimer(roomCode);
  const room = rooms.get(roomCode);
  if (!room) return;
  if (room.phase !== 'FEEDBACK_CORRECT' && room.phase !== 'FEEDBACK_WRONG') return;

  // Auto-transition to FINAL_LEADERBOARD when all questions for selected level are completed
  const levelPool = getQuestionsForLevel(room.selectedLevel || 'ALL');
  if (levelPool.length > 0 && room.richQuestionIndex >= levelPool.length) {
    enterFinalLeaderboard(
      roomCode,
      'Seluruh soal pada level ini telah selesai! Inilah peringkat akhir!'
    );
    return;
  }

  // Next selector group: if previous was correct, target group becomes selector.
  // If wrong, pick next eligible group
  if (room.feedbackResult === 'wrong') {
    // Rotate selector to next group that is NOT the pancer
    const groupIds = Object.keys(room.groups).filter((gid) => room.groups[gid].memberIds.length > 0);
    if (groupIds.length > 0) {
      const nextCandidates = groupIds.filter((gid) => gid !== room.pancerGroupId);
      room.activeSelectorGroupId = nextCandidates.length > 0 ? nextCandidates[0] : groupIds[0];
    }
  }

  room.phase = 'MUSIC_PLAYING';
  room.roundNumber += 1;
  room.activeTargetGroupId = null;
  room.feedbackResult = null;
  room.feedbackElapsed = 0;
  room.lastFeedbackMessage = null;
  room.lastScoreBreakdown = null;
  room.lastRoundResults = [];
  room.roundSubmissions = {};
  room.questionStartedAt = null;
  room.turnTimeRemaining = room.maxTurnTime;
  room.commandDialogElapsed = 0;
  room.actionElapsed = 0;
  room.announcement = 'Musik Jamuran dimulai! Berputar membentuk lingkaran!';
  broadcastRoomState(roomCode);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    try {
      const hostHeader = request.headers.host || 'localhost';
      const url = new URL(request.url || '', `http://${hostHeader}`);
      const pathname = url.pathname;

      if (pathname === '/ws') {
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request);
        });
      } else {
        // Return 404 response before closing non-multiplayer upgrade sockets
        socket.write('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
        socket.destroy();
      }
    } catch {
      socket.destroy();
    }
  });

  // Server-side heartbeat to sweep dead sockets and prevent reverse proxy timeout
  const heartbeatInterval = setInterval(() => {
    wss.clients.forEach((ws) => {
      const client = clients.get(ws);
      if (!client) return;
      if (!client.isAlive) {
        ws.terminate();
        return;
      }
      client.isAlive = false;
      ws.ping();
    });
  }, 30000);

  server.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  app.use(express.json());

  // Support static assets under both /jamuran base path and root
  app.use('/jamuran', express.static(path.resolve(__dirname, 'public')));
  app.use(express.static(path.resolve(__dirname, 'public')));

  // Health and Room Info API
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      activeRooms: rooms.size,
      connectedClients: clients.size,
      timestamp: Date.now()
    });
  });

  app.get('/api/rooms/:code', (req, res) => {
    const code = req.params.code.toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      return res.status(404).json({ error: 'Room tidak ditemukan' });
    }
    res.json({
      roomCode: room.roomCode,
      mode: room.mode,
      phase: room.phase,
      playerCount: Object.keys(room.players).length,
      groupCount: Object.keys(room.groups).length
    });
  });

  // WebSocket Connection Handling
  wss.on('connection', (ws: WebSocket) => {
    const clientState: ConnectedClient = {
      ws,
      playerId: `player_${Math.random().toString(36).substring(2, 9)}`,
      roomCode: null,
      isAlive: true
    };
    clients.set(ws, clientState);

    ws.on('pong', () => {
      clientState.isAlive = true;
    });

    ws.on('message', (data: string) => {
      try {
        clientState.isAlive = true;
        const message: ClientMessage = JSON.parse(data.toString());
        handleClientMessage(clientState, message);
      } catch (err) {
        console.error('Error handling WebSocket message:', err);
        sendTo(ws, {
          type: 'ERROR',
          payload: { message: 'Format pesan tidak valid' }
        });
      }
    });

    ws.on('close', () => {
      handleClientDisconnect(clientState);
      clients.delete(ws);
    });

    ws.on('error', (err) => {
      console.warn('WebSocket client error:', err);
    });
  });

  function handleClientDisconnect(client: ConnectedClient) {
    if (!client.roomCode) return;
    const roomCode = client.roomCode;
    const room = rooms.get(roomCode);
    if (!room) return;

    // If the same player has already reconnected on a newer active socket, do not evict them
    let hasActiveReplacementSocket = false;
    clients.forEach((other) => {
      if (
        other !== client &&
        other.playerId === client.playerId &&
        other.roomCode === roomCode &&
        other.ws.readyState === WebSocket.OPEN
      ) {
        hasActiveReplacementSocket = true;
      }
    });
    if (hasActiveReplacementSocket) {
      return;
    }

    const player = room.players[client.playerId];
    const playerName = player ? player.name : 'Pemain';

    // Remove player from their group
    if (player && player.groupId && room.groups[player.groupId]) {
      room.groups[player.groupId].memberIds = room.groups[player.groupId].memberIds.filter(
        (id) => id !== client.playerId
      );
    }

    delete room.players[client.playerId];

    // Check if room is now empty
    if (Object.keys(room.players).length === 0) {
      clearFeedbackTimer(roomCode);
      rooms.delete(roomCode);
      console.log(`Room ${roomCode} dihapus karena semua pemain keluar.`);
      return;
    }

    // If host left, elect new host
    if (room.hostId === client.playerId) {
      const remainingIds = Object.keys(room.players);
      room.hostId = remainingIds[0];
      room.players[room.hostId].isHost = true;
      room.announcement = `${playerName} keluar. ${room.players[room.hostId].name} menjadi Host baru.`;
    } else {
      room.announcement = `${playerName} telah meninggalkan permainan.`;
    }

    broadcastToRoom(roomCode, {
      type: 'PLAYER_DISCONNECTED',
      payload: { playerId: client.playerId, playerName }
    });
    broadcastRoomState(roomCode);
  }

  function handleClientMessage(client: ConnectedClient, msg: ClientMessage) {
    switch (msg.type) {
      case 'PING': {
        sendTo(client.ws, { type: 'PONG' });
        break;
      }

      case 'CREATE_ROOM': {
        const { mode, player } = msg.payload;
        const roomCode = generateRoomCode();
        client.roomCode = roomCode;
        client.playerId = player.id || client.playerId;

        const newPlayer: PlayerProfile = {
          id: client.playerId,
          name: (player.name || 'Pemain').trim().substring(0, 16),
          character: player.character || 'boy',
          colorVariant: player.colorVariant || 0,
          isHost: true,
          isReady: true,
          groupId: mode === 'GROUP' ? 'group-1' : undefined,
          joinedAt: Date.now()
        };

        const initialGroups = mode === 'GROUP' ? createDefaultGroups() : {};
        if (mode === 'GROUP' && initialGroups['group-1']) {
          initialGroups['group-1'].memberIds.push(client.playerId);
        }

        const defaultLevel: JamathLevelSelection = 'ALL';
        const initialRichQuestions = getQuestionsForLevel(defaultLevel);

        const roomState: RoomState = {
          roomCode,
          hostId: client.playerId,
          mode,
          phase: 'LOBBY',
          players: { [client.playerId]: newPlayer },
          groups: initialGroups,
          activeSelectorGroupId: 'group-1',
          activeTargetGroupId: null,
          pancerGroupId: null,
          currentQuestion: SERVER_MATH_QUESTIONS[0],
          questionIndex: 0,
          selectedLevel: defaultLevel,
          currentRichQuestion: initialRichQuestions[0] ?? null,
          richQuestionIndex: 0,
          lastFeedbackMessage: null,
          numberLineMin: -5,
          numberLineMax: 5,
          numberLineCurrent: SERVER_MATH_QUESTIONS[0].start,
          numberLineStart: SERVER_MATH_QUESTIONS[0].start,
          activeCommand: SERVER_JAMUR_COMMANDS[0],
          commandDialogElapsed: 0,
          actionElapsed: 0,
          feedbackElapsed: 0,
          feedbackResult: null,
          turnTimeRemaining: 45,
          maxTurnTime: 45,
          questionStartedAt: null,
          roundSubmissions: {},
          lastScoreBreakdown: null,
          lastRoundResults: [],
          announcement: `Room ${roomCode} dibuat. Bagikan kode ini ke teman-temanmu!`,
          roundNumber: 1,
          updatedAt: Date.now()
        };

        rooms.set(roomCode, roomState);
        sendTo(client.ws, {
          type: 'ROOM_CREATED',
          payload: { roomCode, playerId: client.playerId, roomState }
        });
        break;
      }

      case 'JOIN_ROOM': {
        const roomCode = msg.payload.roomCode.toUpperCase().trim();
        const room = rooms.get(roomCode);
        if (!room) {
          return sendTo(client.ws, {
            type: 'ERROR',
            payload: { message: `Room kode "${roomCode}" tidak ditemukan!` }
          });
        }

        const incomingPlayerId = msg.payload.player.id || client.playerId;

        // Detach any stale previous socket for this same player in this room so its close won't evict them
        clients.forEach((other) => {
          if (other !== client && other.playerId === incomingPlayerId && other.roomCode === roomCode) {
            other.roomCode = null;
          }
        });

        client.roomCode = roomCode;
        client.playerId = incomingPlayerId;

        const existingPlayer = room.players[client.playerId];
        const isExistingHost = room.hostId === client.playerId;

        // Preserve existing group assignment on reconnect, or auto-assign to group with fewest members
        let assignedGroupId: string | undefined = existingPlayer?.groupId;
        if (room.mode === 'GROUP') {
          if (!assignedGroupId || !room.groups[assignedGroupId]) {
            const groupList = Object.values(room.groups);
            groupList.sort((a, b) => a.memberIds.length - b.memberIds.length);
            if (groupList.length > 0) {
              assignedGroupId = groupList[0].id;
            }
          }
          if (assignedGroupId && room.groups[assignedGroupId]) {
            if (!room.groups[assignedGroupId].memberIds.includes(client.playerId)) {
              room.groups[assignedGroupId].memberIds.push(client.playerId);
            }
          }
        }

        const newPlayer: PlayerProfile = {
          id: client.playerId,
          name: (msg.payload.player.name || existingPlayer?.name || 'Pemain').trim().substring(0, 16),
          character: msg.payload.player.character || existingPlayer?.character || 'boy',
          colorVariant: msg.payload.player.colorVariant ?? existingPlayer?.colorVariant ?? 0,
          isHost: isExistingHost,
          isReady: true,
          groupId: assignedGroupId,
          joinedAt: existingPlayer?.joinedAt ?? Date.now()
        };

        room.players[client.playerId] = newPlayer;
        room.announcement = existingPlayer
          ? `${newPlayer.name} tersambung kembali ke room!`
          : `${newPlayer.name} bergabung ke room!`;
        room.updatedAt = Date.now();

        sendTo(client.ws, {
          type: 'ROOM_JOINED',
          payload: { roomCode, playerId: client.playerId, roomState: room }
        });
        broadcastRoomState(roomCode);
        break;
      }

      case 'JOIN_GROUP': {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room || room.mode !== 'GROUP') return;

        const { groupId } = msg.payload;
        const player = room.players[client.playerId];
        if (!player || !room.groups[groupId]) return;

        // Remove from old group
        if (player.groupId && room.groups[player.groupId]) {
          room.groups[player.groupId].memberIds = room.groups[player.groupId].memberIds.filter(
            (id) => id !== client.playerId
          );
        }

        // Add to new group without duplicates
        player.groupId = groupId;
        if (!room.groups[groupId].memberIds.includes(client.playerId)) {
          room.groups[groupId].memberIds.push(client.playerId);
        }
        room.announcement = `${player.name} berpindah ke ${room.groups[groupId].name}.`;
        broadcastRoomState(client.roomCode);
        break;
      }

      case 'SET_LEVEL': {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room) return;

        if (room.hostId !== client.playerId) {
          return sendTo(client.ws, {
            type: 'ERROR',
            payload: { message: 'Hanya Host yang dapat memilih level soal!' }
          });
        }

        if (room.phase !== 'LOBBY') {
          return sendTo(client.ws, {
            type: 'ERROR',
            payload: { message: 'Level hanya dapat diubah saat berada di ruang tunggu (Lobby).' }
          });
        }

        const requestedLevel = msg.payload?.level;
        if (!isValidLevelSelection(requestedLevel)) {
          return sendTo(client.ws, {
            type: 'ERROR',
            payload: { message: 'Pilihan level tidak valid.' }
          });
        }

        const levelPool = getQuestionsForLevel(requestedLevel);
        room.selectedLevel = requestedLevel;
        room.richQuestionIndex = 0;
        room.currentRichQuestion = levelPool[0] ?? null;
        room.lastFeedbackMessage = null;
        room.announcement = `Host memilih level: ${getLevelDisplayLabel(requestedLevel)}.`;
        broadcastRoomState(client.roomCode);
        break;
      }

      case 'START_GAME': {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room) return;

        // Only host can start
        if (room.hostId !== client.playerId) {
          return sendTo(client.ws, {
            type: 'ERROR',
            payload: { message: 'Hanya Host yang dapat memulai permainan!' }
          });
        }

        // Validate groups in group mode
        if (room.mode === 'GROUP') {
          const filledGroups = Object.values(room.groups).filter((g) => g.memberIds.length > 0);
          if (filledGroups.length < 2) {
            return sendTo(client.ws, {
              type: 'ERROR',
              payload: { message: 'Minimal butuh 2 kelompok yang memiliki anggota untuk memulai!' }
            });
          }
          room.activeSelectorGroupId = filledGroups[0].id;
        }

        clearFeedbackTimer(client.roomCode);
        const levelPool = getQuestionsForLevel(room.selectedLevel || 'ALL');
        room.phase = 'MUSIC_PLAYING';
        room.roundNumber = 1;
        room.activeTargetGroupId = null;
        room.feedbackResult = null;
        room.feedbackElapsed = 0;
        room.lastFeedbackMessage = null;
        room.commandDialogElapsed = 0;
        room.actionElapsed = 0;
        room.questionIndex = 0;
        room.currentQuestion = SERVER_MATH_QUESTIONS[0];
        room.richQuestionIndex = 0;
        room.currentRichQuestion = levelPool[0] ?? null;
        room.numberLineStart = room.currentQuestion.start;
        room.numberLineCurrent = room.currentQuestion.start;
        room.turnTimeRemaining = room.maxTurnTime;
        room.questionStartedAt = null;
        room.roundSubmissions = {};
        room.lastScoreBreakdown = null;
        room.lastRoundResults = [];
        room.announcement = 'Permainan dimulai! Bersiap untuk Jamuran!';
        room.updatedAt = Date.now();

        // Broadcast explicit GAME_STARTED event AND authoritative ROOM_STATE_UPDATE to ALL clients in the room
        broadcastToRoom(client.roomCode, {
          type: 'GAME_STARTED',
          payload: { roomCode: room.roomCode, roomState: room }
        });
        broadcastRoomState(client.roomCode);
        break;
      }

      case 'SELECT_TARGET_GROUP': {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room) return;
        if (
          room.phase !== 'TURN_NOMINATION' &&
          room.phase !== 'MUSIC_PLAYING' &&
          room.phase !== 'JAMUR_ACTION' &&
          room.phase !== 'JAMUR_COMMAND'
        ) {
          return;
        }

        const player = room.players[client.playerId];
        if (!player) return;

        // Validate: only members of activeSelectorGroupId (or host) can nominate
        const isSelectorMember = player.groupId === room.activeSelectorGroupId;
        if (!isSelectorMember && !player.isHost) {
          return sendTo(client.ws, {
            type: 'ERROR',
            payload: { message: 'Bukan giliran kelompokmu untuk menunjuk!' }
          });
        }

        const { targetGroupId } = msg.payload;

        // Rule: cannot nominate own group
        if (targetGroupId === room.activeSelectorGroupId) {
          return sendTo(client.ws, {
            type: 'ERROR',
            payload: { message: 'Kelompok tidak boleh menunjuk dirinya sendiri!' }
          });
        }

        const targetGroup = room.groups[targetGroupId];
        if (!targetGroup) {
          return sendTo(client.ws, {
            type: 'ERROR',
            payload: { message: 'Kelompok target tidak valid!' }
          });
        }

        // Rule: cannot nominate group that is already Pancer if other eligible groups exist
        const eligibleGroups = Object.values(room.groups).filter(
          (g) => g.id !== room.activeSelectorGroupId && g.memberIds.length > 0
        );
        const nonPancerEligible = eligibleGroups.filter((g) => !g.isPancer);
        if (targetGroup.isPancer && nonPancerEligible.length > 0) {
          return sendTo(client.ws, {
            type: 'ERROR',
            payload: { message: 'Kelompok yang sedang menjadi Pancer tidak dapat ditunjuk kembali sekarang!' }
          });
        }

        // Transition to MATH_CHALLENGE (Opsi B: all active groups may answer in the same timer)
        room.activeTargetGroupId = targetGroupId;
        room.phase = 'MATH_CHALLENGE';
        room.numberLineStart = room.currentQuestion.start;
        room.numberLineCurrent = room.currentQuestion.start;
        room.turnTimeRemaining = room.maxTurnTime;
        room.questionStartedAt = Date.now();
        room.roundSubmissions = {};
        room.lastScoreBreakdown = null;
        room.lastRoundResults = [];
        room.announcement = `Tantangan dimulai! Semua kelompok silakan menjawab — 5 detik pertama poin tertinggi!`;
        broadcastRoomState(client.roomCode);
        break;
      }

      case 'MOVE_NUMBER_LINE': {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room || room.phase !== 'MATH_CHALLENGE') return;

        const player = room.players[client.playerId];
        if (!player) return;

        // In group mode, only members of the active target group can move the player
        if (room.mode === 'GROUP' && player.groupId !== room.activeTargetGroupId && !player.isHost) {
          return;
        }

        const clamped = Math.max(room.numberLineMin, Math.min(room.numberLineMax, msg.payload.position));
        room.numberLineCurrent = clamped;
        broadcastRoomState(client.roomCode);
        break;
      }

      case 'SUBMIT_ANSWER': {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room || room.phase !== 'MATH_CHALLENGE') return;

        const player = room.players[client.playerId];
        if (!player) return;

        const answeredRichQuestion = room.currentRichQuestion;
        const isLegacySubmission =
          msg.payload?.answer === undefined && msg.payload?.position !== undefined;

        if (isLegacySubmission) {
          // Legacy backward-compatible path (e.g., scripts/test-multiplayer.ts Scenario 9)
          if (room.mode === 'GROUP' && player.groupId !== room.activeTargetGroupId && !player.isHost) {
            return sendTo(client.ws, {
              type: 'ERROR',
              payload: { message: 'Hanya kelompok yang ditunjuk yang berhak mengirimkan jawaban!' }
            });
          }
          const groupId = room.activeTargetGroupId || player.groupId || 'group-1';
          const answeredAt = Date.now();
          const startedAt = room.questionStartedAt ?? answeredAt;
          const elapsedMs = Math.max(0, answeredAt - startedAt);
          const elapsedSeconds = Math.max(0, Math.round((elapsedMs / 1000) * 10) / 10);
          const isCorrect = msg.payload.position === room.currentQuestion.answer;
          const submission: RoundSubmission = {
            groupId,
            playerId: client.playerId,
            isCorrect,
            answeredAt,
            elapsedMs,
            elapsedSeconds,
            scoreBreakdown: isCorrect ? calculateScoreBreakdown(100, elapsedSeconds) : null
          };
          room.roundSubmissions[groupId] = submission;
          finalizeChallengeRound(client.roomCode, true);
          break;
        }

        // Opsi B: every active group may submit exactly 1 rich answer during the same timer
        const groupId = player.groupId;
        if (room.mode === 'GROUP' && (!groupId || !room.groups[groupId])) {
          return sendTo(client.ws, {
            type: 'ERROR',
            payload: { message: 'Kamu harus tergabung dalam kelompok untuk mengirim jawaban!' }
          });
        }
        const effectiveGroupId = groupId || player.id;
        if (room.roundSubmissions[effectiveGroupId]) {
          return sendTo(client.ws, {
            type: 'ERROR',
            payload: { message: 'Kelompokmu sudah mengirim jawaban pada babak ini!' }
          });
        }
        if (!answeredRichQuestion) return;

        const answeredAt = Date.now();
        const startedAt = room.questionStartedAt ?? answeredAt;
        const elapsedMs = Math.max(0, answeredAt - startedAt);
        const elapsedSeconds = Math.max(0, Math.round((elapsedMs / 1000) * 10) / 10);
        const isCorrect = validateQuestionAnswer(answeredRichQuestion, msg.payload.answer!);
        const submission: RoundSubmission = {
          groupId: effectiveGroupId,
          playerId: client.playerId,
          isCorrect,
          answeredAt,
          elapsedMs,
          elapsedSeconds,
          scoreBreakdown: isCorrect
            ? calculateScoreBreakdown(answeredRichQuestion.basePoints, elapsedSeconds)
            : null
        };
        room.roundSubmissions[effectiveGroupId] = submission;

        const eligibleGroups = Object.values(room.groups).filter((g) => g.memberIds.length > 0);
        const allSubmitted =
          eligibleGroups.length > 0 &&
          eligibleGroups.every((g) => Boolean(room.roundSubmissions[g.id]));

        if (allSubmitted) {
          finalizeChallengeRound(client.roomCode, false);
        } else {
          const groupName = room.groups[effectiveGroupId]?.name ?? player.name;
          const submittedCount = Object.keys(room.roundSubmissions).length;
          room.announcement = `${groupName} sudah mengirim jawaban (${submittedCount}/${eligibleGroups.length} kelompok).`;
          broadcastRoomState(client.roomCode);
        }
        break;
      }

      case 'PHASE_COMPLETE': {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room) return;

        // Only the room host advances timed phases to prevent duplicate client transitions
        if (room.hostId !== client.playerId) return;

        // Idempotency guard when client specifies expected currentPhase
        if (msg.payload?.currentPhase && msg.payload.currentPhase !== room.phase) return;

        // Progress phases
        if (room.phase === 'MUSIC_PLAYING') {
          room.phase = 'JAMUR_COMMAND';
          const cmdIndex = room.roundNumber % 2 !== 0 ? 0 : 1; // 0: gagak (1.mp3->2.mp3), 1: kethek (3.mp3->4.mp3)
          room.activeCommand = SERVER_JAMUR_COMMANDS[cmdIndex] || SERVER_JAMUR_COMMANDS[0];
          room.commandDialogElapsed = 0;
          broadcastRoomState(client.roomCode);
        } else if (room.phase === 'JAMUR_COMMAND') {
          room.phase = 'JAMUR_ACTION';
          room.actionElapsed = 0;
          broadcastRoomState(client.roomCode);
        } else if (room.phase === 'JAMUR_ACTION') {
          if (room.mode === 'GROUP') {
            room.phase = 'TURN_NOMINATION';
            room.announcement = `Giliran ${room.groups[room.activeSelectorGroupId || '']?.name || 'Kelompok Penunjuk'} untuk memilih lawan!`;
          } else {
            room.phase = 'MATH_CHALLENGE';
            room.turnTimeRemaining = room.maxTurnTime;
            room.questionStartedAt = Date.now();
            room.roundSubmissions = {};
            room.lastScoreBreakdown = null;
            room.lastRoundResults = [];
          }
          broadcastRoomState(client.roomCode);
        }
        break;
      }

      case 'END_GAME': {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room) return;

        if (room.hostId !== client.playerId) {
          return sendTo(client.ws, {
            type: 'ERROR',
            payload: { message: 'Hanya Host yang dapat mengakhiri permainan!' }
          });
        }

        if (room.phase === 'LOBBY') return;

        enterFinalLeaderboard(
          client.roomCode,
          'Host mengakhiri permainan. Inilah peringkat akhir!'
        );
        break;
      }

      case 'RETURN_TO_LOBBY': {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room) return;

        if (room.hostId !== client.playerId) {
          return sendTo(client.ws, {
            type: 'ERROR',
            payload: { message: 'Hanya Host yang dapat mengembalikan room ke ruang tunggu!' }
          });
        }

        clearFeedbackTimer(client.roomCode);
        const levelPool = getQuestionsForLevel(room.selectedLevel || 'ALL');

        // Reset all group stats while preserving group memberships
        Object.values(room.groups).forEach((g) => {
          g.score = 0;
          g.isPancer = false;
          g.correctCount = 0;
          g.fastAnswerCount = 0;
          g.totalAnswerTimeMs = 0;
        });

        room.phase = 'LOBBY';
        room.roundNumber = 1;
        room.activeTargetGroupId = null;
        room.pancerGroupId = null;
        room.feedbackResult = null;
        room.feedbackElapsed = 0;
        room.lastFeedbackMessage = null;
        room.lastScoreBreakdown = null;
        room.lastRoundResults = [];
        room.roundSubmissions = {};
        room.questionStartedAt = null;
        room.turnTimeRemaining = room.maxTurnTime;
        room.commandDialogElapsed = 0;
        room.actionElapsed = 0;
        room.questionIndex = 0;
        room.currentQuestion = SERVER_MATH_QUESTIONS[0];
        room.numberLineStart = room.currentQuestion.start;
        room.numberLineCurrent = room.currentQuestion.start;
        room.richQuestionIndex = 0;
        room.currentRichQuestion = levelPool[0] ?? null;
        room.announcement = 'Sesi baru siap! Host dapat memilih level lalu menekan Mulai Game.';
        broadcastRoomState(client.roomCode);
        break;
      }

      case 'LEAVE_ROOM': {
        handleClientDisconnect(client);
        client.roomCode = null;
        break;
      }
    }
  }

  // Vite middleware in dev, static files in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false
      },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    // Serve production assets for both /jamuran base path and root
    app.use('/jamuran', express.static(distPath));
    app.use(express.static(distPath));

    app.get('*', (req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server Jamath running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal error starting server:', err);
});
