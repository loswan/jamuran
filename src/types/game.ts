export type GameMode = 'INDIVIDUAL' | 'GROUP';

export type GameState =
  | 'MENU'
  | 'CHARACTER_SELECT'
  | 'MODE_SELECT'
  | 'LOBBY'
  | 'MUSIC_PLAYING'
  | 'MUSIC_STOPPED'
  | 'JAMUR_COMMAND'
  | 'JAMUR_ACTION'
  | 'TURN_NOMINATION'
  | 'MATH_CHALLENGE'
  | 'FEEDBACK_CORRECT'
  | 'FEEDBACK_WRONG'
  | 'ROUND_VICTORY'
  | 'FINAL_LEADERBOARD';

export type CharacterType = 'boy' | 'girl';

export interface CharacterInfo {
  id: CharacterType;
  name: string;
  title: string;
  description: string;
  attire: string;
  color: string;
}

export interface PlayerProfile {
  id: string;
  name: string;
  character: CharacterType;
  colorVariant: number;
  groupId?: string;
  isHost?: boolean;
  isReady?: boolean;
  joinedAt: number;
}

export interface GroupProfile {
  id: string;
  name: string;
  character: CharacterType;
  colorVariant: number;
  score: number;
  isPancer: boolean;
  memberIds: string[];
  correctCount: number;
  fastAnswerCount: number;
  totalAnswerTimeMs: number;
}

export interface LeaderboardEntry {
  rank: number;
  groupId: string;
  name: string;
  character: CharacterType;
  colorVariant: number;
  memberNames: string[];
  score: number;
  correctCount: number;
  fastAnswerCount: number;
  totalAnswerTimeMs: number;
  avgAnswerTimeSeconds: number | null;
}

export function buildLeaderboardEntries(
  groups: Record<string, GroupProfile>,
  players: Record<string, PlayerProfile>
): LeaderboardEntry[] {
  const activeGroups = Object.values(groups).filter(
    (g) => g.memberIds.length > 0 || g.score > 0 || g.correctCount > 0
  );

  const enriched = activeGroups.map((g) => {
    const memberNames = g.memberIds
      .map((id) => players[id]?.name)
      .filter((name): name is string => Boolean(name && name.trim().length > 0));
    const avgMs = g.correctCount > 0 ? g.totalAnswerTimeMs / g.correctCount : Infinity;
    const avgSec = g.correctCount > 0 ? Math.round((avgMs / 1000) * 10) / 10 : null;

    return {
      groupId: g.id,
      name: g.name,
      character: g.character,
      colorVariant: g.colorVariant,
      memberNames,
      score: g.score,
      correctCount: g.correctCount,
      fastAnswerCount: g.fastAnswerCount,
      totalAnswerTimeMs: g.totalAnswerTimeMs,
      avgAnswerTimeSeconds: avgSec,
      avgMs,
    };
  });

  enriched.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    if (a.avgMs !== b.avgMs) return a.avgMs - b.avgMs;
    if (a.totalAnswerTimeMs !== b.totalAnswerTimeMs) {
      return a.totalAnswerTimeMs - b.totalAnswerTimeMs;
    }
    return a.name.localeCompare(b.name, 'id');
  });

  return enriched.map((entry, idx) => ({
    rank: idx + 1,
    groupId: entry.groupId,
    name: entry.name,
    character: entry.character,
    colorVariant: entry.colorVariant,
    memberNames: entry.memberNames,
    score: entry.score,
    correctCount: entry.correctCount,
    fastAnswerCount: entry.fastAnswerCount,
    totalAnswerTimeMs: entry.totalAnswerTimeMs,
    avgAnswerTimeSeconds: entry.avgAnswerTimeSeconds,
  }));
}

export interface MathQuestion {
  id: number;
  prompt: string;
  operation: string;
  start: number;
  step: number; // positive or negative
  answer: number;
  explanation: string;
  conceptNote: string;
}

export type JamathLevelId = 1 | 2 | 3 | 4 | 5;
export type JamathLevelSelection = JamathLevelId | 'ALL';

export interface JamathLevelMeta {
  id: JamathLevelId;
  name: string;
  indicator: string;
  basePoints: number;
}

export const JAMATH_LEVELS: Record<JamathLevelId, JamathLevelMeta> = {
  1: {
    id: 1,
    name: 'Jamur Kancing',
    indicator: 'Indikator 1: Menyatakan kembali konsep',
    basePoints: 100,
  },
  2: {
    id: 2,
    name: 'Jamur Tiram',
    indicator: 'Indikator 2: Mengklasifikasikan objek menurut sifat matematika',
    basePoints: 150,
  },
  3: {
    id: 3,
    name: 'Jamur Enoki',
    indicator: 'Indikator 3: Menerapkan konsep secara algoritmik',
    basePoints: 200,
  },
  4: {
    id: 4,
    name: 'Jamur Shiitake',
    indicator: 'Indikator 4: Merepresentasikan konsep dalam berbagai bentuk',
    basePoints: 250,
  },
  5: {
    id: 5,
    name: 'Jamur Merang',
    indicator: 'Indikator 5: Menghubungkan konsep matematika',
    basePoints: 300,
  },
};

export type QuestionFormat =
  | 'NUMBER_LINE'
  | 'MULTIPLE_CHOICE'
  | 'TRUE_FALSE'
  | 'MATCHING'
  | 'GROUPING'
  | 'SHORT_ANSWER'
  | 'MULTI_BLANK';

export interface QuestionOption {
  key: 'A' | 'B' | 'C' | 'D';
  text: string;
}

export interface MatchingPair {
  leftId: string;
  leftText: string;
  rightId: string;
  rightText: string;
}

export interface GroupingCategory {
  id: string;
  label: string;
}

export interface GroupingItem {
  id: string;
  value: string;
  categoryId: string;
}

export interface QuestionBlank {
  id: string;
  label: string;
  acceptedAnswers: string[];
  placeholder?: string;
}

export interface RichMathQuestion {
  id: number;
  level: JamathLevelId;
  levelName: string;
  indicator: string;
  format: QuestionFormat;
  prompt: string;
  basePoints: number;
  options?: QuestionOption[];
  correctAnswer?: string;
  acceptedAnswers?: string[];
  pairs?: MatchingPair[];
  categories?: GroupingCategory[];
  items?: GroupingItem[];
  blanks?: QuestionBlank[];
  feedbackCorrect: string;
  feedbackWrong: string;
}

export type QuestionUserAnswer =
  | string
  | number
  | string[]
  | Record<string, string>
  | Record<string, string[]>;

export type SpeedTier = 'KILAT' | 'CEPAT' | 'TEPAT';

export interface ScoreBreakdown {
  basePoints: number;
  speedBonus: number;
  totalAwarded: number;
  elapsedSeconds: number;
  speedTier: SpeedTier;
}

export interface RoundSubmission {
  groupId: string;
  playerId: string;
  isCorrect: boolean;
  answeredAt: number;
  elapsedMs: number;
  elapsedSeconds: number;
  scoreBreakdown: ScoreBreakdown | null;
}

export const SPEED_BONUS_WINDOW_FAST = 5;
export const SPEED_BONUS_WINDOW_MEDIUM = 15;

export function calculateScoreBreakdown(
  basePoints: number,
  elapsedSeconds: number
): ScoreBreakdown {
  const safeElapsed = Math.max(0, Math.round(elapsedSeconds * 10) / 10);
  const maxSpeedBonus = Math.round(basePoints * 0.5);

  let speedTier: SpeedTier = 'TEPAT';
  let speedBonus = 0;

  if (safeElapsed <= SPEED_BONUS_WINDOW_FAST) {
    speedTier = 'KILAT';
    speedBonus = maxSpeedBonus;
  } else if (safeElapsed <= SPEED_BONUS_WINDOW_MEDIUM) {
    speedTier = 'CEPAT';
    speedBonus = Math.round(maxSpeedBonus * 0.5);
  }

  return {
    basePoints,
    speedBonus,
    totalAwarded: basePoints + speedBonus,
    elapsedSeconds: safeElapsed,
    speedTier,
  };
}

export type JamurCommandId = 'gagak' | 'kethek' | 'gagang' | 'payung' | 'meja_kursi';

export interface JamurCommand {
  id: JamurCommandId;
  name: string;
  javaneseName: string;
  description: string;
  actionInstruction: string;
  duration: number; // in seconds
}

export interface PlayerCircleState {
  angle: number;
  direction: number; // 1: clockwise, -1: counterclockwise
  angularSpeed: number;
  radius: number;
  isMoving: boolean;
  walkTimer: number;
  walkFrame: number;
  directionRow: number;
  flipHorizontal: boolean;
  x: number;
  y: number;
  previousX: number | null;
  previousY: number | null;
}

export interface NpcMember {
  id: string;
  name: string;
  angleOffset: number;
  character: CharacterType;
  directionRow: number;
  flipHorizontal: boolean;
  x: number;
  y: number;
  colorVariant: number;
}

export interface PancerState {
  character: CharacterType;
  name: string;
  groupId?: string;
  x: number;
  y: number;
  directionRow: number;
  frame: number;
  commandNumber: number;
}

export interface GameScore {
  current: number;
  highScore: number;
  streak: number;
  round: number;
  totalAnswered: number;
  correctCount: number;
}

// Multiplayer Room State broadcast by server
export interface RoomState {
  roomCode: string;
  hostId: string;
  mode: GameMode;
  phase: GameState;
  players: Record<string, PlayerProfile>;
  groups: Record<string, GroupProfile>;
  activeSelectorGroupId: string | null;
  activeTargetGroupId: string | null;
  pancerGroupId: string | null;
  currentQuestion: MathQuestion;
  questionIndex: number;
  selectedLevel: JamathLevelSelection;
  currentRichQuestion: RichMathQuestion | null;
  richQuestionIndex: number;
  lastFeedbackMessage: string | null;
  numberLineMin: number;
  numberLineMax: number;
  numberLineCurrent: number;
  numberLineStart: number;
  activeCommand: JamurCommand;
  commandDialogElapsed: number;
  actionElapsed: number;
  feedbackElapsed: number;
  feedbackResult: 'correct' | 'wrong' | null;
  turnTimeRemaining: number;
  maxTurnTime: number;
  questionStartedAt: number | null;
  roundSubmissions: Record<string, RoundSubmission>;
  lastScoreBreakdown: ScoreBreakdown | null;
  lastRoundResults: RoundSubmission[];
  announcement: string | null;
  roundNumber: number;
  updatedAt: number;
}

// Client-to-Server Messages
export type ClientMessage =
  | { type: 'CREATE_ROOM'; payload: { mode: GameMode; player: Omit<PlayerProfile, 'isHost' | 'joinedAt'> } }
  | { type: 'JOIN_ROOM'; payload: { roomCode: string; player: Omit<PlayerProfile, 'isHost' | 'joinedAt'> } }
  | { type: 'UPDATE_PROFILE'; payload: { name: string; character: CharacterType; colorVariant: number } }
  | { type: 'JOIN_GROUP'; payload: { groupId: string; groupName?: string } }
  | { type: 'CREATE_GROUP'; payload: { name: string; character: CharacterType; colorVariant: number } }
  | { type: 'SET_LEVEL'; payload: { level: JamathLevelSelection } }
  | { type: 'START_GAME' }
  | { type: 'SELECT_TARGET_GROUP'; payload: { targetGroupId: string } }
  | { type: 'MOVE_NUMBER_LINE'; payload: { position: number } }
  | { type: 'SUBMIT_ANSWER'; payload: { position?: number; answer?: QuestionUserAnswer } }
  | { type: 'PHASE_COMPLETE'; payload?: { currentPhase: GameState } }
  | { type: 'END_GAME' }
  | { type: 'RETURN_TO_LOBBY' }
  | { type: 'RESTART_ROUND' }
  | { type: 'LEAVE_ROOM' }
  | { type: 'PING' };

// Server-to-Client Messages
export type ServerMessage =
  | { type: 'ROOM_CREATED'; payload: { roomCode: string; playerId: string; roomState: RoomState } }
  | { type: 'ROOM_JOINED'; payload: { roomCode: string; playerId: string; roomState: RoomState } }
  | { type: 'ROOM_STATE_UPDATE'; payload: RoomState }
  | { type: 'GAME_STARTED'; payload: { roomCode: string; roomState: RoomState } }
  | { type: 'ERROR'; payload: { message: string; code?: string } }
  | { type: 'PLAYER_DISCONNECTED'; payload: { playerId: string; playerName: string } }
  | { type: 'ANNOUNCEMENT'; payload: { message: string; level?: 'info' | 'success' | 'warning' } }
  | { type: 'PONG' };
