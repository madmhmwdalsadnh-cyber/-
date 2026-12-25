export type WordCategoryId =
  | 'all'
  | 'animals'
  | 'food'
  | 'objects'
  | 'nature'
  | 'places'
  | 'sports'
  | 'jobs';

export interface WordEntry {
  word: string;
  category: Exclude<WordCategoryId, 'all'>;
  difficulty: 'easy' | 'medium' | 'hard';
}

export type CosmeticSlot =
  | 'avatar'
  | 'frame'
  | 'banner'
  | 'bubble'
  | 'title'
  | 'brush';

export interface EquippedStyles {
  avatar: string;
  frame: string;
  banner: string;
  bubble: string;
  title: string;
  brush: string;
}

export interface PlayerProfile {
  ownerId?: string;
  nickname: string;
  coins: number;
  totalWins: number;
  totalGames: number;
  totalCorrectGuesses: number;
  totalScore: number;
  ownedItems: string[];
  equipped: EquippedStyles;
}

export interface RoomSettings {
  maxPlayers: number;
  totalRounds: number;
  drawTimeSec: number;
  category: WordCategoryId;
  isPrivate: boolean;
  roomName: string;
}

export type RoomPhase =
  | 'waiting'
  | 'choosing'
  | 'drawing'
  | 'round_end'
  | 'game_over';

export interface RoomPlayer {
  id: string;
  nickname: string;
  score: number;
  roundScore: number;
  isHost: boolean;
  isDrawer: boolean;
  hasGuessed: boolean;
  guessRank: number | null;
  connected: boolean;
  equipped: EquippedStyles;
}

export type BrushTool = 'pen' | 'marker' | 'spray' | 'eraser' | 'fill';

export interface StrokePoint {
  x: number;
  y: number;
}

export interface StrokeAction {
  id: string;
  type: 'stroke';
  tool: Exclude<BrushTool, 'fill'>;
  color: string;
  size: number;
  brushStyle: string;
  mirror: boolean;
  points: StrokePoint[];
}

export interface FillAction {
  id: string;
  type: 'fill';
  x: number;
  y: number;
  color: string;
}

export type CanvasAction = StrokeAction | FillAction;

export type ChatMessageKind =
  | 'chat'
  | 'guessed_chat'
  | 'correct'
  | 'close'
  | 'system'
  | 'join'
  | 'leave';

export interface ChatMessage {
  id: string;
  kind: ChatMessageKind;
  senderId?: string;
  senderName?: string;
  bubbleStyle?: string;
  text: string;
  rank?: number;
  points?: number;
  timestamp: number;
}

export interface RoundSummary {
  word: string;
  drawerName: string;
  drawerPoints: number;
  guessers: Array<{
    playerId: string;
    nickname: string;
    rank: number;
    points: number;
    coins: number;
  }>;
  reason: 'all_guessed' | 'timeout' | 'drawer_left';
}

export interface PublicRoomSummary {
  code: string;
  roomName: string;
  playerCount: number;
  maxPlayers: number;
  category: WordCategoryId;
  phase: RoomPhase;
}

export interface RoomSnapshot {
  code: string;
  settings: RoomSettings;
  phase: RoomPhase;
  round: number;
  turnIndex: number;
  drawerId: string | null;
  timeRemaining: number;
  wordHint: string;
  wordLength: number;
  wordChoices: string[] | null;
  secretWord: string | null;
  players: RoomPlayer[];
  chat: ChatMessage[];
  strokes: CanvasAction[];
  lastRoundSummary: RoundSummary | null;
  winnerCoins: Record<string, number> | null;
  yourId: string;
}

export interface LeaderboardRecord {
  userId: string;
  nickname: string;
  totalWins: number;
  totalScore: number;
  avatarId: string;
  frameId: string;
  titleId: string;
}
