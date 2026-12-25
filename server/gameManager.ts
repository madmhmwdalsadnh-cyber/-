import crypto from 'node:crypto';
import type { WebSocket } from 'ws';
import {
  DEFAULT_EQUIPPED,
  getShopItem,
} from '../src/game/catalog';
import {
  calculateDrawerPoints,
  calculateGuesserPoints,
  calculateMatchFinishCoins,
  calculateRoundCoins,
  checkGuess,
  generateRoomCode,
  generateWordHint,
  pickRevealIndices,
  sanitizeNickname,
  validateRoomCode,
} from '../src/game/rules';
import type {
  BrushTool,
  CanvasAction,
  ChatMessage,
  EquippedStyles,
  FillAction,
  PublicRoomSummary,
  RoomPhase,
  RoomPlayer,
  RoomSettings,
  RoomSnapshot,
  RoundSummary,
  StrokeAction,
  StrokePoint,
  WordCategoryId,
} from '../src/game/types';
import { pickWordChoices } from '../src/game/words';

interface ClientConn {
  id: string;
  ws: WebSocket;
  roomCode: string | null;
  chatTimestamps: number[];
}

interface InternalPlayer extends RoomPlayer {
  roundCoins: number;
  sessionCoinsEarned: number;
}

interface InternalRoom {
  code: string;
  settings: RoomSettings;
  phase: RoomPhase;
  round: number;
  turnIndex: number;
  turnOrder: string[];
  drawerId: string | null;
  timeRemaining: number;
  wordChoices: string[];
  secretWord: string | null;
  revealOrder: number[];
  revealedIndices: number[];
  usedWords: Set<string>;
  players: Map<string, InternalPlayer>;
  chat: ChatMessage[];
  strokes: CanvasAction[];
  guessOrder: Array<{
    playerId: string;
    nickname: string;
    rank: number;
    points: number;
    coins: number;
  }>;
  lastRoundSummary: RoundSummary | null;
  winnerCoins: Record<string, number> | null;
  createdAt: number;
}

const VALID_CATEGORIES = new Set<WordCategoryId>([
  'all',
  'animals',
  'food',
  'objects',
  'nature',
  'places',
  'sports',
  'jobs',
]);

const VALID_TOOLS = new Set<Exclude<BrushTool, 'fill'>>([
  'pen',
  'marker',
  'spray',
  'eraser',
]);

const MAX_ROOMS = 120;
const MAX_CHAT_HISTORY = 120;
const MAX_STROKES_HISTORY = 800;
const CHOOSE_TIME_SEC = 15;
const ROUND_END_TIME_SEC = 6;
const COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;

function sanitizeEquipped(raw: unknown): EquippedStyles {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_EQUIPPED };
  const input = raw as Record<string, unknown>;
  const pick = (key: keyof EquippedStyles): string => {
    const val = typeof input[key] === 'string' ? input[key] : '';
    const item = getShopItem(val);
    return item && item.slot === key ? item.id : DEFAULT_EQUIPPED[key];
  };
  return {
    avatar: pick('avatar'),
    frame: pick('frame'),
    banner: pick('banner'),
    bubble: pick('bubble'),
    title: pick('title'),
    brush: pick('brush'),
  };
}

function sanitizeSettings(
  raw: unknown,
  fallback?: RoomSettings,
): RoomSettings {
  const base: RoomSettings = fallback ?? {
    maxPlayers: 8,
    totalRounds: 3,
    drawTimeSec: 60,
    category: 'all',
    isPrivate: true,
    roomName: 'غرفة رسم',
  };
  if (!raw || typeof raw !== 'object') return { ...base };
  const input = raw as Record<string, unknown>;
  const maxPlayers = Math.min(
    12,
    Math.max(2, Math.floor(Number(input.maxPlayers ?? base.maxPlayers) || 8)),
  );
  const totalRounds = Math.min(
    8,
    Math.max(1, Math.floor(Number(input.totalRounds ?? base.totalRounds) || 3)),
  );
  const allowedTimes = [45, 60, 80, 100];
  const requestedTime = Number(input.drawTimeSec ?? base.drawTimeSec);
  const drawTimeSec = allowedTimes.includes(requestedTime) ? requestedTime : 60;
  const cat = String(input.category ?? base.category) as WordCategoryId;
  const category = VALID_CATEGORIES.has(cat) ? cat : base.category;
  const isPrivate =
    typeof input.isPrivate === 'boolean' ? input.isPrivate : base.isPrivate;
  const roomNameRaw =
    typeof input.roomName === 'string' ? input.roomName.trim() : base.roomName;
  const roomName = Array.from(roomNameRaw || 'غرفة رسم').slice(0, 28).join('');

  return {
    maxPlayers,
    totalRounds,
    drawTimeSec,
    category,
    isPrivate,
    roomName,
  };
}

function safePoints(raw: unknown): StrokePoint[] {
  if (!Array.isArray(raw)) return [];
  const pts: StrokePoint[] = [];
  for (let i = 0; i < Math.min(raw.length, 160); i += 1) {
    const p = raw[i];
    if (!p || typeof p !== 'object') continue;
    const x = Number((p as { x?: unknown }).x);
    const y = Number((p as { y?: unknown }).y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    pts.push({
      x: Math.max(0, Math.min(1, x)),
      y: Math.max(0, Math.min(1, y)),
    });
  }
  return pts;
}

export class GameManager {
  private clients = new Map<string, ClientConn>();
  private rooms = new Map<string, InternalRoom>();
  private tickHandle: ReturnType<typeof setInterval>;

  constructor() {
    this.tickHandle = setInterval(() => this.tickAllRooms(), 1000);
  }

  public dispose(): void {
    clearInterval(this.tickHandle);
  }

  public registerClient(ws: WebSocket): string {
    const id = crypto.randomUUID();
    this.clients.set(id, {
      id,
      ws,
      roomCode: null,
      chatTimestamps: [],
    });
    this.send(ws, {
      type: 'connected',
      clientId: id,
      rooms: this.listPublicRooms(),
    });
    return id;
  }

  public unregisterClient(clientId: string): void {
    const conn = this.clients.get(clientId);
    if (!conn) return;
    if (conn.roomCode) {
      this.leaveRoom(clientId);
    }
    this.clients.delete(clientId);
  }

  public listPublicRooms(): PublicRoomSummary[] {
    const list: PublicRoomSummary[] = [];
    for (const room of this.rooms.values()) {
      if (room.settings.isPrivate) continue;
      if (room.players.size === 0) continue;
      list.push({
        code: room.code,
        roomName: room.settings.roomName,
        playerCount: room.players.size,
        maxPlayers: room.settings.maxPlayers,
        category: room.settings.category,
        phase: room.phase,
      });
    }
    return list.sort((a, b) => b.playerCount - a.playerCount).slice(0, 30);
  }

  public handleMessage(clientId: string, rawText: string): void {
    const conn = this.clients.get(clientId);
    if (!conn) return;
    if (rawText.length > 32_000) return;

    let msg: Record<string, unknown>;
    try {
      const parsed = JSON.parse(rawText);
      if (!parsed || typeof parsed !== 'object') return;
      msg = parsed as Record<string, unknown>;
    } catch {
      return;
    }

    const type = typeof msg.type === 'string' ? msg.type : '';

    switch (type) {
      case 'room:list':
        this.send(conn.ws, {
          type: 'room:list',
          rooms: this.listPublicRooms(),
        });
        break;
      case 'room:create':
        this.handleCreateRoom(conn, msg);
        break;
      case 'room:join':
        this.handleJoinRoom(conn, msg);
        break;
      case 'room:quick_match':
        this.handleQuickMatch(conn, msg);
        break;
      case 'room:leave':
        this.leaveRoom(clientId);
        this.send(conn.ws, { type: 'room:left', rooms: this.listPublicRooms() });
        break;
      case 'room:update_settings':
        this.handleUpdateSettings(conn, msg);
        break;
      case 'profile:update':
        this.handleProfileUpdate(conn, msg);
        break;
      case 'game:start':
        this.handleStartGame(conn);
        break;
      case 'game:choose_word':
        this.handleChooseWord(conn, msg);
        break;
      case 'game:play_again':
        this.handlePlayAgain(conn);
        break;
      case 'canvas:stroke_start':
      case 'canvas:stroke_append':
      case 'canvas:stroke_end':
        this.handleStrokeEvent(conn, type, msg);
        break;
      case 'canvas:fill':
        this.handleFillEvent(conn, msg);
        break;
      case 'canvas:undo':
        this.handleUndo(conn);
        break;
      case 'canvas:clear':
        this.handleClear(conn);
        break;
      case 'chat:send':
        this.handleChatSend(conn, msg);
        break;
      case 'ping':
        this.send(conn.ws, { type: 'pong' });
        break;
      default:
        break;
    }
  }

  private uniqueCode(): string {
    for (let i = 0; i < 40; i += 1) {
      const candidate = generateRoomCode(5);
      if (!this.rooms.has(candidate)) return candidate;
    }
    return generateRoomCode(6);
  }

  private createRoomInternal(
    settings: RoomSettings,
    hostConn: ClientConn,
    nickname: string,
    equipped: EquippedStyles,
  ): InternalRoom | null {
    if (this.rooms.size >= MAX_ROOMS) {
      // Remove oldest empty rooms first
      for (const [code, room] of this.rooms.entries()) {
        if (room.players.size === 0) this.rooms.delete(code);
      }
      if (this.rooms.size >= MAX_ROOMS) return null;
    }

    const code = this.uniqueCode();
    const room: InternalRoom = {
      code,
      settings,
      phase: 'waiting',
      round: 1,
      turnIndex: 0,
      turnOrder: [hostConn.id],
      drawerId: null,
      timeRemaining: 0,
      wordChoices: [],
      secretWord: null,
      revealOrder: [],
      revealedIndices: [],
      usedWords: new Set(),
      players: new Map(),
      chat: [],
      strokes: [],
      guessOrder: [],
      lastRoundSummary: null,
      winnerCoins: null,
      createdAt: Date.now(),
    };

    room.players.set(hostConn.id, {
      id: hostConn.id,
      nickname,
      score: 0,
      roundScore: 0,
      roundCoins: 0,
      sessionCoinsEarned: 0,
      isHost: true,
      isDrawer: false,
      hasGuessed: false,
      guessRank: null,
      connected: true,
      equipped,
    });

    this.rooms.set(code, room);
    hostConn.roomCode = code;
    this.addSystemChat(
      room,
      'system',
      settings.isPrivate
        ? `تم إنشاء غرفة خاصة برمز ${code}. شارك الرمز مع أصدقائك للانضمام!`
        : `أهلاً بك في غرفة "${settings.roomName}".`,
    );
    return room;
  }

  private handleCreateRoom(conn: ClientConn, msg: Record<string, unknown>): void {
    if (conn.roomCode) {
      this.leaveRoom(conn.id);
    }
    const nickname =
      sanitizeNickname(typeof msg.nickname === 'string' ? msg.nickname : '') ||
      'فنان';
    const equipped = sanitizeEquipped(msg.equipped);
    const settings = sanitizeSettings(msg.settings, {
      maxPlayers: 8,
      totalRounds: 3,
      drawTimeSec: 60,
      category: 'all',
      isPrivate: true,
      roomName: `غرفة ${nickname}`,
    });

    const room = this.createRoomInternal(settings, conn, nickname, equipped);
    if (!room) {
      this.send(conn.ws, {
        type: 'error',
        message: 'عدد الغرف ممتلئ حالياً، حاول بعد قليل.',
      });
      return;
    }

    this.broadcastRoomState(room);
  }

  private handleJoinRoom(conn: ClientConn, msg: Record<string, unknown>): void {
    const rawCode =
      typeof msg.code === 'string' ? msg.code.trim().toUpperCase() : '';
    if (!validateRoomCode(rawCode)) {
      this.send(conn.ws, {
        type: 'error',
        message: 'رمز الغرفة غير صالح. أدخل 4 إلى 8 أحرف أو أرقام.',
      });
      return;
    }
    const room = this.rooms.get(rawCode);
    if (!room) {
      this.send(conn.ws, {
        type: 'error',
        message: `لم يتم العثور على غرفة بالرمز ${rawCode}.`,
      });
      return;
    }
    if (room.players.size >= room.settings.maxPlayers) {
      this.send(conn.ws, {
        type: 'error',
        message: 'الغرفة ممتلئة بالكامل.',
      });
      return;
    }

    if (conn.roomCode && conn.roomCode !== room.code) {
      this.leaveRoom(conn.id);
    }

    const nickname =
      sanitizeNickname(typeof msg.nickname === 'string' ? msg.nickname : '') ||
      'فنان';
    const equipped = sanitizeEquipped(msg.equipped);

    room.players.set(conn.id, {
      id: conn.id,
      nickname,
      score: 0,
      roundScore: 0,
      roundCoins: 0,
      sessionCoinsEarned: 0,
      isHost: room.players.size === 0,
      isDrawer: false,
      hasGuessed: false,
      guessRank: null,
      connected: true,
      equipped,
    });
    if (!room.turnOrder.includes(conn.id)) {
      room.turnOrder.push(conn.id);
    }
    conn.roomCode = room.code;

    this.addSystemChat(room, 'join', `انضم ${nickname} إلى الغرفة.`);
    this.broadcastRoomState(room);
  }

  private handleQuickMatch(conn: ClientConn, msg: Record<string, unknown>): void {
    const nickname =
      sanitizeNickname(typeof msg.nickname === 'string' ? msg.nickname : '') ||
      'فنان';
    const equipped = sanitizeEquipped(msg.equipped);

    // Find best open public room (prefer waiting/playing with space)
    let bestRoom: InternalRoom | null = null;
    for (const room of this.rooms.values()) {
      if (room.settings.isPrivate) continue;
      if (room.players.size >= room.settings.maxPlayers) continue;
      if (room.phase === 'game_over') continue;
      if (!bestRoom || room.players.size > bestRoom.players.size) {
        bestRoom = room;
      }
    }

    if (bestRoom) {
      this.handleJoinRoom(conn, {
        code: bestRoom.code,
        nickname,
        equipped,
      });
      return;
    }

    if (conn.roomCode) {
      this.leaveRoom(conn.id);
    }

    const room = this.createRoomInternal(
      {
        maxPlayers: 8,
        totalRounds: 3,
        drawTimeSec: 60,
        category: 'all',
        isPrivate: false,
        roomName: `الغرفة العامة ${nickname}`,
      },
      conn,
      nickname,
      equipped,
    );
    if (!room) {
      this.send(conn.ws, {
        type: 'error',
        message: 'تعذّر إنشاء غرفة جديدة حالياً.',
      });
      return;
    }
    this.broadcastRoomState(room);
  }

  private leaveRoom(clientId: string): void {
    const conn = this.clients.get(clientId);
    if (!conn || !conn.roomCode) return;
    const room = this.rooms.get(conn.roomCode);
    conn.roomCode = null;
    if (!room) return;

    const leaving = room.players.get(clientId);
    if (!leaving) return;
    room.players.delete(clientId);
    room.turnOrder = room.turnOrder.filter((id) => id !== clientId);

    if (room.players.size === 0) {
      this.rooms.delete(room.code);
      return;
    }

    if (leaving.isHost) {
      const nextHost = room.players.values().next().value as
        | InternalPlayer
        | undefined;
      if (nextHost) nextHost.isHost = true;
    }

    this.addSystemChat(room, 'leave', `غادر ${leaving.nickname} الغرفة.`);

    if (
      (room.phase === 'choosing' || room.phase === 'drawing') &&
      room.drawerId === clientId
    ) {
      this.finishRound(room, 'drawer_left');
      return;
    }

    if (room.phase === 'drawing') {
      this.checkAllGuessed(room);
    }
    this.broadcastRoomState(room);
  }

  private handleUpdateSettings(
    conn: ClientConn,
    msg: Record<string, unknown>,
  ): void {
    const room = this.getRoomForClient(conn);
    if (!room) return;
    const player = room.players.get(conn.id);
    if (!player?.isHost || room.phase !== 'waiting') return;
    room.settings = sanitizeSettings(msg.settings, room.settings);
    this.broadcastRoomState(room);
  }

  private handleProfileUpdate(
    conn: ClientConn,
    msg: Record<string, unknown>,
  ): void {
    const room = this.getRoomForClient(conn);
    if (!room) return;
    const player = room.players.get(conn.id);
    if (!player) return;
    if (typeof msg.nickname === 'string') {
      const cleaned = sanitizeNickname(msg.nickname);
      if (cleaned) player.nickname = cleaned;
    }
    if (msg.equipped) {
      player.equipped = sanitizeEquipped(msg.equipped);
    }
    this.broadcastRoomState(room);
  }

  private handleStartGame(conn: ClientConn): void {
    const room = this.getRoomForClient(conn);
    if (!room) return;
    const player = room.players.get(conn.id);
    if (!player?.isHost) return;
    if (room.phase !== 'waiting' && room.phase !== 'game_over') return;

    this.resetMatchState(room);
    this.beginNextTurn(room, true);
  }

  private handlePlayAgain(conn: ClientConn): void {
    this.handleStartGame(conn);
  }

  private resetMatchState(room: InternalRoom): void {
    room.round = 1;
    room.turnIndex = 0;
    room.turnOrder = Array.from(room.players.keys());
    room.usedWords.clear();
    room.lastRoundSummary = null;
    room.winnerCoins = null;
    room.strokes = [];
    for (const p of room.players.values()) {
      p.score = 0;
      p.roundScore = 0;
      p.roundCoins = 0;
      p.sessionCoinsEarned = 0;
      p.hasGuessed = false;
      p.guessRank = null;
      p.isDrawer = false;
    }
  }

  private beginNextTurn(room: InternalRoom, isFirst = false): void {
    const activeIds = room.turnOrder.filter((id) => room.players.has(id));
    for (const id of room.players.keys()) {
      if (!activeIds.includes(id)) activeIds.push(id);
    }
    room.turnOrder = activeIds;

    if (room.turnOrder.length === 0) {
      room.phase = 'waiting';
      return;
    }

    if (!isFirst) {
      room.turnIndex += 1;
      if (room.turnIndex >= room.turnOrder.length) {
        room.turnIndex = 0;
        room.round += 1;
      }
    }

    if (room.round > room.settings.totalRounds) {
      this.finishMatch(room);
      return;
    }

    const drawerId = room.turnOrder[room.turnIndex] ?? room.turnOrder[0];
    room.drawerId = drawerId;
    room.phase = 'choosing';
    room.timeRemaining = CHOOSE_TIME_SEC;
    room.secretWord = null;
    room.revealOrder = [];
    room.revealedIndices = [];
    room.strokes = [];
    room.guessOrder = [];
    room.wordChoices = pickWordChoices(room.settings.category, room.usedWords, 3);

    for (const p of room.players.values()) {
      p.isDrawer = p.id === drawerId;
      p.hasGuessed = false;
      p.guessRank = null;
      p.roundScore = 0;
      p.roundCoins = 0;
    }

    const drawer = room.players.get(drawerId);
    if (drawer) {
      this.addSystemChat(
        room,
        'system',
        `الجولة ${room.round} من ${room.settings.totalRounds} — دور ${drawer.nickname} لاختيار الكلمة.`,
      );
    }
    this.broadcastRoomState(room);
  }

  private handleChooseWord(
    conn: ClientConn,
    msg: Record<string, unknown>,
  ): void {
    const room = this.getRoomForClient(conn);
    if (!room || room.phase !== 'choosing' || room.drawerId !== conn.id) return;
    const chosen = typeof msg.word === 'string' ? msg.word : '';
    const valid = room.wordChoices.includes(chosen)
      ? chosen
      : room.wordChoices[0];
    if (!valid) return;
    this.startDrawingPhase(room, valid);
  }

  private startDrawingPhase(room: InternalRoom, word: string): void {
    room.secretWord = word;
    room.usedWords.add(word);
    room.phase = 'drawing';
    room.timeRemaining = room.settings.drawTimeSec;
    room.revealOrder = pickRevealIndices(word, 2);
    room.revealedIndices = [];
    room.strokes = [];
    room.guessOrder = [];
    room.wordChoices = [];
    room.lastRoundSummary = null;

    const drawer = room.drawerId ? room.players.get(room.drawerId) : undefined;
    this.addSystemChat(
      room,
      'system',
      `بدأ ${drawer?.nickname ?? 'الرسام'} الرسم الآن! اكتب تخمينك في الدردشة.`,
    );
    this.broadcastRoomState(room);
  }

  private handleStrokeEvent(
    conn: ClientConn,
    eventType:
      | 'canvas:stroke_start'
      | 'canvas:stroke_append'
      | 'canvas:stroke_end',
    msg: Record<string, unknown>,
  ): void {
    const room = this.getRoomForClient(conn);
    if (!room || room.phase !== 'drawing' || room.drawerId !== conn.id) return;

    if (eventType === 'canvas:stroke_start') {
      const id =
        typeof msg.id === 'string' && msg.id.length <= 64
          ? msg.id
          : crypto.randomUUID();
      const toolRaw = String(msg.tool ?? 'pen') as Exclude<BrushTool, 'fill'>;
      const tool = VALID_TOOLS.has(toolRaw) ? toolRaw : 'pen';
      const color =
        typeof msg.color === 'string' && COLOR_RE.test(msg.color)
          ? msg.color
          : '#1C2434';
      const size = Math.max(1, Math.min(48, Number(msg.size) || 4));
      const brushStyle =
        typeof msg.brushStyle === 'string'
          ? msg.brushStyle.slice(0, 32)
          : 'br_standard';
      const mirror = Boolean(msg.mirror);
      const points = safePoints(msg.points);
      if (points.length === 0) return;

      const stroke: StrokeAction = {
        id,
        type: 'stroke',
        tool,
        color,
        size,
        brushStyle,
        mirror,
        points,
      };
      if (room.strokes.length < MAX_STROKES_HISTORY) {
        room.strokes.push(stroke);
      }
      this.broadcastToRoomExcept(room, conn.id, {
        type: 'canvas:stroke_start',
        stroke,
      });
      return;
    }

    if (eventType === 'canvas:stroke_append') {
      const id = typeof msg.id === 'string' ? msg.id : '';
      const points = safePoints(msg.points);
      if (!id || points.length === 0) return;
      const existing = room.strokes.find(
        (s): s is StrokeAction => s.type === 'stroke' && s.id === id,
      );
      if (existing && existing.points.length < 1800) {
        existing.points.push(...points);
      }
      this.broadcastToRoomExcept(room, conn.id, {
        type: 'canvas:stroke_append',
        id,
        points,
      });
      return;
    }

    if (eventType === 'canvas:stroke_end') {
      const id = typeof msg.id === 'string' ? msg.id : '';
      if (!id) return;
      this.broadcastToRoomExcept(room, conn.id, {
        type: 'canvas:stroke_end',
        id,
      });
    }
  }

  private handleFillEvent(
    conn: ClientConn,
    msg: Record<string, unknown>,
  ): void {
    const room = this.getRoomForClient(conn);
    if (!room || room.phase !== 'drawing' || room.drawerId !== conn.id) return;
    const x = Number(msg.x);
    const y = Number(msg.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const color =
      typeof msg.color === 'string' && COLOR_RE.test(msg.color)
        ? msg.color
        : '#1C2434';
    const action: FillAction = {
      id:
        typeof msg.id === 'string' && msg.id.length <= 64
          ? msg.id
          : crypto.randomUUID(),
      type: 'fill',
      x: Math.max(0, Math.min(1, x)),
      y: Math.max(0, Math.min(1, y)),
      color,
    };
    if (room.strokes.length < MAX_STROKES_HISTORY) {
      room.strokes.push(action);
    }
    this.broadcastToRoomExcept(room, conn.id, {
      type: 'canvas:fill',
      action,
    });
  }

  private handleUndo(conn: ClientConn): void {
    const room = this.getRoomForClient(conn);
    if (!room || room.phase !== 'drawing' || room.drawerId !== conn.id) return;
    if (room.strokes.length === 0) return;
    room.strokes.pop();
    this.broadcastToRoom(room, { type: 'canvas:sync', strokes: room.strokes });
  }

  private handleClear(conn: ClientConn): void {
    const room = this.getRoomForClient(conn);
    if (!room || room.phase !== 'drawing' || room.drawerId !== conn.id) return;
    room.strokes = [];
    this.broadcastToRoom(room, { type: 'canvas:clear' });
  }

  private handleChatSend(conn: ClientConn, msg: Record<string, unknown>): void {
    const room = this.getRoomForClient(conn);
    if (!room) return;
    const player = room.players.get(conn.id);
    if (!player) return;

    // Simple sliding-window rate limit (max 6 messages per 4 seconds)
    const now = Date.now();
    conn.chatTimestamps = conn.chatTimestamps.filter((t) => now - t < 4000);
    if (conn.chatTimestamps.length >= 6) return;
    conn.chatTimestamps.push(now);

    const rawText = typeof msg.text === 'string' ? msg.text.trim() : '';
    const text = Array.from(rawText).slice(0, 120).join('');
    if (!text) return;

    // If not in drawing phase, send as regular chat
    if (room.phase !== 'drawing' || !room.secretWord) {
      this.pushAndBroadcastChat(room, {
        id: crypto.randomUUID(),
        kind: 'chat',
        senderId: player.id,
        senderName: player.nickname,
        bubbleStyle: player.equipped.bubble,
        text,
        timestamp: now,
      });
      return;
    }

    // Drawer or player who already guessed talks in the guessed-only channel
    if (player.isDrawer || player.hasGuessed) {
      const chatMsg: ChatMessage = {
        id: crypto.randomUUID(),
        kind: 'guessed_chat',
        senderId: player.id,
        senderName: player.nickname,
        bubbleStyle: player.equipped.bubble,
        text,
        timestamp: now,
      };
      this.pushChat(room, chatMsg);
      for (const p of room.players.values()) {
        if (p.isDrawer || p.hasGuessed) {
          const targetConn = this.clients.get(p.id);
          if (targetConn) this.send(targetConn.ws, { type: 'chat:new', message: chatMsg });
        }
      }
      return;
    }

    // Evaluate guess against the secret Arabic word on the server!
    const result = checkGuess(text, room.secretWord);

    if (result === 'exact') {
      const rank = room.guessOrder.length + 1;
      const points = calculateGuesserPoints(
        rank,
        room.timeRemaining,
        room.settings.drawTimeSec,
      );
      const coins = calculateRoundCoins({ role: 'guesser', rank });

      player.hasGuessed = true;
      player.guessRank = rank;
      player.score += points;
      player.roundScore += points;
      player.roundCoins += coins;
      player.sessionCoinsEarned += coins;

      room.guessOrder.push({
        playerId: player.id,
        nickname: player.nickname,
        rank,
        points,
        coins,
      });

      this.addSystemChat(
        room,
        'correct',
        `خمّن ${player.nickname} الكلمة الصحيحة! المركز ${rank} (+${points} نقطة)`,
        { rank, points },
      );

      // Award coins immediately via direct notification so client persists it
      this.send(conn.ws, {
        type: 'coins:earned',
        amount: coins,
        reason: `تخمين صحيح — المركز ${rank}`,
      });

      this.broadcastRoomState(room);
      this.checkAllGuessed(room);
      return;
    }

    if (result === 'close') {
      // Broadcast the public message? NO — hide close guess so others don't copy exact typo!
      this.send(conn.ws, {
        type: 'chat:new',
        message: {
          id: crypto.randomUUID(),
          kind: 'close',
          text: `"${text}" — قريب جداً! حاول مرة أخرى.`,
          timestamp: now,
        } satisfies ChatMessage,
      });
      return;
    }

    // Regular wrong guess shown as normal chat
    this.pushAndBroadcastChat(room, {
      id: crypto.randomUUID(),
      kind: 'chat',
      senderId: player.id,
      senderName: player.nickname,
      bubbleStyle: player.equipped.bubble,
      text,
      timestamp: now,
    });
  }

  private checkAllGuessed(room: InternalRoom): void {
    const guessers = Array.from(room.players.values()).filter((p) => !p.isDrawer);
    if (guessers.length === 0) return;
    if (guessers.every((p) => p.hasGuessed)) {
      this.finishRound(room, 'all_guessed');
    }
  }

  private finishRound(
    room: InternalRoom,
    reason: 'all_guessed' | 'timeout' | 'drawer_left',
  ): void {
    const word = room.secretWord ?? '';
    const drawer = room.drawerId ? room.players.get(room.drawerId) : undefined;
    const totalGuessers = Array.from(room.players.values()).filter(
      (p) => !p.isDrawer,
    ).length;
    const drawerPoints = calculateDrawerPoints(
      room.guessOrder.length,
      totalGuessers,
    );
    const drawerCoins = calculateRoundCoins({
      role: 'drawer',
      correctCount: room.guessOrder.length,
    });

    if (drawer && drawerPoints > 0) {
      drawer.score += drawerPoints;
      drawer.roundScore += drawerPoints;
      drawer.roundCoins += drawerCoins;
      drawer.sessionCoinsEarned += drawerCoins;
      const dConn = this.clients.get(drawer.id);
      if (dConn && drawerCoins > 0) {
        this.send(dConn.ws, {
          type: 'coins:earned',
          amount: drawerCoins,
          reason: `مكافأة الرسم (${room.guessOrder.length} تخمينات صحيحة)`,
        });
      }
    }

    room.lastRoundSummary = {
      word,
      drawerName: drawer?.nickname ?? 'الرسام',
      drawerPoints,
      guessers: [...room.guessOrder],
      reason,
    };
    room.phase = 'round_end';
    room.timeRemaining = ROUND_END_TIME_SEC;
    if (word) {
      this.addSystemChat(
        room,
        'system',
        reason === 'all_guessed'
          ? `خمّن الجميع الكلمة! الكلمة هي: ${word}`
          : reason === 'drawer_left'
            ? `غادر الرسام. كانت الكلمة: ${word}`
            : `انتهى الوقت! الكلمة هي: ${word}`,
      );
    }
    this.broadcastRoomState(room);
  }

  private finishMatch(room: InternalRoom): void {
    room.phase = 'game_over';
    room.timeRemaining = 0;
    room.drawerId = null;

    const sorted = Array.from(room.players.values()).sort(
      (a, b) => b.score - a.score,
    );
    const winnerCoins: Record<string, number> = {};

    sorted.forEach((p, idx) => {
      const placement = idx + 1;
      const bonus = calculateMatchFinishCoins(placement, sorted.length);
      winnerCoins[p.id] = p.sessionCoinsEarned + bonus;
      const pConn = this.clients.get(p.id);
      if (pConn) {
        this.send(pConn.ws, {
          type: 'match:reward',
          coins: bonus,
          placement,
          score: p.score,
          won: placement === 1 && sorted.length > 1,
        });
      }
    });

    room.winnerCoins = winnerCoins;
    this.broadcastRoomState(room);
  }

  private tickAllRooms(): void {
    for (const room of this.rooms.values()) {
      if (room.players.size === 0) {
        this.rooms.delete(room.code);
        continue;
      }

      if (room.phase === 'choosing') {
        room.timeRemaining -= 1;
        if (room.timeRemaining <= 0) {
          const fallbackWord = room.wordChoices[0] ?? 'قطة';
          this.startDrawingPhase(room, fallbackWord);
        } else {
          this.broadcastToRoom(room, {
            type: 'game:tick',
            timeRemaining: room.timeRemaining,
            wordHint: '',
          });
        }
        continue;
      }

      if (room.phase === 'drawing') {
        room.timeRemaining -= 1;
        const total = room.settings.drawTimeSec;
        // Progressive hint reveal at 50% and 25% time remaining
        if (
          room.secretWord &&
          room.timeRemaining === Math.floor(total * 0.5) &&
          room.revealOrder.length >= 1 &&
          room.revealedIndices.length === 0
        ) {
          room.revealedIndices.push(room.revealOrder[0]);
        } else if (
          room.secretWord &&
          room.timeRemaining === Math.floor(total * 0.25) &&
          room.revealOrder.length >= 2 &&
          room.revealedIndices.length === 1
        ) {
          room.revealedIndices.push(room.revealOrder[1]);
        }

        if (room.timeRemaining <= 0) {
          this.finishRound(room, 'timeout');
        } else {
          const wordHint = room.secretWord
            ? generateWordHint(room.secretWord, room.revealedIndices)
            : '';
          this.broadcastToRoom(room, {
            type: 'game:tick',
            timeRemaining: room.timeRemaining,
            wordHint,
          });
        }
        continue;
      }

      if (room.phase === 'round_end') {
        room.timeRemaining -= 1;
        if (room.timeRemaining <= 0) {
          this.beginNextTurn(room, false);
        } else {
          this.broadcastToRoom(room, {
            type: 'game:tick',
            timeRemaining: room.timeRemaining,
            wordHint: room.secretWord ?? '',
          });
        }
      }
    }
  }

  private getRoomForClient(conn: ClientConn): InternalRoom | undefined {
    if (!conn.roomCode) return undefined;
    return this.rooms.get(conn.roomCode);
  }

  private pushChat(room: InternalRoom, message: ChatMessage): void {
    room.chat.push(message);
    if (room.chat.length > MAX_CHAT_HISTORY) {
      room.chat.shift();
    }
  }

  private addSystemChat(
    room: InternalRoom,
    kind: ChatMessage['kind'],
    text: string,
    extra?: { rank?: number; points?: number },
  ): void {
    const msg: ChatMessage = {
      id: crypto.randomUUID(),
      kind,
      text,
      rank: extra?.rank,
      points: extra?.points,
      timestamp: Date.now(),
    };
    this.pushAndBroadcastChat(room, msg);
  }

  private pushAndBroadcastChat(room: InternalRoom, message: ChatMessage): void {
    this.pushChat(room, message);
    this.broadcastToRoom(room, { type: 'chat:new', message });
  }

  private buildSnapshotFor(
    room: InternalRoom,
    viewerId: string,
  ): RoomSnapshot {
    const viewer = room.players.get(viewerId);
    const canSeeSecret =
      room.phase === 'round_end' ||
      room.phase === 'game_over' ||
      Boolean(viewer?.isDrawer) ||
      Boolean(viewer?.hasGuessed);

    const visibleChat = room.chat.filter((m) => {
      if (m.kind === 'guessed_chat') {
        return (
          Boolean(viewer?.isDrawer) ||
          Boolean(viewer?.hasGuessed) ||
          room.phase === 'round_end'
        );
      }
      return true;
    });

    const players: RoomPlayer[] = Array.from(room.players.values())
      .map((p) => ({
        id: p.id,
        nickname: p.nickname,
        score: p.score,
        roundScore: p.roundScore,
        isHost: p.isHost,
        isDrawer: p.isDrawer,
        hasGuessed: p.hasGuessed,
        guessRank: p.guessRank,
        connected: p.connected,
        equipped: p.equipped,
      }))
      .sort((a, b) => b.score - a.score);

    return {
      code: room.code,
      settings: room.settings,
      phase: room.phase,
      round: room.round,
      turnIndex: room.turnIndex,
      drawerId: room.drawerId,
      timeRemaining: room.timeRemaining,
      wordHint:
        room.secretWord && room.phase === 'drawing'
          ? generateWordHint(room.secretWord, room.revealedIndices)
          : room.secretWord ?? '',
      wordLength: room.secretWord
        ? Array.from(room.secretWord.replace(/\s+/g, '')).length
        : 0,
      wordChoices:
        room.phase === 'choosing' && room.drawerId === viewerId
          ? room.wordChoices
          : null,
      secretWord: canSeeSecret ? room.secretWord : null,
      players,
      chat: visibleChat,
      strokes: room.strokes,
      lastRoundSummary: room.lastRoundSummary,
      winnerCoins: room.winnerCoins,
      yourId: viewerId,
    };
  }

  private broadcastRoomState(room: InternalRoom): void {
    for (const playerId of room.players.keys()) {
      const conn = this.clients.get(playerId);
      if (!conn) continue;
      this.send(conn.ws, {
        type: 'room:state',
        room: this.buildSnapshotFor(room, playerId),
      });
    }
  }

  private broadcastToRoom(room: InternalRoom, payload: unknown): void {
    const encoded = JSON.stringify(payload);
    for (const playerId of room.players.keys()) {
      const conn = this.clients.get(playerId);
      if (conn && conn.ws.readyState === conn.ws.OPEN) {
        conn.ws.send(encoded);
      }
    }
  }

  private broadcastToRoomExcept(
    room: InternalRoom,
    excludeId: string,
    payload: unknown,
  ): void {
    const encoded = JSON.stringify(payload);
    for (const playerId of room.players.keys()) {
      if (playerId === excludeId) continue;
      const conn = this.clients.get(playerId);
      if (conn && conn.ws.readyState === conn.ws.OPEN) {
        conn.ws.send(encoded);
      }
    }
  }

  private send(ws: WebSocket, payload: unknown): void {
    if (ws.readyState === ws.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }
}
